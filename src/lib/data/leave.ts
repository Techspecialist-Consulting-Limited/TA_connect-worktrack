/**
 * Recorded leave. Staff record, change and cancel their own; executives and supervisors read the
 * leave of the people they may see. Each change holds the same per-person lock as work records,
 * so leave and work for one date cannot be saved at the same moment, and each is audited.
 */
import "server-only";
import { and, asc, eq, gte, inArray, isNull, lte, ne, sql } from "drizzle-orm";
import type { Viewer } from "../auth/session";
import { db, schema } from "../db";
import { mediumDate, plural } from "../format";
import { validateLeave, type LeaveErrors, type LeavePeriod } from "../leave";
import { getSchedule } from "./records";

const { leavePeriods, workLogs, auditEvents } = schema;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type LeaveResult = { ok: true; id: string } | { ok: false; message: string; fields?: LeaveErrors };

class Refused extends Error {
  constructor(message: string, public fields?: LeaveErrors) {
    super(message);
  }
}

const columns = { id: leavePeriods.id, userId: leavePeriods.userId, startDate: leavePeriods.startDate, endDate: leavePeriods.endDate, version: leavePeriods.version };

/** Live leave of the given people, optionally only periods touching a range. */
export async function getLeavePeriods(userIds: string[], range?: { from: string; to: string }): Promise<LeavePeriod[]> {
  if (!userIds.length) return [];
  const where = [isNull(leavePeriods.deletedAt), inArray(leavePeriods.userId, userIds)];
  if (range) where.push(lte(leavePeriods.startDate, range.to), gte(leavePeriods.endDate, range.from));
  return db.select(columns).from(leavePeriods).where(and(...where)).orderBy(asc(leavePeriods.startDate));
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function change(userId: string, work: (tx: Tx) => Promise<string>): Promise<LeaveResult> {
  try {
    const id = await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`worklog:${userId}`}))`);
      return work(tx);
    });
    return { ok: true, id };
  } catch (error) {
    if (error instanceof Refused) return { ok: false, message: error.message, fields: error.fields };
    // The database's own overlap rule, should two requests pass the check together.
    if ((error as { code?: string })?.code === "23P01" || (error as { cause?: { code?: string } })?.cause?.code === "23P01") {
      return { ok: false, message: "These dates overlap leave already recorded." };
    }
    console.error("[leave]", error);
    return { ok: false, message: "The leave was not saved. Try again." };
  }
}

async function ownPeriod(tx: Tx, viewer: Viewer, id: string, version: number) {
  const [current] = UUID.test(id)
    ? await tx.select().from(leavePeriods).where(and(eq(leavePeriods.id, id), eq(leavePeriods.userId, viewer.id), isNull(leavePeriods.deletedAt))).limit(1)
    : [];
  if (!current) throw new Refused("This leave record no longer exists.");
  if (current.version !== version) throw new Refused("This leave was changed in another window. Close the form and open it again.");
  return current;
}

export async function saveLeave(viewer: Viewer, input: { id?: string; version?: number; startDate: string; endDate: string }): Promise<LeaveResult> {
  if (viewer.role !== "staff") return { ok: false, message: "Only staff can record leave." };
  const schedule = await getSchedule();
  const fields = validateLeave(input.startDate, input.endDate, schedule);
  if (Object.keys(fields).length) return { ok: false, message: "Correct the highlighted fields.", fields };

  return change(viewer.id, async (tx) => {
    const current = input.id ? await ownPeriod(tx, viewer, input.id, Number(input.version)) : null;

    const overlapping = [eq(leavePeriods.userId, viewer.id), isNull(leavePeriods.deletedAt), lte(leavePeriods.startDate, input.endDate), gte(leavePeriods.endDate, input.startDate)];
    if (current) overlapping.push(ne(leavePeriods.id, current.id));
    const [clash] = await tx.select(columns).from(leavePeriods).where(and(...overlapping)).limit(1);
    if (clash) throw new Refused(`These dates overlap leave already recorded (${mediumDate(clash.startDate)} to ${mediumDate(clash.endDate)}).`);

    // Work already reported is never changed or removed: the person decides what to do with it.
    const work = await tx
      .selectDistinct({ workDate: workLogs.workDate })
      .from(workLogs)
      .where(and(eq(workLogs.userId, viewer.id), isNull(workLogs.deletedAt), gte(workLogs.workDate, input.startDate), lte(workLogs.workDate, input.endDate)))
      .orderBy(asc(workLogs.workDate));
    if (work.length) {
      const dates = work.slice(0, 3).map((w) => mediumDate(w.workDate)).join(", ");
      throw new Refused(`Work is already reported on ${plural(work.length, "day")} in this period (${dates}${work.length > 3 ? " and more" : ""}). Remove or move those work entries first, or choose other dates.`);
    }

    const values = { startDate: input.startDate, endDate: input.endDate };
    const [saved] = current
      ? await tx.update(leavePeriods).set({ ...values, version: current.version + 1, updatedAt: new Date() }).where(eq(leavePeriods.id, current.id)).returning()
      : await tx.insert(leavePeriods).values({ ...values, userId: viewer.id }).returning();
    await tx.insert(auditEvents).values({ actorId: viewer.id, action: current ? "leave.updated" : "leave.created", entityType: "leave_period", entityId: saved.id, oldValues: current, newValues: saved });
    return saved.id;
  });
}

export async function cancelLeave(viewer: Viewer, id: string, version: number): Promise<LeaveResult> {
  if (viewer.role !== "staff") return { ok: false, message: "Only staff can change leave." };
  return change(viewer.id, async (tx) => {
    const current = await ownPeriod(tx, viewer, id, version);
    await tx.update(leavePeriods).set({ deletedAt: new Date(), version: current.version + 1, updatedAt: new Date() }).where(eq(leavePeriods.id, current.id));
    await tx.insert(auditEvents).values({ actorId: viewer.id, action: "leave.cancelled", entityType: "leave_period", entityId: current.id, oldValues: current });
    return current.id;
  });
}

/** Whether a date is covered by the person's leave, for refusing work on it. */
export async function leaveOn(tx: Tx, userId: string, date: string) {
  const [found] = await tx.select(columns).from(leavePeriods)
    .where(and(eq(leavePeriods.userId, userId), isNull(leavePeriods.deletedAt), lte(leavePeriods.startDate, date), gte(leavePeriods.endDate, date)))
    .limit(1);
  return found;
}
