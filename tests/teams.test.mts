/** Periods, teams and the shared report: the same records give the same figures at every level. */
import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";
import { PROGRAMMES, readDemoData, stableId } from "../scripts/demo/data.ts";
import { organisationFigures, personFigures, type Input } from "../src/lib/reporting/analytics.ts";
import { earlierPeriod, elapsed, periodLabel, periodRange } from "../src/lib/reporting/period.ts";
import { readSections, reportFigures, type ReportScope } from "../src/lib/reporting/report.ts";
import { COMPARISONS, teamFigures, type Team } from "../src/lib/reporting/teams.ts";
import { leaveDays } from "../src/lib/leave.ts";
import { DEFAULT_SCHEDULE } from "../src/lib/schedule.ts";
import type { Activity } from "../src/lib/work-log.ts";

const data = readDemoData(join(import.meta.dirname, "..", "demo-data"));
const programmes = PROGRAMMES.map((p) => ({ id: stableId(`programme:${p.code}`), name: p.name, shortName: p.shortName, kind: p.kind, isActive: true }));
const names = new Map(programmes.map((p) => [p.id, p.shortName]));
const people = data.users.filter((u) => u.role === "staff").map((u) => ({ id: u.id, fullName: u.fullName, department: u.department, departmentId: u.department }));
const records: Activity[] = data.logs.map((log) => ({ ...log, programme: names.get(log.programmeId)!, version: 1, attachments: [] }));
const today = "2026-12-03";
const input: Input = { people, records, programmes, schedule: DEFAULT_SCHEDULE, today };
const teams: Team[] = [...new Set(people.map((p) => p.department!))].sort().map((name) => ({ id: name, name, supervisor: null }));
const november = periodRange("month", "2026-11-17", today);
const sum = <T,>(items: T[], value: (item: T) => number) => items.reduce((total, item) => total + value(item), 0);

test("periods: a day, a Monday-to-Sunday week, a whole month", () => {
  assert.deepEqual(periodRange("day", "2026-12-02", today), { from: "2026-12-02", to: "2026-12-02" });
  assert.deepEqual(periodRange("week", "2026-12-03", today), { from: "2026-11-30", to: "2026-12-06" });
  assert.deepEqual(november, { from: "2026-11-01", to: "2026-11-30" });
  assert.deepEqual(periodRange("custom", "", today, "2026-11-10", "2026-12-31"), { from: "2026-11-10", to: today });
  assert.deepEqual(elapsed(periodRange("week", today, today), today), { from: "2026-11-30", to: today });
  assert.equal(periodLabel("month", november), "November 2026");
  assert.equal(periodLabel("week", { from: "2026-11-30", to: "2026-12-06" }), "30 Nov to 6 Dec 2026");
});

test("the earlier period is like for like", () => {
  // Monday is compared with the Friday before it, not the weekend.
  assert.deepEqual(earlierPeriod("day", periodRange("day", "2026-11-30", today), today, DEFAULT_SCHEDULE), { from: "2026-11-27", to: "2026-11-27" });
  // A week in progress is set against the same days of the week before.
  assert.deepEqual(earlierPeriod("week", periodRange("week", today, today), today, DEFAULT_SCHEDULE), { from: "2026-11-23", to: "2026-11-26" });
  // A month in progress against the same days of the month before; a whole month against the whole month before.
  assert.deepEqual(earlierPeriod("month", periodRange("month", today, today), today, DEFAULT_SCHEDULE), { from: "2026-11-01", to: "2026-11-03" });
  assert.deepEqual(earlierPeriod("month", november, today, DEFAULT_SCHEDULE), { from: "2026-10-01", to: "2026-10-31" });
});

test("teams add up to the organisation, with nobody counted twice", () => {
  const whole = organisationFigures(input, november);
  const rows = teamFigures(input, teams, november);
  assert.equal(sum(rows, (t) => t.members), people.length);
  for (const key of ["minutes", "activities", "completed", "blocked"] as const) assert.equal(sum(rows, (t) => t.figures[key]), whole[key], key);
  for (const key of ["overtime", "unreported", "expected", "leave", "scheduledDays", "missingReports"] as const) assert.equal(sum(rows, (t) => t.figures[key] ?? 0), whole[key], key);
});

test("organisation coverage is pooled over person-days, not an average of team percentages", () => {
  const whole = organisationFigures(input, november);
  const rows = teamFigures(input, teams, november);
  const pooled = sum(rows, (t) => (t.figures.scheduledDays ?? 0) - (t.figures.missingReports ?? 0)) / sum(rows, (t) => t.figures.scheduledDays ?? 0);
  assert.equal(whole.dayCoverage, pooled);
  const people_ = personFigures(input, november);
  assert.equal(whole.unreported, sum(people_, (p) => p.unreported));
});

test("overtime never cancels outstanding hours, between days or between people", () => {
  const a = people[0].id;
  const b = people[1].id;
  const day = (userId: string, workDate: string, durationMinutes: number): Activity => ({ ...records[0], id: `${userId}${workDate}`, userId, workDate, durationMinutes });
  const two: Input = { ...input, people: [people[0], people[1]], records: [day(a, "2026-11-02", 840), day(a, "2026-11-03", 120), day(b, "2026-11-02", 120)] };
  const figures = organisationFigures(two, { from: "2026-11-02", to: "2026-11-03" });
  // A: 14h then 2h on 8.5h days: 5.5h over, 6.5h outstanding. B: 2h then nothing: 6.5h and 8.5h outstanding.
  assert.equal(figures.overtime, 330);
  assert.equal(figures.unreported, 390 + 390 + 510);
});

test("leave is excluded from outstanding hours and coverage, and counted as leave hours", () => {
  const someone = people[2];
  const mine = records.filter((r) => r.userId === someone.id && r.workDate >= "2026-11-01");
  const free = ["2026-11-02", "2026-11-03", "2026-11-04", "2026-11-05", "2026-11-06"];
  const withoutWork = records.filter((r) => !(r.userId === someone.id && free.includes(r.workDate)));
  const leave = leaveDays([{ userId: someone.id, startDate: "2026-11-02", endDate: "2026-11-06" }]);
  const base: Input = { ...input, people: [someone], records: withoutWork };
  const before = organisationFigures(base, november);
  const after = organisationFigures({ ...base, leave }, november);
  assert.ok(mine.length > 0);
  assert.equal(after.leave, 4 * 510 + 360);
  assert.equal(after.leaveDays, 5);
  assert.equal(after.scheduledDays, before.scheduledDays! - 5);
  assert.equal(after.unreported, before.unreported! - (4 * 510 + 360));
  assert.equal(after.minutes, before.minutes);
});

test("the report reads the same figures as the organisation, and compares teams", () => {
  const scope: ReportScope = { period: "month", anchor: "2026-11-01", range: november, shown: november, earlier: { from: "2026-10-01", to: "2026-10-31" }, today, input, inTeam: people, teams, teamId: "", staffId: "", schedule: DEFAULT_SCHEDULE, leave: new Map() };
  const figures = reportFigures(scope);
  assert.deepEqual(figures.now, organisationFigures(input, november));
  assert.equal(figures.teams.length, teams.length);
  assert.equal(sum(figures.people, (p) => p.minutes), figures.now.minutes);
  assert.equal(sum(figures.programmes, (p) => p.minutes), figures.now.minutes);
  assert.equal(sum(figures.hours, (b) => b.minutes), figures.now.minutes);
  // Average hours per member treats teams of different sizes fairly.
  for (const t of figures.teams) assert.equal(COMPARISONS.average.value(t), t.figures.minutes / t.members);
  assert.equal(figures.reporting!.received, figures.now.scheduledDays! - figures.now.missingReports!);
  // A team report compares nothing; a supervisor's report never offers Team Comparison.
  assert.equal(reportFigures({ ...scope, teamId: teams[0].id, input: { ...input, people: people.filter((p) => p.departmentId === teams[0].id) } }).teams.length, 0);
  assert.deepEqual(readSections("teams,staff,unknown", false), ["staff"]);
  assert.ok(!readSections("", true).includes("records"));
  assert.equal(sum(figures.teams, (t) => t.reporting!.received), figures.reporting!.received);
});

test("a forecast is withheld until there is enough to go on", () => {
  const scope: ReportScope = { period: "month", anchor: today, range: periodRange("month", today, today), shown: { from: "2026-12-01", to: today }, earlier: { from: "2026-11-01", to: "2026-11-03" }, today, input, inTeam: people, teams, teamId: "", staffId: "", schedule: DEFAULT_SCHEDULE, leave: new Map() };
  const figures = reportFigures(scope);
  assert.equal(figures.projection.available, false);
  assert.equal(figures.now.dayCoverage === null || figures.now.dayCoverage >= 0, true);
});
