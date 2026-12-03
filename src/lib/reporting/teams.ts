/**
 * Teams are departments: each person reports in one. A team's figures are the organisation
 * figures over its members only, so teams add up to the organisation without counting anyone
 * twice, and every comparison comes from the same per-person, per-date calculation.
 */
import { onLeave } from "../leave.ts";
import { organisationFigures, ratio, type Input } from "./analytics.ts";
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

/** Each team's figures over a period, and on its last day who reported and who was on leave. */
export function teamFigures(input: Input & { people: (Input["people"][number] & TeamPerson)[] }, teams: Team[], range: Range) {
  return teams.map((team) => {
    const people = input.people.filter((p) => p.departmentId === team.id);
    const figures = organisationFigures({ ...input, people }, range);
    const day = range.to;
    const reportedOnDay = new Set(input.records.filter((r) => r.workDate === day && people.some((p) => p.id === r.userId)).map((r) => r.userId));
    return {
      team,
      members: people.length,
      memberIds: people.map((p) => p.id),
      figures,
      reportingOnDay: reportedOnDay.size,
      onLeaveOnDay: people.filter((p) => !reportedOnDay.has(p.id) && onLeave(input.leave, p.id, day)).length,
      averageMinutes: ratio(figures.minutes, people.length),
    };
  });
}

/** What teams can be compared by. Each reads one value from a team's figures. */
export const COMPARISONS = {
  hours: { label: "Total Hours Worked", unit: "hours", value: (t: TeamFigures) => t.figures.minutes },
  average: { label: "Average Hours per Team Member", unit: "hours", value: (t: TeamFigures) => t.averageMinutes },
  coverage: { label: "Reporting Coverage", unit: "percent", value: (t: TeamFigures) => t.figures.dayCoverage },
  outstanding: { label: "Outstanding Hours", unit: "hours", value: (t: TeamFigures) => t.figures.unreported },
  overtime: { label: "Overtime Hours", unit: "hours", value: (t: TeamFigures) => t.figures.overtime },
  leave: { label: "Leave Hours", unit: "hours", value: (t: TeamFigures) => t.figures.leave },
  activities: { label: "Work Entries", unit: "count", value: (t: TeamFigures) => t.figures.activities },
  completed: { label: "Completed Work Entries", unit: "count", value: (t: TeamFigures) => t.figures.completed },
  blocked: { label: "Blocked Work Entries", unit: "count", value: (t: TeamFigures) => t.figures.blocked },
} as const;
export type Comparison = keyof typeof COMPARISONS;
export const isComparison = (value: string): value is Comparison => value in COMPARISONS;
