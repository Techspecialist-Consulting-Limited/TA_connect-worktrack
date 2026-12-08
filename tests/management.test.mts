/**
 * What management screens say about a period: reports due and received, what needs attention,
 * and when figures are complete enough to compare. Small made-up cases, one rule each.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { forecast, organisationFigures, personFigures, trend, type Input } from "../src/lib/reporting/analytics.ts";
import { insights } from "../src/lib/reporting/insights.ts";
import { attention, comparable, limitedData, reportingCount } from "../src/lib/reporting/management.ts";
import { reportFigures, summarySections, writtenSections, SECTION_KEYS, type ReportScope } from "../src/lib/reporting/report.ts";
import { analyticsWorkbook } from "../src/lib/reporting/excel-analytics.ts";
import { comparisonsFor, reportingRate, teamFigures, type Team } from "../src/lib/reporting/teams.ts";
import { leaveDays } from "../src/lib/leave.ts";
import { DEFAULT_SCHEDULE } from "../src/lib/schedule.ts";
import type { Activity } from "../src/lib/work-log.ts";

const programmes = ["a", "b"].map((id) => ({ id, name: `Programme ${id}`, shortName: id.toUpperCase(), kind: "programme" as const, isActive: true }));
const person = (id: string, team: string) => ({ id, fullName: id, department: team, departmentId: team });
const people = [person("p1", "North"), person("p2", "North"), person("p3", "South")];
const teams: Team[] = ["North", "South"].map((id) => ({ id, name: id, supervisor: null }));
let n = 0;
const work = (userId: string, workDate: string, minutes = 510, extra: Partial<Activity> = {}): Activity => ({
  id: `r${n++}`, userId, workDate, programmeId: "a", programme: "A", title: "Work", description: "Done", durationMinutes: minutes,
  status: "completed", location: null, blocker: null, outcome: null, version: 1, attachments: [], ...extra,
});
const input = (records: Activity[], extra: Partial<Input> = {}): Input => ({ people, records, programmes, schedule: DEFAULT_SCHEDULE, today: "2026-11-18", ...extra });
const day = (date: string) => ({ from: date, to: date });
const week = { from: "2026-11-16", to: "2026-11-22" };

const found = (data: Input, range: { from: string; to: string }) => attention(data, range, reportingCount(data, range), personFigures(data, range));

test("an open day awaits reports and raises nothing about reporting", () => {
  const data = input([work("p1", "2026-11-18")]);
  assert.deepEqual(reportingCount(data, day("2026-11-18")), { received: 1, expected: 3, missing: 0, awaiting: 2 });
  assert.deepEqual(found(data, day("2026-11-18")), []);
  // The start of a working day: none received is still not overdue, and still counted.
  assert.deepEqual(reportingCount(input([]), day("2026-11-18")), { received: 0, expected: 3, missing: 0, awaiting: 3 });
});

test("a day over with nothing reported is missing, never nothing to attend to", () => {
  const data = input([]);
  assert.deepEqual(reportingCount(data, day("2026-11-17")), { received: 0, expected: 3, missing: 3, awaiting: 0 });
  const [first] = found(data, week);
  assert.equal(first.id, "reports");
  // Two completed days each for three people; no repeated-gap threshold is needed to say so.
  assert.match(first.title, /^6 missing reports$/);
  assert.ok(limitedData(reportingCount(data, week)));
});

test("a fully reported day has nothing to attend to, and several activities are one report", () => {
  const data = input([work("p1", "2026-11-17", 300), work("p1", "2026-11-17", 210), work("p2", "2026-11-17"), work("p3", "2026-11-17")]);
  assert.deepEqual(reportingCount(data, day("2026-11-17")), { received: 3, expected: 3, missing: 0, awaiting: 0 });
  assert.deepEqual(found(data, day("2026-11-17")), []);
});

test("leave is expected nothing, even when a whole team is away", () => {
  const leave = leaveDays([{ userId: "p1", startDate: "2026-11-17", endDate: "2026-11-17" }, { userId: "p2", startDate: "2026-11-17", endDate: "2026-11-17" }]);
  const data = input([work("p3", "2026-11-17")], { leave });
  assert.deepEqual(reportingCount(data, day("2026-11-17")), { received: 1, expected: 1, missing: 0, awaiting: 0 });
  const north = teamFigures(data, teams, day("2026-11-17"))[0];
  assert.equal(north.reporting!.expected, 0);
  assert.equal(reportingRate(north), null);
  assert.equal(north.figures.unreported, 0);
  assert.equal(north.onLeaveOnDay, 2);
});

test("a team can have overtime and outstanding hours at once, and part days are not missing reports", () => {
  const data = input([work("p1", "2026-11-17", 600), work("p2", "2026-11-17", 120), work("p3", "2026-11-17")]);
  const figures = organisationFigures(data, day("2026-11-17"));
  assert.equal(figures.overtime, 90);
  assert.equal(figures.unreported, 390);
  const [first] = found(data, day("2026-11-17"));
  assert.equal(first.id, "outstanding");
  const [bucket] = trend(data, day("2026-11-17"), "day");
  assert.deepEqual([bucket.regular, bucket.overtime, bucket.expected, bucket.outstanding, bucket.missing], [1140, 90, 1530, 390, 0]);
});

test("blocked work is raised from the selected day only", () => {
  const data = input([work("p1", "2026-11-16", 510, { status: "blocked", blocker: "No data" }), work("p1", "2026-11-17"), work("p2", "2026-11-17"), work("p3", "2026-11-17")]);
  assert.deepEqual(found(data, day("2026-11-17")), []);
  assert.equal(found(data, day("2026-11-16")).find((a) => a.id === "blocked")!.title, "1 blocked activity");
});

/** Two Monday-to-Friday weeks, everyone reporting every day: B's hours fall while its share rises. */
const dates = (monday: number) => [0, 1, 2, 3, 4].map((i) => `2026-11-${String(monday + i).padStart(2, "0")}`);
const fortnight = [
  ...dates(2).flatMap((d) => people.flatMap((p) => [work(p.id, d, 390), work(p.id, d, 120, { programmeId: "b", programme: "B" })])),
  ...dates(9).flatMap((d) => people.flatMap((p) => [work(p.id, d, 60), work(p.id, d, 60, { programmeId: "b", programme: "B" })])),
];
const first = { from: "2026-11-02", to: "2026-11-08" };
const second = { from: "2026-11-09", to: "2026-11-15" };

test("hours are named by their own direction, whatever the share did", () => {
  const data = input(fortnight);
  const b = insights(data, second, first, { compare: true, reliable: true }).find((i) => i.id === "programme-b")!;
  assert.equal(b.title, "B: hours down 50%");
  assert.match(b.text, /30h to 15h\. Share of hours 24% to 50%/);
});

test("no comparison is drawn from thin or unlike reporting", () => {
  assert.ok(comparable({ dayCoverage: 0.9, expected: 1000 }, { dayCoverage: 0.85, expected: 950 }));
  assert.ok(!comparable({ dayCoverage: 0.11, expected: 1000 }, { dayCoverage: 0.9, expected: 1000 }));
  assert.ok(!comparable({ dayCoverage: 0.95, expected: 1000 }, { dayCoverage: 0.7, expected: 1000 }));
  // A month so far against a whole month.
  assert.ok(!comparable({ dayCoverage: 0.9, expected: 300 }, { dayCoverage: 0.9, expected: 1000 }));
  assert.ok(!comparable({ dayCoverage: 0.9, expected: 1000 }, { dayCoverage: null, expected: 0 }));
  assert.deepEqual(insights(input(fortnight), second, first, { compare: false, reliable: false }), []);
});

test("a programme view has no reporting count, outstanding hours or insights", () => {
  const data = input(fortnight, { programmeId: "b" });
  assert.equal(reportingCount(data, second), null);
  assert.equal(organisationFigures(data, second).unreported, null);
  assert.deepEqual(insights(data, second, first, { compare: true, reliable: true }), []);
});

test("a forecast needs more than a handful of people", () => {
  const data = input(fortnight, { today: "2026-11-16" });
  const result = forecast(data, "2026-11");
  assert.equal(result.available, false);
  assert.equal("reason" in result && result.reason, "people");
});

const scope = (data: Input, range: { from: string; to: string }): ReportScope => ({
  period: "week", anchor: range.from, range, shown: range, earlier: first, today: data.today, input: data, inTeam: people, teams, teamId: "", staffId: "", schedule: DEFAULT_SCHEDULE, leave: new Map(),
});

test("a summary leaves out empty sections; a detailed report keeps its zeros", () => {
  const figures = reportFigures(scope(input([]), second));
  const summary = writtenSections(summarySections(true), figures);
  assert.deepEqual(summary, ["metrics", "attention", "teams"]);
  const detailed = writtenSections(SECTION_KEYS, figures);
  assert.ok(detailed.includes("overtime") && detailed.includes("leave") && detailed.includes("records"));
  assert.deepEqual(comparisonsFor(figures.teams), ["rate", "outstanding"]);
});

test("the Excel report holds the same figures as the screen", () => {
  const data = input(fortnight);
  const reportScope = scope(data, second);
  const figures = reportFigures(reportScope);
  const book = analyticsWorkbook({
    scope: { ...reportScope, label: "9 to 15 Nov 2026", programmes, programmeId: "", staff: people },
    records: [], sections: SECTION_KEYS, viewer: "Tester", scopeName: "Whole Organisation",
  });
  const metric = (name: string) => {
    let value: unknown;
    book.getWorksheet("Key Metrics")!.eachRow((row) => { if (row.getCell(1).value === name) value = row.getCell(2).value; });
    return value;
  };
  assert.equal(metric("Reports Received"), figures.reporting!.received);
  assert.equal(metric("Expected Reports"), figures.reporting!.expected);
  assert.equal(metric("Hours Worked"), figures.now.minutes / 60);
  assert.equal(metric("Outstanding Hours"), figures.now.unreported! / 60);
  let outstanding = 0;
  book.getWorksheet("Outstanding Hours")!.eachRow((row, i) => { if (i > 1) outstanding += Number(row.getCell(4).value); });
  assert.equal(outstanding, figures.now.unreported! / 60);
});
