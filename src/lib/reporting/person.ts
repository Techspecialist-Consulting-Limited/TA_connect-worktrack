/**
 * One person's day, week or month for the drill-down: the totals and the pattern behind them.
 * Everything comes from the same per-day figures as the timesheet, so they cannot disagree.
 */
import { addDays, weekdayOf } from "../dates.ts";
import type { Schedule } from "../schedule.ts";
import type { Activity } from "../work-log.ts";
import { sheetDays, monthDates, type SheetDay } from "./timesheet.ts";

export type Tab = "day" | "week" | "month";
export const TABS: Tab[] = ["day", "week", "month"];

export interface Drill {
  tab: Tab;
  days: SheetDay[];
  /** What the period amounts to. Standard time covers working days that are over, or have work on them. */
  total: { actual: number; expected: number; regular: number; overtime: number; unreported: number; leave: number; leaveTaken: number };
  daysReported: number;
  daysExpected: number;
  missingDates: string[];
  programmes: { id: string; name: string; minutes: number }[];
  byDay: Map<string, Map<string, number>>;
  statuses: { completed: number; inProgress: number; blocked: number };
  blocked: Activity[];
  activities: Activity[];
  blockedDates: Set<string>;
}

/** Monday to Sunday of the week holding a date. */
export function weekOf(date: string): string[] {
  const monday = addDays(date, -((weekdayOf(date) + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

export const datesFor = (tab: Tab, date: string): string[] => (tab === "day" ? [date] : tab === "week" ? weekOf(date) : monthDates(date.slice(0, 7)));

const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function drillFor(activities: Activity[], tab: Tab, date: string, schedule: Schedule, today: string, leave?: Set<string>): Drill {
  const dates = datesFor(tab, date);
  const inRange = activities.filter((a) => a.workDate >= dates[0] && a.workDate <= dates.at(-1)!);
  const days = sheetDays(inRange, dates, schedule, today, leave);

  // A day counts towards the standard once it is over, or has work on it: an open day with nothing yet is not short.
  const counted = days.filter((d) => d.expected > 0 && (d.date < today || d.actual > 0));
  const total = {
    actual: days.reduce((s, d) => s + d.actual, 0),
    expected: counted.reduce((s, d) => s + d.expected, 0),
    regular: days.reduce((s, d) => s + d.regular, 0),
    overtime: days.reduce((s, d) => s + d.overtime, 0),
    unreported: days.reduce((s, d) => s + d.unreported, 0),
    leave: days.reduce((s, d) => s + d.leave, 0),
    leaveTaken: days.filter((d) => d.leave && d.date < today).length,
  };
  const missingDates = days.filter((d) => d.state === "missing").map((d) => d.date);
  const completed = days.filter((d) => d.expected > 0 && d.date < today);
  const byProgramme = new Map<string, { id: string; name: string; minutes: number }>();
  const byDay = new Map<string, Map<string, number>>();
  for (const a of inRange) {
    const row = byProgramme.get(a.programmeId) ?? { id: a.programmeId, name: a.programme, minutes: 0 };
    row.minutes += a.durationMinutes;
    byProgramme.set(a.programmeId, row);
    const day = byDay.get(a.workDate) ?? new Map<string, number>();
    day.set(a.programmeId, (day.get(a.programmeId) ?? 0) + a.durationMinutes);
    byDay.set(a.workDate, day);
  }
  const programmes = [...byProgramme.values()].sort((x, y) => y.minutes - x.minutes);
  const blocked = inRange.filter((a) => a.status === "blocked");
  const drill: Drill = {
    tab, days, total, missingDates,
    daysExpected: completed.length,
    daysReported: completed.filter((d) => d.actual > 0).length,
    programmes, byDay,
    statuses: { completed: inRange.filter((a) => a.status === "completed").length, inProgress: inRange.filter((a) => a.status === "in_progress").length, blocked: blocked.length },
    blocked,
    activities: inRange.sort((a, b) => a.workDate.localeCompare(b.workDate)),
    blockedDates: new Set(blocked.map((a) => a.workDate)),
  };
  return drill;
}

export const weekdayName = (date: string) => WEEKDAY_NAMES[weekdayOf(date)];
