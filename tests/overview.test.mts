import assert from "node:assert/strict";
import { test } from "node:test";
import { canOpenFile, canSee, visible } from "../src/lib/auth/scope.ts";
import { drillFor, weekOf } from "../src/lib/reporting/person.ts";
import { DEFAULT_SCHEDULE } from "../src/lib/schedule.ts";
import type { Activity } from "../src/lib/work-log.ts";

const exec = { id: "e", role: "executive", departmentId: null } as const;
const sup = { id: "s", role: "supervisor", departmentId: "d1" } as const;
const lone = { id: "s2", role: "supervisor", departmentId: null } as const;
const staff = { id: "u1", role: "staff", departmentId: "d1" } as const;

test("an executive sees everyone", () => {
  assert.equal(canSee(exec, { id: "x", departmentId: "d9" }), true);
});

test("a supervisor sees only their own department", () => {
  assert.equal(canSee(sup, { id: "x", departmentId: "d1" }), true);
  assert.equal(canSee(sup, { id: "y", departmentId: "d2" }), false);
  assert.equal(canSee(sup, { id: "z", departmentId: null }), false);
  assert.deepEqual(visible(sup, [{ id: "a", departmentId: "d1" }, { id: "b", departmentId: "d2" }]).map((p) => p.id), ["a"]);
});

test("a supervisor with no department sees nobody", () => {
  assert.equal(canSee(lone, { id: "x", departmentId: null }), false);
});

test("staff see only themselves", () => {
  assert.equal(canSee(staff, { id: "u1", departmentId: "d1" }), true);
  assert.equal(canSee(staff, { id: "u2", departmentId: "d1" }), false);
});

test("files open for the owner, or for whoever may see the owner once attached", () => {
  const file = { ownerId: "u2", ownerDepartmentId: "d1", attachedToRecord: true };
  assert.equal(canOpenFile(sup, file), true);
  assert.equal(canOpenFile(sup, { ...file, ownerDepartmentId: "d2" }), false);
  assert.equal(canOpenFile(sup, { ...file, attachedToRecord: false }), false);
  assert.equal(canOpenFile(staff, file), false);
  assert.equal(canOpenFile(staff, { ...file, ownerId: "u1" }), true);
  assert.equal(canOpenFile(exec, file), true);
});

const act = (workDate: string, durationMinutes: number, status: Activity["status"] = "completed", programme = "P"): Activity => ({
  id: `${workDate}-${durationMinutes}-${status}`, userId: "u1", programmeId: programme, programme, workDate, title: "t", description: "d",
  durationMinutes, status, location: null, outcome: null, blocker: status === "blocked" ? "Waiting on data" : null, version: 1, attachments: [],
});

test("a week runs Monday to Sunday", () => {
  const days = weekOf("2026-11-18");
  assert.equal(days[0], "2026-11-16");
  assert.equal(days[6], "2026-11-22");
});

test("the week totals reconcile with the day figures", () => {
  const records = [act("2026-11-16", 510), act("2026-11-17", 570), act("2026-11-18", 510), act("2026-11-19", 510), act("2026-11-20", 360)];
  const drill = drillFor(records, "week", "2026-11-18", DEFAULT_SCHEDULE, "2026-12-02");
  assert.equal(drill.total.actual, 2460);
  assert.equal(drill.total.expected, 2400);
  assert.equal(drill.total.overtime, 60);
  assert.equal(drill.daysReported, 5);
});

test("working days without a report are counted and named", () => {
  const drill = drillFor([act("2026-11-16", 510)], "week", "2026-11-18", DEFAULT_SCHEDULE, "2026-12-02");
  assert.deepEqual(drill.missingDates, ["2026-11-17", "2026-11-18", "2026-11-19", "2026-11-20"]);
  assert.ok(drill.headlines.some((line) => line.label === "No Work Report"));
});

test("an open day with nothing yet is not counted as short", () => {
  const drill = drillFor([], "day", "2026-12-02", DEFAULT_SCHEDULE, "2026-12-02");
  assert.equal(drill.total.expected, 0);
  assert.equal(drill.missingDates.length, 0);
});

test("blocked work is listed and mentioned", () => {
  const drill = drillFor([act("2026-11-17", 510, "blocked")], "day", "2026-11-17", DEFAULT_SCHEDULE, "2026-12-02");
  assert.equal(drill.blocked.length, 1);
  assert.ok(drill.headlines.some((line) => line.label === "Blocked Work Entries" && line.to?.status === "blocked"));
});

test("a day's reporting state carries its hours and never counts leave or a day off", async () => {
  const { dayReporting } = await import("../src/lib/reporting/overview.ts");
  // Today: 6.5h of 8.5h is 2h remaining; nothing yet is awaiting.
  assert.deepEqual(dayReporting(390, 510, false, "2026-12-03", "2026-12-03"), { state: "remaining", actual: 390, expected: 510, short: 120 });
  assert.equal(dayReporting(0, 510, false, "2026-12-03", "2026-12-03").state, "awaiting");
  // An earlier day: the same gap is outstanding; nothing at all is not reported.
  assert.deepEqual(dayReporting(390, 510, false, "2026-12-01", "2026-12-03"), { state: "outstanding", actual: 390, expected: 510, short: 120 });
  assert.equal(dayReporting(0, 510, false, "2026-12-01", "2026-12-03").state, "not_reported");
  // Overtime is complete, with nothing short.
  assert.deepEqual(dayReporting(600, 510, false, "2026-12-01", "2026-12-03"), { state: "full", actual: 600, expected: 510, short: 0 });
  // Leave and days off expect nothing, so nothing is outstanding.
  assert.deepEqual(dayReporting(0, 510, true, "2026-12-01", "2026-12-03"), { state: "leave", actual: 0, expected: 0, short: 0 });
  assert.deepEqual(dayReporting(0, 0, false, "2026-11-29", "2026-12-03"), { state: "off", actual: 0, expected: 0, short: 0 });
});
