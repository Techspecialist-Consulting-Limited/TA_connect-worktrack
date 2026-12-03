/**
 * Saving records against a real PostgreSQL database: a throwaway one on this computer,
 * created and removed by this test. Skipped when the local database is not running.
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import { parseEnv } from "node:util";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { isLocalDatabase } from "../src/lib/env/local-only.mjs";
import type { Viewer } from "../src/lib/auth/session.ts";
import type { WorkLogInput } from "../src/lib/work-log.ts";

const root = join(import.meta.dirname, "..");
const envFile = join(root, ".env.local");
const address = existsSync(envFile) ? parseEnv(readFileSync(envFile, "utf8")).DATABASE_URL : undefined;
const NAME = "taconnect_test";
const connect = (database: string) => {
  const url = new URL(address!);
  url.pathname = `/${database}`;
  return postgres(url.href, { ssl: false, max: 1, onnotice: () => {}, connect_timeout: 3 });
};

async function running() {
  if (!address || !isLocalDatabase(address)) return false;
  const sql = connect("postgres");
  try {
    await sql`select 1`;
    return true;
  } catch {
    return false;
  } finally {
    await sql.end();
  }
}

const available = await running();

describe("work records in the database", { skip: available ? false : "the local database is not running" }, () => {
  let mutations: typeof import("../src/lib/data/mutations.ts");
  let records: typeof import("../src/lib/data/records.ts");
  let leave: typeof import("../src/lib/data/leave.ts");
  let database: typeof import("../src/lib/db/index.ts");
  let programmeId = "";
  const person = (id: string, name: string): Viewer => ({ id, email: `${name}@test.local`, role: "staff", fullName: name, staffCode: name, jobTitle: "Officer", department: null, departmentId: null, avatarUrl: null });
  const ada = person("11111111-1111-4111-8111-111111111111", "ada");
  const ben = person("22222222-2222-4222-8222-222222222222", "ben");

  before(async () => {
    const server = connect("postgres");
    await server.unsafe(`drop database if exists ${NAME} with (force)`);
    await server.unsafe(`create database ${NAME}`);
    await server.end();
    const client = connect(NAME);
    await migrate(drizzle(client), { migrationsFolder: join(root, "drizzle") });
    await client.end();
    const url = new URL(address!);
    url.pathname = `/${NAME}`;
    process.env.DATABASE_URL = url.href;
    database = await import("../src/lib/db/index.ts");
    mutations = await import("../src/lib/data/mutations.ts");
    records = await import("../src/lib/data/records.ts");
    leave = await import("../src/lib/data/leave.ts");
    const { db, schema } = database;
    await db.insert(schema.users).values([ada, ben].map((v) => ({ id: v.id, email: v.email, role: v.role, fullName: v.fullName, staffCode: v.staffCode, jobTitle: v.jobTitle, passwordHash: "unused" })));
    [{ id: programmeId }] = await db.insert(schema.programmes).values({ code: "P", name: "Programme", shortName: "Programme" }).returning();
  });

  after(async () => {
    const holder = globalThis as unknown as { worktrackDb?: { $client: { end: () => Promise<void> } } };
    await holder.worktrackDb?.$client.end();
    const server = connect("postgres");
    await server.unsafe(`drop database if exists ${NAME} with (force)`);
    await server.end();
  });

  const entry = (changes: Partial<WorkLogInput> = {}): WorkLogInput => ({
    workDate: "2026-11-03", programmeId, title: "Review", description: "Reviewed the plan.", durationMinutes: 210,
    status: "completed", location: "office", outcome: "", blocker: "", attachmentIds: [], ...changes,
  });
  const dayTotal = async (userId: string, date = "2026-11-03") =>
    (await records.getActivities({ userIds: [userId], from: date, to: date })).reduce((s, a) => s + a.durationMinutes, 0);
  const saved = async (viewer: Viewer, input: WorkLogInput) => {
    const result = await mutations.saveWorkLog(viewer, input);
    assert.ok(result.ok, result.ok ? "" : result.message);
    return result.id;
  };
  const upload = async (userId: string) => {
    const [file] = await database.db.insert(database.schema.attachments).values({ userId, fileName: "a.pdf", mimeType: "application/pdf", sizeBytes: 3 }).returning();
    return file.id;
  };

  test("activities add up, and editing and deleting change the day's total", async () => {
    const first = await saved(ada, entry());
    await saved(ada, entry({ durationMinutes: 180 }));
    assert.equal(await dayTotal(ada.id), 390);
    const third = await saved(ada, entry({ durationMinutes: 180 }));
    assert.equal(await dayTotal(ada.id), 570);
    await saved(ada, entry({ id: first, version: 1, durationMinutes: 150 }));
    assert.equal(await dayTotal(ada.id), 510);
    assert.ok((await mutations.deleteWorkLog(ada, third, 1)).ok);
    assert.equal(await dayTotal(ada.id), 330);
  });

  test("moving a record changes both dates", async () => {
    const id = await saved(ben, entry({ workDate: "2026-11-04", durationMinutes: 60 }));
    await saved(ben, entry({ id, version: 1, workDate: "2026-11-05", durationMinutes: 60 }));
    assert.equal(await dayTotal(ben.id, "2026-11-04"), 0);
    assert.equal(await dayTotal(ben.id, "2026-11-05"), 60);
  });

  test("a day cannot pass 24 hours, even when two saves arrive together", async () => {
    const both = await Promise.all([1, 2].map(() => mutations.saveWorkLog(ada, entry({ workDate: "2026-11-06", durationMinutes: 13 * 60 }))));
    assert.deepEqual(both.map((r) => r.ok).sort(), [false, true]);
    assert.equal(await dayTotal(ada.id, "2026-11-06"), 13 * 60);
  });

  test("another person's record cannot be changed or deleted", async () => {
    const id = await saved(ada, entry({ workDate: "2026-11-09" }));
    assert.equal((await mutations.saveWorkLog(ben, entry({ id, version: 1 }))).ok, false);
    assert.equal((await mutations.deleteWorkLog(ben, id, 1)).ok, false);
    assert.equal((await mutations.saveWorkLog({ ...ada, role: "executive" }, entry())).ok, false);
    assert.equal(await dayTotal(ada.id, "2026-11-09"), 210);
  });

  test("an out-of-date edit is refused", async () => {
    const id = await saved(ada, entry({ workDate: "2026-11-10" }));
    await saved(ada, entry({ id, version: 1, workDate: "2026-11-10", title: "Second" }));
    const stale = await mutations.saveWorkLog(ada, entry({ id, version: 1, workDate: "2026-11-10", title: "Third" }));
    assert.equal(stale.ok, false);
  });

  test("only one's own files can be attached, and a removed file goes", async () => {
    const mine = await upload(ada.id);
    const theirs = await upload(ben.id);
    assert.equal((await mutations.saveWorkLog(ada, entry({ workDate: "2026-11-11", attachmentIds: [theirs] }))).ok, false);
    assert.equal(await dayTotal(ada.id, "2026-11-11"), 0); // nothing half saved
    const id = await saved(ada, entry({ workDate: "2026-11-11", attachmentIds: [mine] }));
    await saved(ada, entry({ id, version: 1, workDate: "2026-11-11", attachmentIds: [] }));
    const left = await database.db.select().from(database.schema.attachments).where(eq(database.schema.attachments.id, mine));
    assert.equal(left.length, 0);
  });

  test("a deleted record is kept for the audit trail and counted nowhere", async () => {
    const id = await saved(ada, entry({ workDate: "2026-11-12" }));
    await mutations.deleteWorkLog(ada, id, 1);
    const { db, schema } = database;
    assert.equal((await db.select().from(schema.workLogs).where(eq(schema.workLogs.id, id))).length, 1);
    const actions = (await db.select().from(schema.auditEvents).where(eq(schema.auditEvents.entityId, id))).map((e) => e.action).sort();
    assert.deepEqual(actions, ["work_log.created", "work_log.deleted"]);
    assert.equal(await dayTotal(ada.id, "2026-11-12"), 0);
  });
  test("leave is recorded for one day or several, and overlapping leave is refused", async () => {
    const one = await leave.saveLeave(ben, { startDate: "2026-12-07", endDate: "2026-12-07" });
    assert.ok(one.ok);
    const week = await leave.saveLeave(ben, { startDate: "2026-12-14", endDate: "2026-12-18" });
    assert.ok(week.ok);
    const clash = await leave.saveLeave(ben, { startDate: "2026-12-18", endDate: "2026-12-21" });
    assert.equal(clash.ok, false);
    assert.equal((await leave.saveLeave(ben, { startDate: "2026-12-10", endDate: "2026-12-09" })).ok, false);
    assert.equal((await leave.saveLeave(ben, { startDate: "2026-12-12", endDate: "2026-12-13" })).ok, false); // a weekend only
    const periods = await leave.getLeavePeriods([ben.id]);
    assert.deepEqual(periods.map((p) => [p.startDate, p.endDate]), [["2026-12-07", "2026-12-07"], ["2026-12-14", "2026-12-18"]]);
  });

  test("leave over reported work is refused and the work is left untouched", async () => {
    await saved(ada, entry({ workDate: "2026-11-24", durationMinutes: 60 }));
    const result = await leave.saveLeave(ada, { startDate: "2026-11-23", endDate: "2026-11-25" });
    assert.equal(result.ok, false);
    assert.match(result.ok ? "" : result.message, /Work is already reported/);
    assert.equal(await dayTotal(ada.id, "2026-11-24"), 60);
  });

  test("work cannot be reported on a day of leave", async () => {
    assert.ok((await leave.saveLeave(ada, { startDate: "2026-11-26", endDate: "2026-11-27" })).ok);
    const refused = await mutations.saveWorkLog(ada, entry({ workDate: "2026-11-27" }));
    assert.equal(refused.ok, false);
    assert.match(refused.ok ? "" : refused.message, /covered by recorded leave/);
  });

  test("only the owner edits or cancels leave; cancelled leave is kept for the audit trail", async () => {
    const result = await leave.saveLeave(ada, { startDate: "2026-12-28", endDate: "2026-12-29" });
    assert.ok(result.ok);
    const id = result.ok ? result.id : "";
    assert.equal((await leave.saveLeave(ben, { id, version: 1, startDate: "2026-12-28", endDate: "2026-12-31" })).ok, false);
    assert.equal((await leave.cancelLeave(ben, id, 1)).ok, false);
    assert.equal((await leave.saveLeave({ ...ada, role: "executive" }, { startDate: "2027-01-04", endDate: "2027-01-04" })).ok, false);
    assert.ok((await leave.saveLeave(ada, { id, version: 1, startDate: "2026-12-28", endDate: "2027-01-05" })).ok);
    assert.equal((await leave.saveLeave(ada, { id, version: 1, startDate: "2026-12-28", endDate: "2026-12-30" })).ok, false); // out of date
    assert.ok((await leave.cancelLeave(ada, id, 2)).ok);
    assert.equal((await leave.getLeavePeriods([ada.id])).some((p) => p.id === id), false);
    const { db, schema } = database;
    assert.equal((await db.select().from(schema.leavePeriods).where(eq(schema.leavePeriods.id, id))).length, 1);
    const actions = (await db.select().from(schema.auditEvents).where(eq(schema.auditEvents.entityId, id))).map((e) => e.action).sort();
    assert.deepEqual(actions, ["leave.cancelled", "leave.created", "leave.updated"]);
    // Once cancelled, the dates are free again.
    assert.ok((await leave.saveLeave(ada, { startDate: "2026-12-28", endDate: "2026-12-28" })).ok);
  });
});
