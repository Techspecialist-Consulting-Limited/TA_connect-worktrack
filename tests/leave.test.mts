import assert from "node:assert/strict";
import { test } from "node:test";
import { dayFigures, periodFigures } from "../src/lib/calc.ts";
import { leaveDays, leaveSpan, leaveTense, validateLeave } from "../src/lib/leave.ts";
import { forecast, organisationFigures, personFigures, programmeFigures, type Input } from "../src/lib/reporting/analytics.ts";
import { overviewRows, overviewSummary } from "../src/lib/reporting/overview.ts";
import { drillFor } from "../src/lib/reporting/person.ts";
import { buildTimesheet } from "../src/lib/reporting/timesheet.ts";
import { lastSevenDays } from "../src/lib/reporting/week.ts";
import { DEFAULT_SCHEDULE } from "../src/lib/schedule.ts";
import type { Activity } from "../src/lib/work-log.ts";

const act = (userId: string, workDate: string, durationMinutes: number): Activity => ({
  id: `${userId}${workDate}${durationMinutes}`, userId, programmeId: "p1", programme: "EMBRACE", workDate, title: "Work", description: "Done.",
  durationMinutes, status: "completed", location: "office", outcome: null, blocker: null, version: 1, attachments: [],
});
const person = (id: string) => ({ id, fullName: id, jobTitle: "Officer", department: "M&E", departmentId: "d1", avatarUrl: null });

test("leave covers scheduled working days only", () => {
  // Thu 26 Nov to Tue 1 Dec 2026: Thu 8.5, Fri 6, weekend 0, Mon 8.5, Tue 8.5.
  assert.deepEqual(leaveSpan("2026-11-26", "2026-12-01").workingDays, 4);
  assert.equal(leaveSpan("2026-11-26", "2026-12-01").minutes, 510 + 360 + 510 + 510);
  assert.equal(leaveSpan("2026-11-28", "2026-11-29").workingDays, 0);
});

test("leave dates are validated", () => {
  assert.deepEqual(validateLeave("2026-12-02", "2026-12-02"), {});
  assert.ok(validateLeave("2026-12-03", "2026-12-02").endDate);
  assert.ok(validateLeave("2026-12-05", "2026-12-06").endDate); // weekend only
  assert.ok(validateLeave("", "2026-12-06").startDate);
  assert.ok(validateLeave("2026-01-01", "2027-06-01").endDate);
  assert.equal(leaveTense({ startDate: "2026-12-04", endDate: "2026-12-04" }, "2026-12-03"), "scheduled");
  assert.equal(leaveTense({ startDate: "2026-12-01", endDate: "2026-12-04" }, "2026-12-03"), "current");
  assert.equal(leaveTense({ startDate: "2026-11-01", endDate: "2026-11-04" }, "2026-12-03"), "past");
});

test("a day of leave expects nothing and adds nothing to work, overtime or outstanding hours", () => {
  assert.deepEqual(dayFigures(0, "2026-12-01", DEFAULT_SCHEDULE, true), { actual: 0, expected: 0, regular: 0, overtime: 0, unreported: 0, leave: 510 });
  assert.deepEqual(dayFigures(0, "2026-12-05", DEFAULT_SCHEDULE, true).leave, 0); // a Saturday holds no leave
  const leave = leaveDays([{ userId: "a", startDate: "2026-11-30", endDate: "2026-12-01" }]);
  const total = periodFigures([act("a", "2026-12-02", 600)], ["a"], ["2026-11-30", "2026-12-01", "2026-12-02"], DEFAULT_SCHEDULE, leave);
  assert.deepEqual(total, { actual: 600, expected: 510, regular: 510, overtime: 90, unreported: 0, leave: 1020 });
});

test("the timesheet marks leave across months and counts it apart from hours worked", () => {
  const leave = leaveDays([{ userId: "a", startDate: "2026-11-27", endDate: "2026-12-02" }]).get("a");
  const november = buildTimesheet([act("a", "2026-11-26", 510)], "2026-11", DEFAULT_SCHEDULE, "2026-12-03", leave);
  assert.deepEqual(november.days.filter((d) => d.leave).map((d) => d.date), ["2026-11-27", "2026-11-30"]);
  assert.equal(november.totals.leave, 360 + 510);
  assert.equal(november.totals.actual, 510);
  assert.equal(november.days.find((d) => d.date === "2026-11-27")!.state, "leave");
  assert.equal(november.days.find((d) => d.date === "2026-11-28")!.state, "off");
  const december = buildTimesheet([], "2026-12", DEFAULT_SCHEDULE, "2026-12-03", leave);
  assert.deepEqual(december.days.filter((d) => d.leave).map((d) => d.date), ["2026-12-01", "2026-12-02"]);
  assert.equal(december.totals.daysMissing, 0);
  assert.equal(december.totals.unreported, 0);
});

test("future leave is shown as upcoming and not counted as taken", () => {
  const leave = leaveDays([{ userId: "a", startDate: "2026-12-07", endDate: "2026-12-08" }]);
  const sheet = buildTimesheet([], "2026-12", DEFAULT_SCHEDULE, "2026-12-03", leave.get("a"));
  const day = sheet.days.find((d) => d.date === "2026-12-07")!;
  assert.equal(day.state, "leave");
  assert.equal(day.upcoming, true);
  const input: Input = { people: [{ id: "a", fullName: "A", department: null }], records: [], programmes: [], schedule: DEFAULT_SCHEDULE, today: "2026-12-10", leave };
  assert.equal(organisationFigures(input, { from: "2026-12-01", to: "2026-12-10" }).leaveDays, 2);
  assert.equal(organisationFigures({ ...input, today: "2026-12-07" }, { from: "2026-12-01", to: "2026-12-10" }).leaveDays, 0);
});

test("leave days leave reporting coverage, missing reports and programme hours alone", () => {
  const people = [{ id: "a", fullName: "A", department: null }, { id: "b", fullName: "B", department: null }];
  const records = [act("a", "2026-11-30", 510), act("a", "2026-12-01", 510), act("b", "2026-11-30", 510)];
  const leave = leaveDays([{ userId: "b", startDate: "2026-12-01", endDate: "2026-12-01" }]);
  const input: Input = { people, records, programmes: [{ id: "p1", name: "EMBRACE", shortName: "EMBRACE", kind: "programme", isActive: true }], schedule: DEFAULT_SCHEDULE, today: "2026-12-02", leave };
  const range = { from: "2026-11-30", to: "2026-12-01" };
  const figures = organisationFigures(input, range);
  assert.equal(figures.scheduledDays, 3);
  assert.equal(figures.dayCoverage, 1);
  assert.equal(figures.missingReports, 0);
  assert.equal(figures.unreported, 0);
  assert.equal(figures.leave, 510);
  assert.equal(figures.minutes, 1530);
  assert.equal(programmeFigures(input, range, range)[0].minutes, 1530);
  const without = organisationFigures({ ...input, leave: undefined }, range);
  assert.equal(without.missingReports, 1);
  assert.equal(personFigures(input, range).find((p) => p.person.id === "b")!.leaveDays, 1);
});

test("nobody expected to report gives no coverage figure rather than a division by zero", () => {
  const leave = leaveDays([{ userId: "a", startDate: "2026-11-30", endDate: "2026-12-01" }]);
  const input: Input = { people: [{ id: "a", fullName: "A", department: null }], records: [], programmes: [], schedule: DEFAULT_SCHEDULE, today: "2026-12-02", leave };
  const figures = organisationFigures(input, { from: "2026-11-30", to: "2026-12-01" });
  assert.equal(figures.dayCoverage, null);
  assert.equal(figures.hourCoverage, null);
});

test("on the overview, someone on leave is on leave, not awaiting a report", () => {
  const leave = leaveDays([{ userId: "b", startDate: "2026-12-01", endDate: "2026-12-03" }]);
  const rows = overviewRows([person("a"), person("b"), person("c")], [act("a", "2026-12-01", 510)], "2026-12-01", DEFAULT_SCHEDULE, "", leave);
  assert.deepEqual(rows.map((r) => r.status), ["reported", "leave", "missing"]);
  const summary = overviewSummary(rows);
  assert.equal(summary.missing, 1);
  assert.equal(summary.leave, 1);
  const week = lastSevenDays([act("a", "2026-12-01", 510)], new Set(["a", "b", "c"]), "2026-12-01", DEFAULT_SCHEDULE, "2026-12-03", leave);
  assert.equal(week.missing.at(-1), 1);
});

test("a person's day of leave is said so, and their week counts only the days due", () => {
  const leave = leaveDays([{ userId: "a", startDate: "2026-11-18", endDate: "2026-11-19" }]).get("a");
  const day = drillFor([], "day", "2026-11-18", DEFAULT_SCHEDULE, "2026-12-02", leave);
  assert.equal(day.days[0].state, "leave");
  assert.equal(day.total.leave, 510);
  const week = drillFor([act("a", "2026-11-16", 510), act("a", "2026-11-17", 510), act("a", "2026-11-20", 360)], "week", "2026-11-18", DEFAULT_SCHEDULE, "2026-12-02", leave);
  assert.equal(week.daysExpected, 3);
  assert.equal(week.daysReported, 3);
  assert.deepEqual(week.missingDates, []);
  assert.equal(week.total.leave, 1020);
  assert.equal(week.total.unreported, 0);
});

test("the forecast leaves out future leave from the capacity still to come", () => {
  const ids = ["a", "b", "c", "d"];
  const records = ids.flatMap((id) => ["2026-11-02", "2026-11-03", "2026-11-04", "2026-11-05", "2026-11-06", "2026-11-09"].map((d) => act(id, d, 480)));
  const base: Input = { people: ids.map((id) => ({ id, fullName: id, department: null })), records, programmes: [], schedule: DEFAULT_SCHEDULE, today: "2026-11-10" };
  const plain = forecast(base);
  const away = forecast({ ...base, leave: leaveDays(ids.map((userId) => ({ userId, startDate: "2026-11-23", endDate: "2026-11-27" }))) });
  assert.ok(plain.available && away.available);
  if (plain.available && away.available) assert.ok(Math.abs(plain.projected - away.projected - 5 * away.dailyRate) < 1e-6);
});
