/**
 * Everything a report shows, worked out once. The Analytics & Reports page, the team report
 * window, the PDF and the Excel export all read these figures, so they cannot disagree.
 */
import { dayFigures, expectedMinutes } from "../calc.ts";
import { onLeave, type LeaveDays } from "../leave.ts";
import type { Schedule } from "../schedule.ts";
import { blockerGroups, defaultGrain, forecast, organisationFigures, personFigures, programmeFigures, selected, trend, type Input } from "./analytics.ts";
import { insights } from "./insights.ts";
import { attention, comparable, limitedData, RELIABLE_REPORTING, reportingCount } from "./management.ts";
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

export function reportFigures(scope: ReportScope) {
  const { input, range, shown, earlier, today } = scope;
  const day = range.from === range.to;
  const now = organisationFigures(input, range);
  const before = organisationFigures(input, earlier);
  const people = personFigures(input, range).sort((a, b) => a.person.fullName.localeCompare(b.person.fullName));
  const programmes = programmeFigures(input, range, earlier).filter((p) => p.minutes);
  const reporting = reportingCount(input, range);
  const grain = defaultGrain(range);
  /** For tables and exports: the days that have begun. */
  const hours = trend(input, shown, grain);
  /** For the chart: the whole period, so days still to come are seen as such. */
  const chart = trend(input, range, grain);
  const compare = comparable(now, before);
  const blockers = blockerGroups(selected(input, range));

  // Leave in the period: taken on days already over, and recorded for days still to come.
  const upcomingDates = datesIn({ from: range.from > today ? range.from : today, to: range.to }).filter((d) => d >= today && d <= range.to && expectedMinutes(d, scope.schedule) > 0);
  const leave = people.map((p) => {
    const ahead = upcomingDates.filter((d) => onLeave(input.leave, p.person.id, d));
    return { person: p.person, days: p.leaveDays, minutes: p.leave, upcomingDays: ahead.length, upcomingMinutes: ahead.reduce((sum, d) => sum + dayFigures(0, d, scope.schedule, true).leave, 0) };
  }).filter((row) => row.days || row.upcomingDays);
  const onLeaveOnDay = day && expectedMinutes(range.from, scope.schedule) > 0 ? input.people.filter((p) => onLeave(input.leave, p.id, range.from)).length : 0;

  const month = today.slice(0, 7);
  const projection = forecast(input, month);
  const remaining = monthDates(month).filter((d) => d > today && expectedMinutes(d, scope.schedule) > 0);
  const capacity = input.people.reduce((sum, p) => sum + remaining.reduce((s, d) => s + dayFigures(0, d, scope.schedule, onLeave(input.leave, p.id, d)).expected, 0), 0);

  const compareTeams = !scope.teamId && !scope.staffId && scope.teams.length > 1;
  const teams = compareTeams ? teamFigures({ ...input, people: scope.inTeam }, scope.teams, range) : [];

  return {
    day, now, before, reporting, onLeaveOnDay, people, programmes, grain, hours, chart, blockers, leave, projection, capacity, month, teams,
    comparable: compare,
    limited: limitedData(reporting),
    attention: attention(input, range, reporting, people),
    insights: insights(input, shown, earlier, { compare, reliable: (now.dayCoverage ?? 0) >= RELIABLE_REPORTING }),
  };
}

export type ReportFigures = ReturnType<typeof reportFigures>;

/** The sections a generated report may hold, in the order they appear. */
export const SECTIONS = {
  metrics: "Key Metrics",
  attention: "Requires Attention",
  insights: "Management Insights",
  teams: "Team Comparison",
  staff: "Staff Contributions",
  programmes: "Hours Worked by Programme",
  hours: "Hours Worked Over Time",
  status: "Activity Status",
  coverage: "Reporting Details",
  outstanding: "Outstanding Hours",
  overtime: "Overtime Analysis",
  leave: "Leave Analysis",
  challenges: "Reported Blockers",
  records: "Activity Records",
} as const;
export type Section = keyof typeof SECTIONS;
export const SECTION_KEYS = Object.keys(SECTIONS) as Section[];

/** The two ready-made reports. A summary compares teams, or the staff of one team. */
export const summarySections = (teams: boolean): Section[] => ["metrics", "attention", "insights", teams ? "teams" : "staff", "programmes", "hours"];
export const REPORT_TYPES = { summary: "Management Summary", detailed: "Detailed Report" } as const;
export type ReportType = keyof typeof REPORT_TYPES;
export const typeSections = (type: ReportType, teams: boolean): Section[] =>
  SECTION_KEYS.filter((key) => (type === "detailed" || summarySections(teams).includes(key)) && (teams || key !== "teams"));

export function readSections(value: string, teams: boolean): Section[] {
  const asked = value.split(",").filter((key): key is Section => key in SECTIONS);
  const chosen = asked.length ? asked : summarySections(teams);
  return SECTION_KEYS.filter((key) => chosen.includes(key) && (teams || key !== "teams"));
}

/** A summary leaves out sections with nothing in them; a detailed report keeps its zeros. */
export function hasContent(key: Section, figures: ReportFigures): boolean {
  switch (key) {
    case "attention": return figures.attention.length > 0;
    case "insights": return figures.insights.length > 0;
    case "programmes": return figures.programmes.length > 0;
    case "status": return figures.now.activities > 0;
    case "hours": return figures.now.minutes > 0;
    case "outstanding": return Boolean(figures.now.unreported);
    case "overtime": return Boolean(figures.now.overtime);
    case "leave": return figures.leave.length > 0;
    case "challenges": return figures.blockers.length > 0;
    case "coverage": return figures.reporting !== null;
    default: return true;
  }
}

/** The sections to write: what was asked for, without empty ones unless the report is a detailed one. */
export function writtenSections(sections: Section[], figures: ReportFigures): Section[] {
  const detailed = sections.includes("records") || sections.includes("coverage");
  return sections.filter((key) => (detailed && key !== "attention" && key !== "insights" ? key !== "coverage" || figures.reporting !== null : hasContent(key, figures)));
}

/** What a reader must know before taking the figures at face value. */
export function limitations(figures: ReportFigures, range: Range, today: string): string[] {
  const lines: string[] = [];
  const { reporting } = figures;
  if (!reporting) lines.push("Reporting and outstanding hours are not shown for a single programme: no hours are expected by programme.");
  if (figures.limited && reporting) lines.push(`Limited reporting data: ${reporting.received} of ${reporting.expected} expected reports received. Totals describe reported work only.`);
  if (!figures.day && range.to >= today) lines.push("Reporting counts and outstanding hours cover completed days; today and later days are not included.");
  if (figures.day && range.from >= today) lines.push("The day is still open: reports not yet received are not overdue.");
  return lines;
}
