/**
 * Every change to a work record. Each runs in one transaction holding the person's lock, so
 * two saves at once cannot pass the 24-hour limit together, and each leaves an audit entry.
 */
import "server-only";
import { and, eq, inArray, isNull, ne, notInArray, sql, sum } from "drizzle-orm";
import type { Viewer } from "../auth/session";
import { MAX_FILES_PER_RECORD } from "../attachments";
import { lagosToday } from "../dates";
import { db, schema } from "../db";
import { removeFiles } from "../files/storage";
import { hours } from "../format";
import { leaveOn } from "./leave";
import { LIMITS, validateWorkLog, type FieldErrors, type WorkLogInput } from "../work-log";

const { workLogs, programmes, attachments, auditEvents } = schema;

export type Result = { ok: true; id: string } | { ok: false; message: string; fields?: FieldErrors };

class Refused extends Error {
  constructor(message: string, public fields?: FieldErrors) {
    super(message);
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function change(userId: string, work: (tx: Tx) => Promise<string>): Promise<Result> {
  try {
    const id = await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`worklog:${userId}`}))`);
      return work(tx);
    });
    return { ok: true, id };
  } catch (error) {
    if (error instanceof Refused) return { ok: false, message: error.message, fields: error.fields };
    console.error("[work-log]", error);
    return { ok: false, message: "The change was not saved. Try again." };
  }
}

async function ownRecord(tx: Tx, viewer: Viewer, id: string, version: number | undefined) {
  const [current] = UUID.test(id)
    ? await tx.select().from(workLogs).where(and(eq(workLogs.id, id), eq(workLogs.userId, viewer.id), isNull(workLogs.deletedAt))).limit(1)
    : [];
  if (!current) throw new Refused("This work entry no longer exists.");
  if (current.version !== version) throw new Refused("This work entry was changed in another window. Close the form and open it again.");
  return current;
}

export async function saveWorkLog(viewer: Viewer, input: WorkLogInput): Promise<Result> {
  if (viewer.role !== "staff") return { ok: false, message: "Only staff can report work." };
  const fields = validateWorkLog(input, lagosToday(), MAX_FILES_PER_RECORD);
  if (Object.keys(fields).length) return { ok: false, message: "Correct the highlighted fields.", fields };
  const fileIds = [...new Set(input.attachmentIds)];
  if (!UUID.test(input.programmeId) || !fileIds.every((id) => UUID.test(id))) return { ok: false, message: "The form contains invalid values." };

  // Files taken off the record; their stored contents go once the change is committed.
  let removedFiles: string[] = [];
  const result = await change(viewer.id, async (tx) => {
    const current = input.id ? await ownRecord(tx, viewer, input.id, input.version) : null;

    const [programme] = await tx.select().from(programmes).where(eq(programmes.id, input.programmeId)).limit(1);
    if (!programme || (!programme.isActive && current?.programmeId !== programme.id)) {
      throw new Refused("Correct the highlighted fields.", { programmeId: "Select a programme." });
    }

    // A day of leave takes no work; the leave is changed first.
    if (await leaveOn(tx, viewer.id, input.workDate)) {
      throw new Refused("This date is covered by recorded leave. Edit or cancel the leave to report work on it.");
    }

    const others = [eq(workLogs.userId, viewer.id), eq(workLogs.workDate, input.workDate), isNull(workLogs.deletedAt)];
    if (current) others.push(ne(workLogs.id, current.id));
    const [{ total }] = await tx.select({ total: sum(workLogs.durationMinutes) }).from(workLogs).where(and(...others));
    const recorded = Number(total ?? 0);
    if (recorded + input.durationMinutes > LIMITS.dayMinutes) {
      throw new Refused("Correct the highlighted fields.", { durationMinutes: `${hours(recorded)} already reported on this date. Time Spent cannot exceed 24 hours in a day.` });
    }

    const values = {
      programmeId: programme.id,
      workDate: input.workDate,
      title: input.title.trim(),
      description: input.description.trim(),
      durationMinutes: input.durationMinutes,
      status: input.status as "in_progress" | "completed" | "blocked",
      location: input.location || null,
      outcome: input.outcome.trim() || null,
      blocker: input.status === "blocked" ? input.blocker.trim() : null,
    };
    const [saved] = current
      ? await tx.update(workLogs).set({ ...values, version: current.version + 1, updatedAt: new Date() }).where(eq(workLogs.id, current.id)).returning()
      : await tx.insert(workLogs).values({ ...values, userId: viewer.id }).returning();

    // Only the person's own files, either waiting or already on this record.
    if (fileIds.length) {
      const owned = await tx.select().from(attachments).where(and(inArray(attachments.id, fileIds), eq(attachments.userId, viewer.id)));
      if (owned.length !== fileIds.length || owned.some((file) => file.workLogId && file.workLogId !== saved.id)) {
        throw new Refused("Correct the highlighted fields.", { attachmentIds: "A file is no longer available. Add it again." });
      }
      await tx.update(attachments).set({ workLogId: saved.id }).where(inArray(attachments.id, fileIds));
    }
    const removed = [eq(attachments.workLogId, saved.id)];
    if (fileIds.length) removed.push(notInArray(attachments.id, fileIds));
    const dropped = await tx.delete(attachments).where(and(...removed)).returning({ id: attachments.id, fileName: attachments.fileName });
    removedFiles = dropped.map((file) => file.id);

    await tx.insert(auditEvents).values({
      actorId: viewer.id,
      action: current ? "work_log.updated" : "work_log.created",
      entityType: "work_log",
      entityId: saved.id,
      oldValues: current,
      newValues: { ...saved, removedFiles: dropped.map((file) => file.fileName) },
    });
    return saved.id;
  });
  if (result.ok) await removeFiles(removedFiles);
  return result;
}

export async function deleteWorkLog(viewer: Viewer, id: string, version: number): Promise<Result> {
  if (viewer.role !== "staff") return { ok: false, message: "Only staff can change work records." };
  return change(viewer.id, async (tx) => {
    const current = await ownRecord(tx, viewer, id, version);
    await tx.update(workLogs).set({ deletedAt: new Date(), version: current.version + 1, updatedAt: new Date() }).where(eq(workLogs.id, current.id));
    await tx.insert(auditEvents).values({ actorId: viewer.id, action: "work_log.deleted", entityType: "work_log", entityId: current.id, oldValues: current });
    return current.id;
  });
}
