/** One day across the organisation: who has reported, and what. */
import { expectedMinutes } from "../calc.ts";
import { onLeave, type LeaveDays } from "../leave.ts";
import type { Schedule } from "../schedule.ts";
import type { Activity } from "../work-log.ts";

export type ReportingStatus = "missing" | "partial" | "reported" | "leave";

/**
 * How far one person's day is reported, in words that carry the figure:
 * - full: every scheduled hour is accounted for;
 * - remaining: today, some hours still to be reported (the day is not over);
 * - outstanding: an earlier working day with hours never reported;
 * - awaiting: today, nothing reported yet;
 * - not_reported: an earlier working day with nothing reported;
 * - leave: recorded leave, which never counts as missing or outstanding;
 * - off: not a scheduled working day.
 */
export type DayState = "full" | "remaining" | "outstanding" | "awaiting" | "not_reported" | "leave" | "off";

export interface DayReporting {
  state: DayState;
  /** All hours reported that day, whatever programme is in view. */
  actual: number;
  /** Scheduled minutes for the person that day: none on leave or a day off. */
  expected: number;
  /** Scheduled minutes not yet reported. Overtime on another day never reduces it. */
  short: number;
}

/** One person's day, judged on that day alone. A day still to come reads like today. */
export function dayReporting(actual: number, scheduled: number, isLeave: boolean, date: string, today: string): DayReporting {
  if (isLeave) return { state: "leave", actual, expected: 0, short: 0 };
  if (!scheduled) return { state: "off", actual, expected: 0, short: 0 };
  const short = Math.max(scheduled - actual, 0);
  const past = date < today;
  const state: DayState = !short ? "full" : actual ? (past ? "outstanding" : "remaining") : past ? "not_reported" : "awaiting";
  return { state, actual, expected: scheduled, short };
}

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
  /** The day's reporting against the schedule (all programmes). */
  reporting: DayReporting;
}

/** Someone on leave with nothing reported is on leave, never awaiting a report. */
export function overviewRows(people: OverviewPerson[], records: Activity[], date: string, schedule: Schedule, programmeId = "", leave?: LeaveDays, today = date): OverviewRow[] {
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
      reporting: dayReporting(total, expected, onLeave(leave, person.id, date), date, today),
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
