/** One day across the organisation: who has reported, and what. */
import { expectedMinutes } from "../calc.ts";
import { onLeave, type LeaveDays } from "../leave.ts";
import type { Schedule } from "../schedule.ts";
import type { Activity } from "../work-log.ts";

export type ReportingStatus = "missing" | "partial" | "reported" | "leave";

export interface OverviewPerson {
  id: string;
  fullName: string;
  jobTitle: string;
  department: string | null;
  departmentId: string | null;
  avatarUrl: string | null;
}

export interface OverviewRow {
  person: OverviewPerson;
  /** Judged on everything recorded that day, whatever programme is being viewed. */
  status: ReportingStatus;
  overtime: number;
  /** The activities in view: all of them, or those of the chosen programme. */
  activities: Activity[];
  minutes: number;
}

/** Someone on leave with nothing reported is on leave, never awaiting a report. */
export function overviewRows(people: OverviewPerson[], records: Activity[], date: string, schedule: Schedule, programmeId = "", leave?: LeaveDays): OverviewRow[] {
  const byPerson = new Map<string, Activity[]>();
  for (const record of records) if (record.workDate === date) byPerson.set(record.userId, [...(byPerson.get(record.userId) ?? []), record]);
  const expected = expectedMinutes(date, schedule);
  return people.map((person) => {
    const all = byPerson.get(person.id) ?? [];
    const total = all.reduce((sum, a) => sum + a.durationMinutes, 0);
    const activities = programmeId ? all.filter((a) => a.programmeId === programmeId) : all;
    return {
      person,
      status: !all.length ? (onLeave(leave, person.id, date) ? "leave" : "missing") : total < expected ? "partial" : "reported",
      overtime: Math.max(total - expected, 0),
      activities,
      minutes: activities.reduce((sum, a) => sum + a.durationMinutes, 0),
    };
  });
}

export function overviewSummary(rows: OverviewRow[]) {
  const reporting = rows.filter((row) => row.activities.length);
  return {
    staff: rows.length,
    reporting: reporting.length,
    missing: rows.filter((row) => row.status === "missing").length,
    leave: rows.filter((row) => row.status === "leave").length,
    minutes: reporting.reduce((sum, row) => sum + row.minutes, 0),
    activities: reporting.reduce((sum, row) => sum + row.activities.length, 0),
    blocked: reporting.reduce((sum, row) => sum + row.activities.filter((a) => a.status === "blocked").length, 0),
  };
}
