/** Which summary cards show, in what order, and what they say. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { DETAIL_ORDER, TEAM_DAY_ORDER, TEAM_PERIOD_ORDER, TIMESHEET_ORDER, visibleMetrics } from "../src/lib/reporting/metrics.ts";

const seen = (...args: Parameters<typeof visibleMetrics>) => visibleMetrics(...args).map((m) => `${m.label} ${m.value}${m.unit ?? ""}`);

test("a month with nothing but hours shows only Hours Worked", () => {
  assert.deepEqual(seen({ worked: 9600, outstanding: 0, leave: 0, overtime: 0 }, TIMESHEET_ORDER, "worked"), ["Hours Worked 160h"]);
});

test("timesheet cards keep their order of importance", () => {
  assert.deepEqual(seen({ overtime: 150, leave: 1, outstanding: 1140, worked: 900 }, TIMESHEET_ORDER), ["Hours Worked 15h", "Outstanding Hours 19h", "Leave Taken 1day", "Overtime 2.5h"]);
  assert.deepEqual(seen({ leave: 3 }, TIMESHEET_ORDER), ["Leave Taken 3days"]);
});

test("a month with nothing at all still says Hours Worked 0h", () => {
  assert.deepEqual(seen({}, TIMESHEET_ORDER, "worked"), ["Hours Worked 0h"]);
});

test("an open day shows what remains, and no card for what is zero", () => {
  assert.deepEqual(seen({ worked: 390, remaining: 120, ongoing: 1, blocked: 0 }, DETAIL_ORDER), ["Hours Worked 6.5h", "Hours Remaining 2h", "Ongoing Work 1"]);
});

test("a team's day: reports received out of those expected, then the rest", () => {
  assert.deepEqual(seen({ received: 7, expected: 9, awaiting: 2, worked: 2910, onLeave: 1 }, TEAM_DAY_ORDER), ["Reports Received 7/9", "Awaiting Reports 2", "Hours Worked 48.5h", "On Leave 1"]);
});

test("none received of those expected is shown, not hidden", () => {
  assert.deepEqual(seen({ received: 0, expected: 10, awaiting: 10 }, TEAM_DAY_ORDER), ["Reports Received 0/10", "Awaiting Reports 10"]);
});

test("no reports expected means no Reports Received card for a period", () => {
  assert.deepEqual(seen({ received: 0, expected: 0, worked: 120 }, TEAM_PERIOD_ORDER), ["Hours Worked 2h"]);
});
