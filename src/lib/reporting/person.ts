/**
 * One person's day, week or month for the drill-down: the totals, the pattern behind them and a
 * few plain sentences about what matters most. Everything comes from the same per-day figures as
 * the timesheet, so the numbers cannot disagree with it. The sentences follow fixed rules; they
 * state facts and do not judge anyone.
 */
import { addDays, weekdayOf } from "../dates.ts";
import { hours, shortDate } from "../format.ts";
import type { Schedule } from "../schedule.ts";
import type { Activity } from "../work-log.ts";
import { sheetDays, monthDates, type SheetDay } from "./timesheet.ts";

export type Tab = "day" | "week" | "month";
export const TABS: Tab[] = ["day", "week", "month"];

/** Where a headline leads: another day, or the activities behind it. */
export interface Headline {
  /** The metric's name, e.g. "Top Programme". */
  label: string;
  /** Its value, e.g. "EMBRACE, 61% of hours worked". */
  text: string;
  to?: { day?: string; programme?: string; status?: "completed" | "in_progress" | "blocked" };
}

export interface Drill {
  tab: Tab;
  days: SheetDay[];
  /** What the period amounts to. Standard time covers working days that are over, or have work on them. */
  total: { actual: number; expected: number; regular: number; overtime: number; unreported: number; leave: number };
  daysReported: number;
  daysExpected: number;
  missingDates: string[];
  programmes: { id: string; name: string; minutes: number }[];
  byDay: Map<string, Map<string, number>>;
  statuses: { completed: number; inProgress: number; blocked: number };
  blocked: Activity[];
  activities: Activity[];
  blockedDates: Set<string>;
  headlines: Headline[];
}

/** Monday to Sunday of the week holding a date. */
export function weekOf(date: string): string[] {
  const monday = addDays(date, -((weekdayOf(date) + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

export const datesFor = (tab: Tab, date: string): string[] => (tab === "day" ? [date] : tab === "week" ? weekOf(date) : monthDates(date.slice(0, 7)));

const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function listDates(dates: string[]): string {
  const shown = dates.slice(0, 4).map((d) => shortDate(d).replace(/^\w+ /, ""));
  return dates.length > 4 ? `${shown.join(", ")} and ${dates.length - 4} more` : shown.length > 1 ? `${shown.slice(0, -1).join(", ")} and ${shown.at(-1)}` : shown[0];
}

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
    headlines: [],
  };
  drill.headlines = headlines(drill, date);
  return drill;
}

/** The few facts worth reading first, most important first: gaps, blocked work, overtime, where the time went. */
export function headlines(drill: Drill, date: string): Headline[] {
  const found: Headline[] = [];
  const { tab, total, missingDates, blocked, programmes } = drill;
  if (tab === "day") {
    const day = drill.days[0];
    if (day.state === "leave") found.push({ label: "Reporting Status", text: "On Leave" });
    else if (day.state === "missing") found.push({ label: "Reporting Status", text: "No Work Report" });
    else if (day.state === "open") found.push({ label: "Reporting Status", text: "Not yet reported today" });
    else if (day.state === "off" && !day.actual) found.push({ label: "Reporting Status", text: "Not a working day" });
  } else if (missingDates.length) {
    found.push({ label: "No Work Report", text: listDates(missingDates), to: { day: missingDates[0] } });
  }
  const leaveDates = tab === "day" ? [] : drill.days.filter((d) => d.leave).map((d) => d.date);
  if (leaveDates.length) found.push({ label: "On Leave", text: listDates(leaveDates), to: { day: leaveDates[0] } });
  if (blocked.length) {
    const latest = [...blocked].sort((a, b) => b.workDate.localeCompare(a.workDate))[0];
    found.push({ label: "Blocked Work Entries", text: `${blocked.length}${latest.blocker ? ` (latest: “${latest.blocker.replace(/\.$/, "")}”)` : ""}`, to: { status: "blocked" } });
  }
  // On a day, the overtime and the outstanding hours are the cards above, so they are not repeated.
  if (tab !== "day" && total.overtime > 0) {
    const worst = [...drill.days].sort((a, b) => b.overtime - a.overtime)[0];
    found.push({ label: "Overtime Hours", text: `${hours(total.overtime)}${drill.days.filter((d) => d.overtime > 0).length > 1 ? `. Highest: ${shortDate(worst.date)}, ${hours(worst.overtime)}` : ` on ${shortDate(worst.date)}`}`, to: { day: worst.date } });
  }
  if (programmes.length && total.actual > 0) {
    const top = programmes[0];
    const share = Math.round((top.minutes / total.actual) * 100);
    if (tab !== "day" && share >= 50 && programmes.length > 1) found.push({ label: "Top Programme", text: `${top.name}, ${share}% of hours worked`, to: { programme: top.id } });
    else if (tab === "day" && programmes.length > 1) found.push({ label: "Top Programme", text: `${top.name}, ${hours(top.minutes)}`, to: { programme: top.id } });
  }
  if (!found.length && tab !== "day" && drill.daysExpected > 0) found.push({ label: "Reporting Coverage", text: "All working days reported" });
  void date;
  return found.slice(0, 3);
}

export const weekdayName = (date: string) => WEEKDAY_NAMES[weekdayOf(date)];
