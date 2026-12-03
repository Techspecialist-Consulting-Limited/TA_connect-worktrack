/**
 * The one calculation of time. Screens, analytics, timesheets and exports all use it, so
 * they cannot disagree. Overtime and gaps are worked out for each person on each date and
 * then added up: a short day never cancels another day's overtime. Overtime here is a
 * reporting figure, not a pay entitlement, and unreported time is not proof of absence.
 *
 * A day of leave expects nothing: its scheduled minutes are counted as leave instead, so leave
 * never adds to hours worked, overtime or outstanding hours.
 */
import { weekdayOf } from "./dates.ts";
import { onLeave, type LeaveDays } from "./leave.ts";
import { DEFAULT_SCHEDULE, type Schedule } from "./schedule.ts";

export interface TimedRecord {
  userId: string;
  workDate: string;
  durationMinutes: number;
}

export interface DayFigures {
  actual: number;
  expected: number;
  regular: number;
  overtime: number;
  unreported: number;
  /** Scheduled minutes covered by leave. */
  leave: number;
}

export const expectedMinutes = (date: string, schedule: Schedule = DEFAULT_SCHEDULE) => schedule[weekdayOf(date)];

export function dayFigures(actual: number, date: string, schedule: Schedule = DEFAULT_SCHEDULE, leave = false): DayFigures {
  const scheduled = expectedMinutes(date, schedule);
  const expected = leave ? 0 : scheduled;
  return {
    actual,
    expected,
    regular: Math.min(actual, expected),
    overtime: Math.max(actual - expected, 0),
    unreported: Math.max(expected - actual, 0),
    leave: leave ? scheduled : 0,
  };
}

/** Minutes recorded by each person on each date. */
export function minutesByPersonDate(records: Iterable<TimedRecord>): Map<string, Map<string, number>> {
  const people = new Map<string, Map<string, number>>();
  for (const record of records) {
    let days = people.get(record.userId);
    if (!days) people.set(record.userId, (days = new Map()));
    days.set(record.workDate, (days.get(record.workDate) ?? 0) + record.durationMinutes);
  }
  return people;
}

/**
 * Totals for the given people over the given dates. A scheduled date without a record counts
 * as unreported; a date outside the list is not counted at all.
 */
export function periodFigures(records: Iterable<TimedRecord>, userIds: string[], dates: string[], schedule: Schedule = DEFAULT_SCHEDULE, leave?: LeaveDays): DayFigures {
  const byPerson = minutesByPersonDate(records);
  const total: DayFigures = { actual: 0, expected: 0, regular: 0, overtime: 0, unreported: 0, leave: 0 };
  for (const userId of userIds) {
    for (const date of dates) {
      const day = dayFigures(byPerson.get(userId)?.get(date) ?? 0, date, schedule, onLeave(leave, userId, date));
      total.actual += day.actual;
      total.expected += day.expected;
      total.regular += day.regular;
      total.overtime += day.overtime;
      total.unreported += day.unreported;
      total.leave += day.leave;
    }
  }
  return total;
}
