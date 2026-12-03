/**
 * Observations worked out by fixed rules, each stating its figures and where to check them.
 * They suggest what to look into; they do not judge anyone or claim a cause.
 */
import { minutesByPersonDate, dayFigures } from "../calc.ts";
import { addDays } from "../dates.ts";
import { hours, mediumDate, percent, plural, shortDate } from "../format.ts";
import { blockerGroups, organisationFigures, programmeFigures, recurringGaps, selected, type Input } from "./analytics.ts";
import { datesIn, type Range } from "./period.ts";

export type Category = "Reporting" | "Blocker" | "Programme effort" | "Overtime";

export interface Insight {
  id: string;
  category: Category;
  title: string;
  /** The dates the figures cover. */
  period: string;
  /** Lines behind the evidence sentence, shown on request. */
  details: string[];
  /** The person each line is about, where it is about one, so the line can open them. */
  staffIds?: (string | undefined)[];
  evidence: string;
  followUp: string;
  link: { label: string; params: Record<string, string> };
}

const dateSpan = (from: string, to: string) => (from === to ? `on ${mediumDate(from)}` : `from ${mediumDate(from)} to ${mediumDate(to)}`);

export function insights(input: Input, range: Range, earlier: Range): Insight[] {
  const found: Insight[] = [];
  const names = new Map(input.programmes.map((p) => [p.id, p.shortName]));
  const programmes = programmeFigures(input, range, earlier);
  const total = organisationFigures(input, range).minutes;
  const people = new Map(input.people.map((p) => [p.id, p.fullName]));
  const period = `${mediumDate(range.from)} to ${mediumDate(range.to)}`;
  const shares = programmes.filter((p) => p.minutes).slice(0, 5);

  if (!input.programmeId) {
    const top = programmes.find((p) => p.programme.kind === "programme");
    if (top?.share && top.share >= 0.3) {
      found.push({
        id: "concentration",
        category: "Programme effort",
        period,
        details: shares.map((p) => `${p.programme.shortName}: ${hours(p.minutes)}, ${percent(p.minutes, total)}`),
        title: `Programme Concentration: ${top.programme.shortName}`,
        evidence: `${percent(top.minutes, total)} of hours worked (${hours(top.minutes)} of ${hours(total)}), by ${plural(top.contributors, "person", "people")}.`,
        followUp: "Check that this matches current priorities and that other programmes have the cover they need.",
        link: { label: "See contributors", params: { view: "programmes", programme: top.programme.id } },
      });
    }
    const moved = programmes
      .filter((p) => p.shareBefore !== null && p.share !== null && Math.abs(p.share - p.shareBefore) >= 0.08)
      .sort((a, b) => Math.abs(b.share! - b.shareBefore!) - Math.abs(a.share! - a.shareBefore!))[0];
    if (moved) {
      const up = moved.share! > moved.shareBefore!;
      found.push({
        id: "shift",
        category: "Programme effort",
        period: `${period}, compared with ${mediumDate(earlier.from)} to ${mediumDate(earlier.to)}`,
        details: programmes.filter((p) => p.share !== null && p.shareBefore !== null).slice(0, 5).map((p) => `${p.programme.shortName}: ${(p.shareBefore! * 100).toFixed(0)}% then, ${(p.share! * 100).toFixed(0)}% now`),
        title: `Programme Allocation ${up ? "Increase" : "Decrease"}: ${moved.programme.shortName}`,
        evidence: `${percent(moved.minutes, total)} of hours worked, ${up ? "up" : "down"} from ${(moved.shareBefore! * 100).toFixed(0)}% in the period ${dateSpan(earlier.from, earlier.to)} (${hours(moved.minutesBefore)} then, ${hours(moved.minutes)} now).`,
        followUp: "Confirm the change was planned, and look at what received less time.",
        link: { label: "Compare programmes", params: { view: "programmes" } },
      });
    }
  }

  // Overtime in the last seven days of the period, department by department, against earlier weeks.
  const dates = datesIn(range);
  if (!input.programmeId && dates.length >= 14) {
    const lastFrom = addDays(range.to, -6);
    const days = minutesByPersonDate(selected(input, range));
    const overtime = (ids: string[], list: string[]) =>
      ids.reduce((total, id) => total + list.reduce((t, d) => t + dayFigures(days.get(id)?.get(d) ?? 0, d, input.schedule).overtime, 0), 0);
    const before = dates.filter((d) => d < lastFrom);
    const departments = [...new Set(input.people.flatMap((p) => (p.department ? [p.department] : [])))];
    const rises = departments
      .map((name) => {
        const ids = input.people.filter((p) => p.department === name).map((p) => p.id);
        return { name, last: overtime(ids, dates.filter((d) => d >= lastFrom)), weekly: (overtime(ids, before) / before.length) * 7 };
      })
      .filter((d) => d.last >= 600 && d.last >= d.weekly * 2)
      .sort((a, b) => b.last - b.weekly - (a.last - a.weekly))[0];
    if (rises) {
      found.push({
        id: "overtime",
        category: "Overtime",
        period: `${mediumDate(lastFrom)} to ${mediumDate(range.to)}`,
        details: [],
        title: `Overtime Increase: ${rises.name}`,
        evidence: `${hours(rises.last)} in the seven days ${dateSpan(lastFrom, range.to)}, against an average of ${(rises.weekly / 60).toFixed(1)}h for each earlier week of the period.`,
        followUp: "Ask whether a deadline explains it and whether the load can be shared.",
        link: { label: "Open time figures", params: { view: "time" } },
      });
    }
  }

  for (const [index, group] of blockerGroups(selected(input, range)).filter((g) => g.count >= 3 && g.people >= 3).slice(0, 2).entries()) {
    const programmesHit = [...new Set(group.records.map((r) => names.get(r.programmeId)))].join(", ");
    found.push({
      id: `blocker-${index}`,
      category: "Blocker",
      period: `${mediumDate(group.from)} to ${mediumDate(group.to)}`,
      details: [...group.records].sort((a, b) => a.workDate.localeCompare(b.workDate)).map((r) => `${shortDate(r.workDate)}, ${people.get(r.userId)}: ${r.title}`),
      staffIds: [...group.records].sort((a, b) => a.workDate.localeCompare(b.workDate)).map((r) => r.userId),
      title: `Recurring Blocker: ${plural(group.count, "work entry", "work entries")}`,
      evidence: `“${group.text}” appears in ${plural(group.count, "work entry", "work entries")} from ${plural(group.people, "person", "people")} ${dateSpan(group.from, group.to)} (${programmesHit}).`,
      followUp: "Find out who can remove it and whether it is still open.",
      link: { label: "Read these records", params: { view: "records", status: "blocked", q: group.text } },
    });
  }

  if (!input.programmeId) {
    const gaps = recurringGaps(input, range);
    const completedDates = dates.filter((d) => d < input.today);
    if (gaps.length && completedDates.length >= 5) {
      found.push({
        id: "gaps",
        category: "Reporting",
        period: `${mediumDate(range.from)} to ${mediumDate(completedDates.at(-1)!)}`,
        details: gaps.map((g) => `${g.person.fullName}: ${g.missingDates.length} of ${g.scheduledDays} working days`),
        staffIds: gaps.map((g) => g.person.id),
        title: "Recurring Reporting Gaps",
        evidence: `${gaps.length} of ${plural(input.people.length, "person", "people")} have three or more scheduled days with no work report ${dateSpan(range.from, completedDates.at(-1)!)}.`,
        followUp: "Check for leave, field travel or difficulty reporting before drawing any conclusion.",
        link: { label: "See who and when", params: { view: "staff", sort: "missing" } },
      });
    }
  }
  // Reporting and what holds work up come first; overtime is the least of the priorities.
  const rank = (id: string) => ["gaps", "blocker", "concentration", "shift", "overtime"].findIndex((kind) => id.startsWith(kind));
  return found.sort((a, b) => rank(a.id) - rank(b.id));
}
