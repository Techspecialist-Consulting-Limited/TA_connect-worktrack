/**
 * Leave: whole scheduled working days from a start date to an end date, inclusive. Leave is not
 * work. It holds no hours of its own: each day covers what the schedule expects of it, so a
 * weekend inside a period covers nothing. Shared by the browser, the server and the reports.
 */
import { addDays, isDateKey, weekdayOf } from "./dates.ts";
import { DEFAULT_SCHEDULE, type Schedule } from "./schedule.ts";

export interface LeavePeriod {
  id: string;
  userId: string;
  startDate: string;
  endDate: string;
  version: number;
}

/** The dates on leave for each person. Only scheduled working days count for anything. */
export type LeaveDays = Map<string, Set<string>>;

/** A period longer than this is refused, as a guard against a mistyped year. */
export const MAX_LEAVE_DAYS = 366;

export function datesBetween(start: string, end: string): string[] {
  const dates: string[] = [];
  for (let date = start; date <= end && dates.length <= MAX_LEAVE_DAYS; date = addDays(date, 1)) dates.push(date);
  return dates;
}

/** The working days a period covers and the scheduled minutes they hold. */
export function leaveSpan(start: string, end: string, schedule: Schedule = DEFAULT_SCHEDULE) {
  const working = datesBetween(start, end).filter((date) => schedule[weekdayOf(date)] > 0);
  return { workingDays: working.length, minutes: working.reduce((sum, date) => sum + schedule[weekdayOf(date)], 0), dates: working };
}

export function leaveDays(periods: Iterable<Pick<LeavePeriod, "userId" | "startDate" | "endDate">>): LeaveDays {
  const map: LeaveDays = new Map();
  for (const period of periods) {
    let dates = map.get(period.userId);
    if (!dates) map.set(period.userId, (dates = new Set()));
    for (const date of datesBetween(period.startDate, period.endDate)) dates.add(date);
  }
  return map;
}

export const onLeave = (leave: LeaveDays | undefined, userId: string, date: string) => Boolean(leave?.get(userId)?.has(date));

export const periodOn = <T extends Pick<LeavePeriod, "startDate" | "endDate">>(periods: T[], date: string): T | undefined =>
  periods.find((p) => p.startDate <= date && p.endDate >= date);

export type LeaveErrors = Partial<Record<"startDate" | "endDate", string>>;

export function validateLeave(start: string, end: string, schedule: Schedule = DEFAULT_SCHEDULE): LeaveErrors {
  const errors: LeaveErrors = {};
  if (!isDateKey(start)) errors.startDate = "Select a start date.";
  if (!isDateKey(end)) errors.endDate = "Select an end date.";
  if (errors.startDate || errors.endDate) return errors;
  if (end < start) errors.endDate = "End Date cannot be before Start Date.";
  else if (datesBetween(start, end).length > MAX_LEAVE_DAYS) errors.endDate = "Leave cannot be longer than one year.";
  else if (!leaveSpan(start, end, schedule).workingDays) errors.endDate = "The selected dates contain no scheduled working days.";
  return errors;
}

/** "Scheduled Leave" ahead of today, "On Leave" today, "Leave Recorded" once over. */
export function leaveTense(period: Pick<LeavePeriod, "startDate" | "endDate">, today: string): "scheduled" | "current" | "past" {
  return period.startDate > today ? "scheduled" : period.endDate < today ? "past" : "current";
}
