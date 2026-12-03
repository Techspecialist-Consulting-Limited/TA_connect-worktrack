/** Analytics reconciled against the supplied records. */
import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";
import { PROGRAMMES, readDemoData, stableId } from "../scripts/demo/data.ts";
import { periodFigures } from "../src/lib/calc.ts";
import { forecast, forecastSeries, organisationFigures, personFigures, programmeFigures, reportingTrend, trend, type Input } from "../src/lib/reporting/analytics.ts";
import { insights } from "../src/lib/reporting/insights.ts";
import { datesIn, defaultPreset, previousRange, resolveRange } from "../src/lib/reporting/period.ts";
import { buildTimesheet } from "../src/lib/reporting/timesheet.ts";
import { DEFAULT_SCHEDULE } from "../src/lib/schedule.ts";
import type { Activity } from "../src/lib/work-log.ts";

const data = readDemoData(join(import.meta.dirname, "..", "demo-data"));
const programmes = PROGRAMMES.map((p) => ({ id: stableId(`programme:${p.code}`), name: p.name, shortName: p.shortName, kind: p.kind, isActive: true }));
const names = new Map(programmes.map((p) => [p.id, p.shortName]));
const people = data.users.filter((u) => u.role === "staff").map((u) => ({ id: u.id, fullName: u.fullName, department: u.department }));
const records: Activity[] = data.logs.map((log) => ({ ...log, programme: names.get(log.programmeId)!, version: 1, attachments: [] }));
const input: Input = { people, records, programmes, schedule: DEFAULT_SCHEDULE, today: "2026-12-01" };
const november = { from: "2026-11-01", to: "2026-11-30" };
const october = { from: "2026-10-01", to: "2026-10-31" };
const total = (list: { minutes: number }[]) => list.reduce((sum, item) => sum + item.minutes, 0);

test("the supplied files are complete", () => {
  assert.equal(people.length, 36);
  assert.equal(records.length, 3076);
  const amara = records.filter((r) => r.userId === people[0].id && r.workDate === "2026-12-01");
  assert.equal(total(amara.map((r) => ({ minutes: r.durationMinutes }))), 390);
});

test("organisation, programme, staff, trend and timesheet totals agree", () => {
  const raw = records.filter((r) => r.workDate >= november.from && r.workDate <= november.to).reduce((sum, r) => sum + r.durationMinutes, 0);
  const whole = organisationFigures(input, november);
  assert.equal(whole.minutes, raw);
  assert.equal(total(programmeFigures(input, november, october)), raw);
  assert.equal(total(personFigures(input, november)), raw);
  assert.equal(total(trend(input, november, "week")), raw);
  const sheets = people.map((p) => buildTimesheet(records.filter((r) => r.userId === p.id), "2026-11", DEFAULT_SCHEDULE, input.today).totals);
  assert.equal(sheets.reduce((s, t) => s + t.actual, 0), raw);
  assert.equal(sheets.reduce((s, t) => s + t.overtime, 0), whole.overtime);
  assert.equal(sheets.reduce((s, t) => s + t.unreported, 0), whole.unreported);
  assert.equal(whole.regular! + whole.overtime!, raw);
  const shared = periodFigures(records, people.map((p) => p.id), datesIn(november));
  assert.equal(whole.overtime, shared.overtime);
});

test("a programme view shows recorded time only, never a share of the standard day", () => {
  const programmeId = stableId("programme:EMBRACE");
  const figures = organisationFigures({ ...input, programmeId }, november);
  assert.ok(figures.minutes > 0);
  for (const key of ["regular", "overtime", "expected", "unreported", "dayCoverage", "hourCoverage", "missingReports"] as const) assert.equal(figures[key], null);
});

test("an empty period gives zeroes and N/A, not errors", () => {
  const figures = organisationFigures(input, { from: "2025-01-04", to: "2025-01-05" });
  assert.equal(figures.minutes, 0);
  assert.equal(figures.dayCoverage, null);
  assert.equal(figures.overtimeShare, null);
  assert.equal(figures.averageDay, null);
});

test("today does not count against coverage", () => {
  const figures = organisationFigures(input, { from: "2026-12-01", to: "2026-12-01" });
  assert.equal(figures.dayCoverage, null);
  assert.equal(figures.missingReports, 0);
});

test("comparisons are like for like", () => {
  assert.deepEqual(previousRange("lastmonth", november), october);
  assert.deepEqual(previousRange("month", { from: "2026-11-01", to: "2026-11-10" }), { from: "2026-10-01", to: "2026-10-10" });
  assert.deepEqual(previousRange("week", resolveRange("week", "2026-12-02")), { from: "2026-11-23", to: "2026-11-25" });
  assert.deepEqual(resolveRange("last7", "2026-12-01"), { from: "2026-11-25", to: "2026-12-01" });
  assert.deepEqual(previousRange("last7", resolveRange("last7", "2026-12-01")), { from: "2026-11-18", to: "2026-11-24" });
  assert.equal(defaultPreset("2026-12-01", DEFAULT_SCHEDULE), "lastmonth");
  assert.equal(defaultPreset("2026-12-08", DEFAULT_SCHEDULE), "month");
});

test("no projection before five working days are complete, or for a finished month", () => {
  const early = forecast(input);
  assert.equal(early.available, false);
  assert.equal(early.availableFrom, "2026-12-08");
  const finished = forecast(input, "2026-11");
  assert.equal(finished.available, false);
});

test("a projection is the recorded time plus the daily average for the days to come", () => {
  const result = forecast({ ...input, today: "2026-11-16" });
  assert.ok(result.available);
  const toDate = records.filter((r) => r.workDate >= "2026-11-01" && r.workDate <= "2026-11-16").reduce((s, r) => s + r.durationMinutes, 0);
  assert.equal(result.actual, toDate);
  assert.equal(result.completedDays, 10);
  assert.equal(result.remainingDays, 10);
  assert.equal(result.projected, result.actual + result.dailyRate * 10);
});

test("poor reporting stops a projection", () => {
  const few = records.filter((r) => r.userId === people[0].id);
  const result = forecast({ ...input, records: few, today: "2026-11-16" });
  assert.equal(result.available, false);
  assert.equal("reason" in result && result.reason, "coverage");
});

test("the reporting trend adds up to the period's missing reports", () => {
  for (const grain of ["day", "week"] as const) {
    const buckets = reportingTrend(input, november, grain);
    assert.equal(buckets.reduce((s, b) => s + b.missing!, 0), organisationFigures(input, november).missingReports);
  }
  // A weekend has nothing to report against, which is not the same as nobody reporting.
  assert.equal(reportingTrend(input, november, "day").find((b) => b.key === "2026-11-01")!.coverage, null);
});

test("the projected line starts at what is recorded and ends at the projection", () => {
  const at = { ...input, today: "2026-11-16" };
  const result = forecast(at);
  const series = forecastSeries(at)!;
  assert.ok(result.available);
  assert.equal(series.find((d) => d.date === "2026-11-16")!.observed, result.actual);
  assert.equal(series.at(-1)!.projected, result.projected);
  assert.equal(forecastSeries(input), null);
});

test("November's observations state their evidence", () => {
  const found = insights(input, november, october);
  const text = found.map((i) => `${i.title}: ${i.evidence}`).join("\n");
  assert.match(text, /EMBRACE/);
  assert.match(text, /Overtime Increase: Monitoring and Evaluation/);
  assert.match(text, /Aggregate facility data expected this week has not arrived/);
  assert.equal(found[0].id, "gaps");
  assert.equal(found.at(-1)!.id, "overtime");
});
