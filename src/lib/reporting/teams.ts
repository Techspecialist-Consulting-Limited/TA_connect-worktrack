/**
 * Teams are departments: each person reports in one. A team's figures are the organisation
 * figures over its members only, so teams add up to the organisation without counting anyone
 * twice, and every comparison comes from the same per-person, per-date calculation.
 */
import { onLeave } from "../leave.ts";
import { organisationFigures, ratio, type Input } from "./analytics.ts";
import { reportingCount } from "./management.ts";
import type { Range } from "./period.ts";

export interface Team {
  id: string;
  name: string;
  supervisor: { id: string; fullName: string } | null;
}

export interface TeamPerson {
  id: string;
  departmentId?: string | null;
}

export type TeamFigures = ReturnType<typeof teamFigures>[number];

/** Each team's figures over a period, and on its last day who was on leave. */
export function teamFigures(input: Input & { people: (Input["people"][number] & TeamPerson)[] }, teams: Team[], range: Range) {
  return teams.map((team) => {
    const people = input.people.filter((p) => p.departmentId === team.id);
    const figures = organisationFigures({ ...input, people }, range);
    return {
      team,
      members: people.length,
      figures,
      reporting: reportingCount({ ...input, people }, range),
      onLeaveOnDay: people.filter((p) => onLeave(input.leave, p.id, range.to)).length,
      averageMinutes: ratio(figures.minutes, people.length),
    };
  });
}

export const reportingRate = (t: Pick<TeamFigures, "reporting">) => (t.reporting ? ratio(t.reporting.received, t.reporting.expected) : null);

/** What teams can be compared by. Each reads one value from a team's figures. */
export const COMPARISONS = {
  rate: { label: "Reporting Rate", unit: "percent", value: reportingRate },
  hours: { label: "Hours Worked", unit: "hours", value: (t: TeamFigures) => t.figures.minutes },
  average: { label: "Average Hours per Staff Member", unit: "hours", value: (t: TeamFigures) => t.averageMinutes },
  outstanding: { label: "Outstanding Hours", unit: "hours", value: (t: TeamFigures) => t.figures.unreported },
  overtime: { label: "Overtime", unit: "hours", value: (t: TeamFigures) => t.figures.overtime },
  leave: { label: "Leave Taken", unit: "days", value: (t: TeamFigures) => t.figures.leaveDays },
  ongoing: { label: "Ongoing Work", unit: "count", value: (t: TeamFigures) => t.figures.inProgress },
  blocked: { label: "Blocked Work", unit: "count", value: (t: TeamFigures) => t.figures.blocked },
} as const;
export type Comparison = keyof typeof COMPARISONS;

/** The measures with something to show: a programme view has no reporting, and an all-zero one is left out. */
export const comparisonsFor = (teams: TeamFigures[]): Comparison[] =>
  (Object.keys(COMPARISONS) as Comparison[]).filter((key) => teams.some((t) => (COMPARISONS[key].value(t) ?? 0) > 0) || (key === "rate" && teams.some((t) => t.reporting?.expected)));
