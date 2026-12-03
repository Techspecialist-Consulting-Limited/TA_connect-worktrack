/** Reading work records. Every screen, total and export starts here. */
import "server-only";
import { and, asc, desc, eq, gte, ilike, inArray, isNull, lte, or, type SQL } from "drizzle-orm";
import { cache } from "react";
import { db, schema } from "../db";
import { DEFAULT_SCHEDULE, type Schedule } from "../schedule";
import type { Activity, Attachment, Programme, Status } from "../work-log";

const { workLogs, programmes, users, departments, attachments, settings } = schema;

export const getProgrammes = cache(async (): Promise<Programme[]> =>
  db
    .select({ id: programmes.id, name: programmes.name, shortName: programmes.shortName, kind: programmes.kind, isActive: programmes.isActive })
    .from(programmes)
    .orderBy(asc(programmes.sortOrder), asc(programmes.name))
);

export const getSchedule = cache(async (): Promise<Schedule> => {
  const [row] = await db.select().from(settings).where(eq(settings.key, "schedule")).limit(1);
  const value = row?.value;
  const valid = Array.isArray(value) && value.length === 7 && value.every((n) => Number.isInteger(n) && n >= 0 && n <= 1440);
  return valid ? (value as unknown as Schedule) : DEFAULT_SCHEDULE;
});

export interface Person {
  id: string;
  fullName: string;
  staffCode: string;
  jobTitle: string;
  department: string | null;
  departmentId: string | null;
  avatarUrl: string | null;
  isActive: boolean;
}

/** Everyone whose work is reported, in name order. */
export const getStaff = cache(async (): Promise<Person[]> =>
  db
    .select({
      id: users.id,
      fullName: users.fullName,
      staffCode: users.staffCode,
      jobTitle: users.jobTitle,
      department: departments.name,
      departmentId: users.departmentId,
      avatarUrl: users.avatarUrl,
      isActive: users.isActive,
    })
    .from(users)
    .leftJoin(departments, eq(departments.id, users.departmentId))
    .where(eq(users.role, "staff"))
    .orderBy(asc(users.fullName))
);

/** Each team's supervisor, by department. */
export const getSupervisors = cache(async (): Promise<Map<string, { id: string; fullName: string }>> => {
  const rows = await db
    .select({ id: users.id, fullName: users.fullName, departmentId: users.departmentId })
    .from(users)
    .where(and(eq(users.role, "supervisor"), eq(users.isActive, true)))
    .orderBy(asc(users.fullName));
  const map = new Map<string, { id: string; fullName: string }>();
  for (const row of rows) if (row.departmentId && !map.has(row.departmentId)) map.set(row.departmentId, { id: row.id, fullName: row.fullName });
  return map;
});

export const getDepartments = cache(async () => db.select().from(departments).orderBy(asc(departments.name)));

export interface RecordFilter {
  from?: string;
  to?: string;
  userIds?: string[];
  programmeIds?: string[];
  status?: Status;
  search?: string;
}

function conditions(filter: RecordFilter): SQL[] {
  const where: SQL[] = [isNull(workLogs.deletedAt)];
  if (filter.from) where.push(gte(workLogs.workDate, filter.from));
  if (filter.to) where.push(lte(workLogs.workDate, filter.to));
  if (filter.userIds) where.push(inArray(workLogs.userId, filter.userIds.length ? filter.userIds : ["00000000-0000-0000-0000-000000000000"]));
  if (filter.programmeIds?.length) where.push(inArray(workLogs.programmeId, filter.programmeIds));
  if (filter.status) where.push(eq(workLogs.status, filter.status));
  const term = filter.search?.trim().replace(/[\\%_]/g, "\\$&");
  if (term) where.push(or(ilike(workLogs.title, `%${term}%`), ilike(workLogs.description, `%${term}%`))!);
  return where;
}

/** Records without their files, for totals over long periods. */
export async function getActivities(filter: RecordFilter, page?: { limit: number; offset: number }): Promise<Activity[]> {
  const query = db
    .select({ log: workLogs, programme: programmes.shortName })
    .from(workLogs)
    .innerJoin(programmes, eq(programmes.id, workLogs.programmeId))
    .where(and(...conditions(filter)))
    .orderBy(desc(workLogs.workDate), asc(workLogs.createdAt), asc(workLogs.id))
    .$dynamic();
  const rows = await (page ? query.limit(page.limit).offset(page.offset) : query);
  return rows.map(({ log, programme }) => ({
    id: log.id,
    userId: log.userId,
    programmeId: log.programmeId,
    programme,
    workDate: log.workDate,
    title: log.title,
    description: log.description,
    durationMinutes: log.durationMinutes,
    status: log.status,
    location: log.location,
    outcome: log.outcome,
    blocker: log.blocker,
    version: log.version,
    attachments: [],
  }));
}

export async function countActivities(filter: RecordFilter): Promise<number> {
  return db.$count(workLogs, and(...conditions(filter)));
}

export async function withAttachments(activities: Activity[]): Promise<Activity[]> {
  if (!activities.length) return activities;
  const rows = await db
    .select({ id: attachments.id, workLogId: attachments.workLogId, fileName: attachments.fileName, mimeType: attachments.mimeType, sizeBytes: attachments.sizeBytes })
    .from(attachments)
    .where(inArray(attachments.workLogId, activities.map((a) => a.id)))
    .orderBy(asc(attachments.createdAt), asc(attachments.fileName));
  const byLog = new Map<string, Attachment[]>();
  for (const { workLogId, ...file } of rows) byLog.set(workLogId!, [...(byLog.get(workLogId!) ?? []), file]);
  return activities.map((activity) => ({ ...activity, attachments: byLog.get(activity.id) ?? [] }));
}

/** The titles a person has used, offered as suggestions. */
export async function recentTitles(userId: string): Promise<string[]> {
  const rows = await db
    .select({ title: workLogs.title })
    .from(workLogs)
    .where(and(eq(workLogs.userId, userId), isNull(workLogs.deletedAt)))
    .orderBy(desc(workLogs.workDate))
    .limit(200);
  return [...new Set(rows.map((r) => r.title))].slice(0, 12);
}
