import assert from "node:assert/strict";
import { test } from "node:test";
import { dayFigures, periodFigures } from "../src/lib/calc.ts";
import { buildTimesheet, monthDates } from "../src/lib/reporting/timesheet.ts";
import { DEFAULT_SCHEDULE } from "../src/lib/schedule.ts";

const record = (workDate: string, durationMinutes: number, userId = "a") => ({ userId, workDate, durationMinutes });

test("a Tuesday: 3.5 + 3 is 6.5 hours, and 3 more makes 8.5 regular and 1 overtime", () => {
  assert.equal(dayFigures(210 + 180, "2026-12-01").overtime, 0);
  assert.deepEqual(dayFigures(210 + 180 + 180, "2026-12-01"), { actual: 570, expected: 510, regular: 510, overtime: 60, unreported: 0, leave: 0 });
});

test("Friday has 6 standard hours and a weekend has none", () => {
  assert.deepEqual(dayFigures(420, "2026-12-04"), { actual: 420, expected: 360, regular: 360, overtime: 60, unreported: 0, leave: 0 });
  assert.deepEqual(dayFigures(120, "2026-12-05"), { actual: 120, expected: 0, regular: 0, overtime: 120, unreported: 0, leave: 0 });
});

test("a short day never cancels another day's overtime", () => {
  const total = periodFigures([record("2026-12-01", 570), record("2026-12-02", 450)], ["a"], ["2026-12-01", "2026-12-02"]);
  assert.equal(total.overtime, 60);
  assert.equal(total.unreported, 60);
});

test("a month holds exactly its own dates", () => {
  assert.equal(monthDates("2026-11").length, 30);
  assert.equal(monthDates("2028-02").length, 29);
  const sheet = buildTimesheet([record("2026-10-31", 60), record("2026-11-01", 60), record("2026-11-30", 90), record("2026-12-01", 60)], "2026-11", DEFAULT_SCHEDULE, "2026-12-02");
  assert.equal(sheet.totals.actual, 150);
  assert.equal(sheet.totals.overtime, 60); // the 1st is a Sunday
  assert.equal(sheet.days.length, 30);
});

test("today and later dates are not reporting gaps", () => {
  const sheet = buildTimesheet([], "2026-12", DEFAULT_SCHEDULE, "2026-12-02");
  assert.deepEqual(sheet.days.slice(0, 3).map((d) => d.state), ["missing", "open", "future"]);
  assert.equal(sheet.totals.unreported, 510);
  assert.equal(sheet.totals.daysMissing, 1);
  assert.equal(sheet.complete, false);
});
