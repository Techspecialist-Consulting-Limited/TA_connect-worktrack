/**
 * The figures behind the overview's cards: the chosen day, and the seven days ending on it.
 * Reporting, missing reports and the hours come from the same per-person, per-date calculation
 * as everything else, so the cards cannot disagree with the timesheets.
 */
import { addDays } from "../dates.ts";
import { expectedMinutes } from "../calc.ts";
import { onLeave, type LeaveDays } from "../leave.ts";
import type { Schedule } from "../schedule.ts";
import type { Activity } from "../work-log.ts";
import { programmeFigures, organisationFigures, type Input } from "./analytics.ts";

export interface WeekSeries {
  dates: string[];
  /** People with a record, on each date. */
  reporting: number[];
  /** Scheduled, finished days with no record, on each date. */
  missing: number[];
  blocked: number[];
  minutes: number[];
}

export function lastSevenDays(records: Activity[], peopleIds: Set<string>, date: string, schedule: Schedule, today: string, leave?: LeaveDays): WeekSeries {
  const dates = Array.from({ length: 7 }, (_, i) => addDays(date, i - 6));
  const mine = records.filter((r) => peopleIds.has(r.userId) && r.workDate >= dates[0] && r.workDate <= date);
  return {
    dates,
    reporting: dates.map((d) => new Set(mine.filter((r) => r.workDate === d).map((r) => r.userId)).size),
    missing: dates.map((d) => {
      if (!(expectedMinutes(d, schedule) > 0 && d < today)) return 0;
      const reported = new Set(mine.filter((r) => r.workDate === d).map((r) => r.userId));
      return [...peopleIds].filter((id) => !reported.has(id) && !onLeave(leave, id, d)).length;
    }),
    blocked: dates.map((d) => mine.filter((r) => r.workDate === d && r.status === "blocked").length),
    minutes: dates.map((d) => mine.filter((r) => r.workDate === d).reduce((sum, r) => sum + r.durationMinutes, 0)),
  };
}

/** The headline figures for a range, from the shared organisation figures. */
export function rangeFigures(input: Input, range: { from: string; to: string }) {
  const figures = organisationFigures(input, range);
  const top = programmeFigures(input, range, range)[0];
  return { ...figures, top: top && top.minutes ? { id: top.programme.id, name: top.programme.shortName, minutes: top.minutes, share: top.share } : null };
}
