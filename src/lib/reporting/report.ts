/**
 * Everything a report shows, worked out once. The Analytics & Reports page, the team report
 * window, the PDF and the Excel export all read these figures, so they cannot disagree.
 */
import { dayFigures, expectedMinutes } from "../calc.ts";
import { addDays } from "../dates.ts";
import { onLeave, type LeaveDays } from "../leave.ts";
import type { Schedule } from "../schedule.ts";
import { blockerGroups, forecast, organisationFigures, personFigures, programmeFigures, selected, trend, type Grain, type Input } from "./analytics.ts";
import { insights } from "./insights.ts";
import { datesIn, type Period, type Range } from "./period.ts";
import { teamFigures, type Team, type TeamPerson } from "./teams.ts";
import { monthDates } from "./timesheet.ts";

export interface ReportScope {
  period: Period;
  anchor: string;
  range: Range;
  /** The part of the period that has begun. */
  shown: Range;
  earlier: Range;
  today: string;
  input: Input;
  /** Everyone in the chosen team (or all teams), before any staff filter. */
  inTeam: (Input["people"][number] & TeamPerson)[];
  teams: Team[];
  teamId: string;
  staffId: string;
  schedule: Schedule;
  leave: LeaveDays;
}

const grainFor = (range: Range): Grain => {
  const days = datesIn(range).length;
  return days <= 45 ? "day" : days <= 200 ? "week" : "month";
};

export function reportFigures(scope: ReportScope) {
  const { input, range, shown, earlier, today, period, anchor } = scope;
  const now = organisationFigures(input, range);
  const before = organisationFigures(input, earlier);
  const people = personFigures(input, range).sort((a, b) => b.minutes - a.minutes || a.person.fullName.localeCompare(b.person.fullName));
  const programmes = programmeFigures(input, range, earlier).filter((p) => p.minutes);

  // A single day is read against the week that ends on it.
  const trendRange = period === "day" ? { from: addDays(anchor, -6), to: anchor } : shown;
  const grain = grainFor(trendRange);
  const hours = trend(input, trendRange, grain);

  // Patterns need more than one day: a day is read against the four weeks ending on it.
  const insightRange = period === "day" ? { from: addDays(anchor, -27), to: anchor } : shown;
  const insightEarlier = period === "day" ? { from: addDays(anchor, -55), to: addDays(anchor, -28) } : earlier;
  const found = insights(input, insightRange, insightEarlier);

  const blockers = blockerGroups(selected(input, range));

  // Leave in the period: taken on days already over, and recorded for days still to come.
  const upcomingDates = datesIn({ from: range.from > today ? range.from : today, to: range.to }).filter((d) => d >= today && d <= range.to && expectedMinutes(d, scope.schedule) > 0);
  const leave = people.map((p) => {
    const ahead = upcomingDates.filter((d) => onLeave(input.leave, p.person.id, d));
    return { person: p.person, days: p.leaveDays, minutes: p.leave, upcomingDays: ahead.length, upcomingMinutes: ahead.reduce((sum, d) => sum + dayFigures(0, d, scope.schedule, true).leave, 0) };
  }).filter((row) => row.days || row.upcomingDays);

  const month = today.slice(0, 7);
  const projection = forecast(input, month);
  const remaining = monthDates(month).filter((d) => d > today && expectedMinutes(d, scope.schedule) > 0);
  const capacity = input.people.reduce((sum, p) => sum + remaining.reduce((s, d) => s + dayFigures(0, d, scope.schedule, onLeave(input.leave, p.id, d)).expected, 0), 0);

  const compareTeams = !scope.teamId && !scope.staffId && scope.teams.length > 1;
  const teams = compareTeams ? teamFigures({ ...input, people: scope.inTeam }, scope.teams, range) : [];

  return { now, before, people, programmes, hours, grain, trendRange, insights: found, insightRange, blockers, leave, projection, capacity, month, teams };
}

export type ReportFigures = ReturnType<typeof reportFigures>;

/** The sections a generated report may hold, in the order they appear. */
export const SECTIONS = {
  summary: "Executive Summary",
  metrics: "Key Metrics",
  coverage: "Reporting Coverage",
  hours: "Work Hours Breakdown",
  teams: "Team Comparison",
  staff: "Staff Contributions",
  programmes: "Programme Allocation",
  status: "Work Entry Status",
  leave: "Leave Summary",
  challenges: "Work Challenges",
  insights: "Management Insights",
  records: "Detailed Work Records",
} as const;
export type Section = keyof typeof SECTIONS;
export const SECTION_KEYS = Object.keys(SECTIONS) as Section[];
/** Chosen unless the person says otherwise: everything but the full list of records. */
export const DEFAULT_SECTIONS: Section[] = SECTION_KEYS.filter((key) => key !== "records");

export function readSections(value: string, teams: boolean): Section[] {
  const asked = value.split(",").filter((key): key is Section => key in SECTIONS);
  const chosen = asked.length ? asked : DEFAULT_SECTIONS;
  return SECTION_KEYS.filter((key) => chosen.includes(key) && (teams || key !== "teams"));
}

const h = (minutes: number | null) => (minutes === null ? "N/A" : `${(Math.round((minutes / 60) * 100) / 100).toLocaleString("en-GB")}h`);
const pc = (value: number | null) => (value === null ? "N/A" : `${Math.round(value * 100)}%`);

/** The executive summary: the period's main facts as label and value pairs, most important first. */
export function summaryLines(figures: ReportFigures): { label: string; value: string }[] {
  const { now, programmes, blockers, insights: found } = figures;
  const top = programmes[0];
  const lines = [
    { label: "Reporting Coverage", value: now.dayCoverage === null ? "N/A" : `${pc(now.dayCoverage)} (${(now.scheduledDays ?? 0) - (now.missingReports ?? 0)} of ${now.scheduledDays} working days)` },
    { label: "Total Hours Worked", value: `${h(now.minutes)} by ${now.staffWithRecords} of ${now.staff} staff` },
    { label: "Outstanding Hours", value: `${h(now.unreported)}${now.missingReports ? `, ${now.missingReports} working days with no work report` : ""}` },
    { label: "Overtime Hours", value: now.overtime === null ? "N/A" : `${h(now.overtime)}${now.overtimeShare === null ? "" : ` (${pc(now.overtimeShare)} of hours worked)`}` },
    { label: "Leave Hours", value: now.leave === null ? "N/A" : `${h(now.leave)} (${now.leaveDays} leave days)` },
    { label: "Work Entries", value: `${now.activities}: ${now.completed} completed, ${now.inProgress} ongoing, ${now.blocked} blocked` },
  ];
  if (top) lines.push({ label: "Top Programme", value: `${top.programme.shortName}, ${pc(top.share)} of hours worked` });
  if (blockers[0]) lines.push({ label: "Most Frequent Blocker", value: `“${blockers[0].text}” (${blockers[0].count} work entries)` });
  for (const item of found.slice(0, 3)) lines.push({ label: item.title, value: item.evidence });
  return lines;
}
