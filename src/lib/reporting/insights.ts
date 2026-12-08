/**
 * Management Insights: changes large enough to matter, shown only when reporting supports them.
 * Hours and share of hours are different measures and are never swapped. No causes, no advice.
 */
import { dayFigures, minutesByPersonDate } from "../calc.ts";
import { addDays } from "../dates.ts";
import { hours } from "../format.ts";
import { programmeFigures, selected, type Input } from "./analytics.ts";
import { datesIn, type Range } from "./period.ts";

export interface Insight {
  id: string;
  title: string;
  text: string;
  /** The window that lists the records. */
  detail: string;
}

/** A programme's hours must move by at least this much, and this share of what they were. */
const MIN_MINUTES = 8 * 60;
const MIN_CHANGE = 0.25;

export function insights(input: Input, range: Range, earlier: Range, { compare, reliable }: { /** The two periods can be set side by side. */ compare: boolean; /** Enough of this period is reported. */ reliable: boolean }): Insight[] {
  if (input.programmeId) return [];
  const found: Insight[] = [];

  if (compare) {
    const moved = programmeFigures(input, range, earlier)
      .filter((p) => p.minutesBefore && Math.abs(p.minutes - p.minutesBefore) >= MIN_MINUTES && Math.abs(p.change!) >= MIN_CHANGE)
      .sort((a, b) => Math.abs(b.minutes - b.minutesBefore) - Math.abs(a.minutes - a.minutesBefore))
      .slice(0, 2);
    for (const p of moved) {
      found.push({
        id: `programme-${p.programme.id}`,
        title: `${p.programme.shortName}: hours ${p.change! > 0 ? "up" : "down"} ${Math.round(Math.abs(p.change!) * 100)}%`,
        text: `${hours(p.minutesBefore)} to ${hours(p.minutes)}. Share of hours ${Math.round(p.shareBefore! * 100)}% to ${Math.round((p.share ?? 0) * 100)}%.`,
        detail: `programme-${p.programme.id}`,
      });
    }
  }

  // Overtime in the last seven days of the period, team by team, against the weeks before.
  const dates = datesIn(range);
  if (reliable && dates.length >= 14) {
    const lastFrom = addDays(range.to, -6);
    const days = minutesByPersonDate(selected(input, range));
    const overtime = (ids: string[], list: string[]) =>
      ids.reduce((total, id) => total + list.reduce((t, d) => t + dayFigures(days.get(id)?.get(d) ?? 0, d, input.schedule).overtime, 0), 0);
    const before = dates.filter((d) => d < lastFrom);
    const rise = [...new Set(input.people.flatMap((p) => (p.department ? [p.department] : [])))]
      .map((name) => {
        const ids = input.people.filter((p) => p.department === name).map((p) => p.id);
        return { name, last: overtime(ids, dates.filter((d) => d >= lastFrom)), weekly: (overtime(ids, before) / before.length) * 7 };
      })
      .filter((d) => d.last >= 600 && d.last >= d.weekly * 2)
      .sort((a, b) => b.last - b.weekly - (a.last - a.weekly))[0];
    if (rise) {
      found.push({
        id: "overtime",
        title: `Overtime rose in ${rise.name}`,
        text: `${hours(rise.last)} in the last 7 days of the period, against ${hours(Math.round(rise.weekly / 15) * 15)} a week before that.`,
        detail: "overtime",
      });
    }
  }
  return found;
}
