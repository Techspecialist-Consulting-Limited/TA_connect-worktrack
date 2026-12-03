/** Date ranges for analytics, and the earlier range each is compared with. */
import { addDays, isDateKey, weekdayOf } from "../dates.ts";
import { expectedMinutes } from "../calc.ts";
import type { Schedule } from "../schedule.ts";
import { monthDates, shiftMonth } from "./timesheet.ts";

export const PRESETS = ["month", "lastmonth", "last7", "week", "today", "custom"] as const;
export type Preset = (typeof PRESETS)[number];
export const PRESET_LABELS: Record<Preset, string> = { month: "This month", lastmonth: "Last month", last7: "Last 7 days", week: "This week", today: "Today", custom: "Custom dates" };

export interface Range {
  from: string;
  to: string;
}

export function datesIn({ from, to }: Range): string[] {
  const dates: string[] = [];
  for (let date = from; date <= to && dates.length < 1100; date = addDays(date, 1)) dates.push(date);
  return dates;
}

export const mondayOf = (date: string) => addDays(date, -((weekdayOf(date) + 6) % 7));

/** The month so far is too thin to open on until five working days are complete. */
export function defaultPreset(today: string, schedule: Schedule): Preset {
  const complete = datesIn({ from: `${today.slice(0, 7)}-01`, to: addDays(today, -1) }).filter((d) => expectedMinutes(d, schedule) > 0).length;
  return today.endsWith("-01") || complete < 5 ? "lastmonth" : "month";
}

export function resolveRange(preset: Preset, today: string, from = "", to = ""): Range {
  switch (preset) {
    case "today":
      return { from: today, to: today };
    case "week":
      return { from: mondayOf(today), to: today };
    case "last7":
      return { from: addDays(today, -6), to: today };
    case "month":
      return { from: `${today.slice(0, 7)}-01`, to: today };
    case "lastmonth": {
      const dates = monthDates(shiftMonth(today.slice(0, 7), -1));
      return { from: dates[0], to: dates.at(-1)! };
    }
    case "custom": {
      const end = isDateKey(to) && to <= today ? to : today;
      let start = isDateKey(from) && from <= end ? from : `${end.slice(0, 7)}-01`;
      if (start < addDays(end, -731)) start = addDays(end, -731);
      return { from: start, to: end };
    }
  }
}

/** The like-for-like earlier period. */
export function previousRange(preset: Preset, range: Range): Range {
  if (preset === "month" || preset === "lastmonth") {
    const dates = monthDates(shiftMonth(range.from.slice(0, 7), -1));
    // A month so far is set against the same number of days of the month before.
    const end = preset === "month" ? dates[Math.min(Number(range.to.slice(8)), dates.length) - 1] : dates.at(-1)!;
    return { from: dates[0], to: end };
  }
  if (preset === "week") return { from: addDays(range.from, -7), to: addDays(range.to, -7) };
  const length = datesIn(range).length;
  return { from: addDays(range.from, -length), to: addDays(range.from, -1) };
}

/**
 * The reporting periods used by the Overview, Analytics & Reports and exports. A period is
 * anchored on one date: its day, the Monday-to-Sunday week holding it, or its month.
 */
export const PERIODS = ["day", "week", "month", "custom"] as const;
export type Period = (typeof PERIODS)[number];
export const PERIOD_LABELS: Record<Period, string> = { day: "Daily", week: "Weekly", month: "Monthly", custom: "Custom" };

export function periodRange(period: Period, anchor: string, today: string, from = "", to = ""): Range {
  switch (period) {
    case "day":
      return { from: anchor, to: anchor };
    case "week":
      return { from: mondayOf(anchor), to: addDays(mondayOf(anchor), 6) };
    case "month": {
      const dates = monthDates(anchor.slice(0, 7));
      return { from: dates[0], to: dates.at(-1)! };
    }
    case "custom":
      return resolveRange("custom", today, from, to);
  }
}

/** The part of a period that has begun: future days hold no work and expect none. */
export const elapsed = (range: Range, today: string): Range => ({ from: range.from, to: range.to < today ? range.to : today });

/**
 * The like-for-like earlier period, over the days elapsed so far: the working day before, the
 * week before, the same days of the month before, or the same number of days before.
 */
export function earlierPeriod(period: Period, range: Range, today: string, schedule: Schedule): Range {
  const so = elapsed(range, today);
  if (period === "day") {
    let day = addDays(so.from, -1);
    for (let i = 0; i < 14 && expectedMinutes(day, schedule) === 0; i++) day = addDays(day, -1);
    return { from: day, to: day };
  }
  if (period === "week") return { from: addDays(so.from, -7), to: addDays(so.to, -7) };
  if (period === "month") return previousRange(so.to < range.to ? "month" : "lastmonth", so);
  return previousRange("custom", so);
}

/** "Thursday, 3 December 2026", "30 Nov to 6 Dec 2026", "December 2026". */
export function periodLabel(period: Period, range: Range): string {
  const day = (key: string, year = true) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "short", ...(year ? { year: "numeric" } : {}) }).format(new Date(`${key}T00:00:00Z`));
  if (period === "day") return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(`${range.from}T00:00:00Z`));
  if (period === "month") return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", month: "long", year: "numeric" }).format(new Date(`${range.from}T00:00:00Z`));
  return range.from === range.to ? day(range.from) : `${day(range.from, range.from.slice(0, 4) !== range.to.slice(0, 4))} to ${day(range.to)}`;
}

/** Where a period opens when none is asked for: today, or for a month the last one with enough days. */
export function defaultAnchor(period: Period, today: string, schedule: Schedule): string {
  if (period === "month" && defaultPreset(today, schedule) === "lastmonth") return `${shiftMonth(today.slice(0, 7), -1)}-01`;
  return today;
}
