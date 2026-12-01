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
