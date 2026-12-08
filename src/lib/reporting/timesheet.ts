/**
 * A month for one person, generated from the stored records. There is nothing to type into a
 * timesheet: a correction is made to the record it came from.
 */
import { dayFigures, type DayFigures } from "../calc.ts";
import { addDays, isDateKey, weekdayOf } from "../dates.ts";
import type { Schedule } from "../schedule.ts";
import type { TimedRecord } from "../calc.ts";

export const isMonth = (value: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(value) && isDateKey(`${value}-01`);

export function monthDates(month: string): string[] {
  const dates: string[] = [];
  for (let date = `${month}-01`; date.startsWith(month); date = addDays(date, 1)) dates.push(date);
  return dates;
}

export function shiftMonth(month: string, by: number): string {
  const date = new Date(`${month}-01T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + by);
  return date.toISOString().slice(0, 7);
}

export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export interface SheetDay extends DayFigures {
  date: string;
  day: number;
  weekday: string;
  weekend: boolean;
  /** "missing" is a past scheduled date with no record; it says nothing about attendance. "leave" is a scheduled day of recorded leave. */
  state: "recorded" | "missing" | "off" | "open" | "future" | "leave";
  /** After today: nothing on it can be opened yet. */
  upcoming: boolean;
}

/** Each of the given dates for one person: what was recorded, what was expected and what the day amounts to. */
export function sheetDays(records: TimedRecord[], dates: string[], schedule: Schedule, today: string, leave?: Set<string>): SheetDay[] {
  const byDate = new Map<string, number>();
  for (const record of records) byDate.set(record.workDate, (byDate.get(record.workDate) ?? 0) + record.durationMinutes);
  return dates.map((date) => {
    const actual = byDate.get(date) ?? 0;
    const figures = dayFigures(actual, date, schedule, Boolean(leave?.has(date)));
    const state = actual ? "recorded" : figures.leave ? "leave" : date > today ? "future" : !figures.expected ? "off" : date === today ? "open" : "missing";
    // Today is not over, and later dates have not happened: neither has a gap yet.
    const unreported = date >= today ? 0 : figures.unreported;
    return { ...figures, unreported, date, day: Number(date.slice(8)), weekday: WEEKDAYS[weekdayOf(date)], weekend: [0, 6].includes(weekdayOf(date)), state, upcoming: date > today };
  });
}

export function buildTimesheet(records: TimedRecord[], month: string, schedule: Schedule, today: string, leave?: Set<string>) {
  const days = sheetDays(records, monthDates(month), schedule, today, leave);
  const total = (key: keyof DayFigures) => days.reduce((sum, day) => sum + day[key], 0);
  return {
    month,
    days,
    totals: {
      actual: total("actual"),
      regular: total("regular"),
      overtime: total("overtime"),
      unreported: total("unreported"),
      /** All leave in the month, including days still to come. */
      leave: total("leave"),
      daysOnLeave: days.filter((day) => day.leave).length,
      /** Leave days already over: the same rule as the management figures. */
      leaveTaken: days.filter((day) => day.leave && day.date < today).map((day) => day.date),
      expectedToDate: days.reduce((sum, day) => sum + (day.date < today ? day.expected : 0), 0),
      daysRecorded: days.filter((day) => day.actual).length,
      daysMissing: days.filter((day) => day.state === "missing").length,
    },
    complete: days.at(-1)!.date < today,
  };
}

export type Timesheet = ReturnType<typeof buildTimesheet>;
