/** The dates behind the calendar: a Monday-first grid of whole weeks, and moving through it. */
import { addDays, weekdayOf } from "./dates.ts";
import { monthDates, shiftMonth } from "./reporting/timesheet.ts";

/** Whole weeks covering a "YYYY-MM" month, with the neighbouring months' dates filling the ends. */
export function calendarWeeks(month: string): string[][] {
  const first = `${month}-01`;
  const last = monthDates(month).at(-1)!;
  let date = addDays(first, -((weekdayOf(first) + 6) % 7));
  const weeks: string[][] = [];
  while (date <= last) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(date, i)));
    date = addDays(date, 7);
  }
  return weeks;
}

/** The same day of another month, or that month's last day where it has no such day. */
export function addMonths(date: string, by: number): string {
  const dates = monthDates(shiftMonth(date.slice(0, 7), by));
  return dates[Math.min(Number(date.slice(8)), dates.length) - 1];
}

export const clampDate = (date: string, min?: string, max?: string) => (min && date < min ? min : max && date > max ? max : date);

/** Where a key takes the focused date, or null when the key is not a calendar key. */
export function dateForKey(date: string, key: string, shift: boolean): string | null {
  const weekday = (weekdayOf(date) + 6) % 7;
  switch (key) {
    case "ArrowLeft": return addDays(date, -1);
    case "ArrowRight": return addDays(date, 1);
    case "ArrowUp": return addDays(date, -7);
    case "ArrowDown": return addDays(date, 7);
    case "Home": return addDays(date, -weekday);
    case "End": return addDays(date, 6 - weekday);
    case "PageUp": return addMonths(date, shift ? -12 : -1);
    case "PageDown": return addMonths(date, shift ? 12 : 1);
    default: return null;
  }
}
