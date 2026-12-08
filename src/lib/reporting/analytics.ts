/**
 * Analytics over work records. All time is worked out per person per date by the shared
 * calculation and then added up. With a programme chosen, only recorded time is shown for it:
 * the standard day belongs to a person, not to a programme.
 */
import { dayFigures, expectedMinutes, minutesByPersonDate } from "../calc.ts";
import { addDays, weekdayOf } from "../dates.ts";
import { onLeave, type LeaveDays } from "../leave.ts";
import type { Schedule } from "../schedule.ts";
import { LOCATION_LABELS, LOCATIONS, type Activity, type Programme } from "../work-log.ts";
import { datesIn, mondayOf, type Range } from "./period.ts";
import { monthDates } from "./timesheet.ts";

export interface AnalyticsPerson {
  id: string;
  fullName: string;
  department: string | null;
  /** The person's team, for team figures. */
  departmentId?: string | null;
}

export interface Input {
  /** Everyone in view (department and staff filters applied), whether or not they reported. */
  people: AnalyticsPerson[];
  /** Their records of every programme, covering at least the dates being asked about. */
  records: Activity[];
  programmes: Programme[];
  schedule: Schedule;
  today: string;
  programmeId?: string;
  /** Recorded leave of the people in view. A day of leave expects no report. */
  leave?: LeaveDays;
}

const inRange = (record: { workDate: string }, range: Range) => record.workDate >= range.from && record.workDate <= range.to;
const sum = <T>(items: T[], value: (item: T) => number) => items.reduce((total, item) => total + value(item), 0);
export const ratio = (part: number, whole: number): number | null => (whole > 0 ? part / whole : null);
/** (current - earlier) / earlier, or null when there is nothing to compare with. */
export const change = (current: number, earlier: number): number | null => (earlier > 0 ? (current - earlier) / earlier : null);

export function selected(input: Input, range: Range): Activity[] {
  const ids = new Set(input.people.map((p) => p.id));
  return input.records.filter((r) => ids.has(r.userId) && inRange(r, range) && (!input.programmeId || r.programmeId === input.programmeId));
}

export interface PersonFigures {
  person: AnalyticsPerson;
  minutes: number;
  regular: number;
  overtime: number;
  /** Over completed days only: today is not finished. */
  expected: number;
  coveredMinutes: number;
  unreported: number;
  /** Scheduled minutes on leave, completed days only. */
  leave: number;
  leaveDays: number;
  scheduledDays: number;
  reportedScheduledDays: number;
  missingDates: string[];
  /** Completed working days with hours never reported, and how many. */
  shortDays: { date: string; minutes: number }[];
  /** Days with hours beyond the scheduled day, today included. */
  overtimeDays: { date: string; minutes: number }[];
  daysWithRecords: number;
  activities: number;
  completed: number;
  inProgress: number;
  blocked: number;
  outcomes: number;
  programmes: string[];
}

export function personFigures(input: Input, range: Range): PersonFigures[] {
  const dates = datesIn(range);
  const view = selected(input, range);
  const everything = minutesByPersonDate(input.records.filter((r) => inRange(r, range)));
  return input.people.map((person) => {
    const mine = view.filter((r) => r.userId === person.id);
    const days = everything.get(person.id) ?? new Map<string, number>();
    const result: PersonFigures = {
      person,
      minutes: sum(mine, (r) => r.durationMinutes),
      regular: 0, overtime: 0, expected: 0, coveredMinutes: 0, unreported: 0, leave: 0, leaveDays: 0, scheduledDays: 0, reportedScheduledDays: 0, missingDates: [], shortDays: [], overtimeDays: [],
      daysWithRecords: new Set(mine.map((r) => r.workDate)).size,
      activities: mine.length,
      completed: mine.filter((r) => r.status === "completed").length,
      inProgress: mine.filter((r) => r.status === "in_progress").length,
      blocked: mine.filter((r) => r.status === "blocked").length,
      outcomes: mine.filter((r) => r.outcome).length,
      programmes: [...new Set(mine.map((r) => r.programme))].sort(),
    };
    for (const date of dates) {
      const day = dayFigures(days.get(date) ?? 0, date, input.schedule, onLeave(input.leave, person.id, date));
      result.regular += day.regular;
      result.overtime += day.overtime;
      if (day.overtime) result.overtimeDays.push({ date, minutes: day.overtime });
      // Leave still to come is not counted as taken.
      if (date < input.today && day.leave) {
        result.leave += day.leave;
        result.leaveDays += 1;
      }
      if (date < input.today && day.expected) {
        result.expected += day.expected;
        result.coveredMinutes += day.regular;
        result.unreported += day.unreported;
        if (day.unreported) result.shortDays.push({ date, minutes: day.unreported });
        result.scheduledDays += 1;
        if (day.actual) result.reportedScheduledDays += 1;
        else result.missingDates.push(date);
      }
    }
    return result;
  });
}

export function organisationFigures(input: Input, range: Range) {
  const view = selected(input, range);
  const people = personFigures(input, range);
  const minutes = sum(view, (r) => r.durationMinutes);
  const personDays = new Set(view.map((r) => `${r.userId} ${r.workDate}`)).size;
  const timed = !input.programmeId;
  const scheduledDays = sum(people, (p) => p.scheduledDays);
  const expected = sum(people, (p) => p.expected);
  const overtime = sum(people, (p) => p.overtime);
  return {
    minutes,
    activities: view.length,
    completed: view.filter((r) => r.status === "completed").length,
    inProgress: view.filter((r) => r.status === "in_progress").length,
    blocked: view.filter((r) => r.status === "blocked").length,
    staffWithRecords: new Set(view.map((r) => r.userId)).size,
    staff: input.people.length,
    personDays,
    averageDay: ratio(minutes, personDays),
    // Null under a programme filter: a programme has no standard day of its own.
    regular: timed ? sum(people, (p) => p.regular) : null,
    overtime: timed ? overtime : null,
    overtimeShare: timed ? ratio(overtime, minutes) : null,
    expected: timed ? expected : null,
    unreported: timed ? sum(people, (p) => p.unreported) : null,
    leave: timed ? sum(people, (p) => p.leave) : null,
    leaveDays: timed ? sum(people, (p) => p.leaveDays) : null,
    scheduledDays: timed ? scheduledDays : null,
    missingReports: timed ? sum(people, (p) => p.missingDates.length) : null,
    dayCoverage: timed ? ratio(sum(people, (p) => p.reportedScheduledDays), scheduledDays) : null,
    hourCoverage: timed ? ratio(sum(people, (p) => p.coveredMinutes), expected) : null,
  };
}

export type Grain = "day" | "week" | "month";

export const defaultGrain = (range: Range): Grain => {
  const days = datesIn(range).length;
  return days <= 45 ? "day" : days <= 200 ? "week" : "month";
};

export interface Bucket {
  key: string;
  from: string;
  to: string;
  minutes: number;
  regular: number;
  overtime: number;
  /** Scheduled hours of the people in view, less leave: the capacity the hours are set against. */
  expected: number;
  activities: number;
  /** Over completed days only: scheduled hours never reported, and person-days with no report. */
  outstanding: number;
  missing: number;
}

export function trend(input: Input, range: Range, grain: Grain): Bucket[] {
  const view = selected(input, range);
  const everything = minutesByPersonDate(input.records.filter((r) => inRange(r, range)));
  const ids = input.people.map((p) => p.id);
  const buckets = new Map<string, Bucket>();
  for (const date of datesIn(range)) {
    const key = grain === "day" ? date : grain === "week" ? mondayOf(date) : date.slice(0, 7);
    let bucket = buckets.get(key);
    if (!bucket) buckets.set(key, (bucket = { key, from: date, to: date, minutes: 0, regular: 0, overtime: 0, expected: 0, activities: 0, outstanding: 0, missing: 0 }));
    bucket.to = date;
    for (const id of ids) {
      const day = dayFigures(everything.get(id)?.get(date) ?? 0, date, input.schedule, onLeave(input.leave, id, date));
      bucket.regular += day.regular;
      bucket.overtime += day.overtime;
      bucket.expected += day.expected;
      if (date < input.today && day.expected) {
        bucket.outstanding += day.unreported;
        if (!day.actual) bucket.missing += 1;
      }
    }
  }
  for (const record of view) {
    const key = grain === "day" ? record.workDate : grain === "week" ? mondayOf(record.workDate) : record.workDate.slice(0, 7);
    const bucket = buckets.get(key)!;
    bucket.minutes += record.durationMinutes;
    bucket.activities += 1;
  }
  return [...buckets.values()];
}

/** The trend with each stretch's reporting: the same coverage figures, worked out bucket by bucket. */
export function reportingTrend(input: Input, range: Range, grain: Grain) {
  return trend(input, range, grain).map((bucket) => {
    const figures = organisationFigures(input, { from: bucket.from, to: bucket.to });
    // Null where there is nothing to report against: no completed working day, or a programme view.
    return { ...bucket, coverage: figures.dayCoverage, missing: figures.missingReports, scheduledDays: figures.scheduledDays };
  });
}

export function programmeFigures(input: Input, range: Range, earlier: Range) {
  const current = selected(input, range);
  const before = selected(input, earlier);
  const total = sum(current, (r) => r.durationMinutes);
  const totalBefore = sum(before, (r) => r.durationMinutes);
  return input.programmes
    .filter((p) => !input.programmeId || p.id === input.programmeId)
    .map((programme) => {
      const mine = current.filter((r) => r.programmeId === programme.id);
      const minutes = sum(mine, (r) => r.durationMinutes);
      const minutesBefore = sum(before.filter((r) => r.programmeId === programme.id), (r) => r.durationMinutes);
      return {
        programme,
        minutes,
        share: ratio(minutes, total),
        shareBefore: ratio(minutesBefore, totalBefore),
        minutesBefore,
        change: change(minutes, minutesBefore),
        contributors: new Set(mine.map((r) => r.userId)).size,
        activities: mine.length,
        completed: mine.filter((r) => r.status === "completed").length,
        inProgress: mine.filter((r) => r.status === "in_progress").length,
        blocked: mine.filter((r) => r.status === "blocked").length,
      };
    })
    .filter((row) => row.minutes || row.minutesBefore)
    .sort((a, b) => b.minutes - a.minutes);
}

export function departmentFigures(people: PersonFigures[]) {
  const names = [...new Set(people.map((p) => p.person.department ?? "No department"))].sort();
  return names.map((name) => {
    const members = people.filter((p) => (p.person.department ?? "No department") === name);
    const scheduledDays = sum(members, (p) => p.scheduledDays);
    return {
      name,
      staff: members.length,
      minutes: sum(members, (p) => p.minutes),
      expected: sum(members, (p) => p.expected),
      regular: sum(members, (p) => p.regular),
      overtime: sum(members, (p) => p.overtime),
      unreported: sum(members, (p) => p.unreported),
      coverage: ratio(sum(members, (p) => p.reportedScheduledDays), scheduledDays),
    };
  });
}

export function weekdayFigures(input: Input, range: Range) {
  const view = selected(input, range);
  const names = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  return names.map((name, index) => {
    const mine = view.filter((r) => weekdayOf(r.workDate) === (index + 1) % 7);
    const personDays = new Set(mine.map((r) => `${r.userId} ${r.workDate}`)).size;
    return { name, minutes: sum(mine, (r) => r.durationMinutes), personDays, average: ratio(sum(mine, (r) => r.durationMinutes), personDays) };
  });
}

export function locationFigures(input: Input, range: Range) {
  const view = selected(input, range);
  const total = sum(view, (r) => r.durationMinutes);
  return [...LOCATIONS, null].map((location) => {
    const minutes = sum(view.filter((r) => r.location === location), (r) => r.durationMinutes);
    return { name: location ? LOCATION_LABELS[location] : "Not specified", minutes, share: ratio(minutes, total) };
  });
}

/** For each date, how many of the people in view have a record. */
export function dailyReporting(input: Input, range: Range) {
  const view = selected(input, range);
  return datesIn(range).map((date) => ({
    date,
    reporting: new Set(view.filter((r) => r.workDate === date).map((r) => r.userId)).size,
    scheduled: expectedMinutes(date, input.schedule) > 0,
    future: date > input.today,
    open: date === input.today,
  }));
}

/** People with several scheduled days unreported among the latest completed ones. */
export function recurringGaps(input: Input, range: Range, threshold = 3) {
  return personFigures(input, range)
    .filter((p) => p.missingDates.length >= threshold)
    .sort((a, b) => b.missingDates.length - a.missingDates.length || a.person.fullName.localeCompare(b.person.fullName));
}

export function blockerGroups(records: Activity[]) {
  const groups = new Map<string, Activity[]>();
  for (const record of records) {
    if (record.status !== "blocked" || !record.blocker) continue;
    const key = record.blocker.trim().toLowerCase().replace(/\s+/g, " ").replace(/[.]+$/, "");
    groups.set(key, [...(groups.get(key) ?? []), record]);
  }
  return [...groups.values()]
    .map((items) => {
      const dates = items.map((r) => r.workDate).sort();
      return { text: items[0].blocker!, count: items.length, people: new Set(items.map((r) => r.userId)).size, from: dates[0], to: dates.at(-1)!, records: items };
    })
    .sort((a, b) => b.count - a.count || b.people - a.people);
}

export const MIN_COMPLETED_DAYS = 5;
/** Below this many people one person's pattern swamps the estimate. */
export const MIN_FORECAST_PEOPLE = 4;
export const MIN_COVERAGE = 0.6;

/**
 * The month's likely recorded hours: what is recorded, plus the average of completed working
 * days for each working day still to come. Nothing is projected without enough to go on.
 */
export function forecast(input: Input, month = input.today.slice(0, 7)) {
  const dates = monthDates(month);
  const scheduled = dates.filter((d) => expectedMinutes(d, input.schedule) > 0);
  const completed = scheduled.filter((d) => d < input.today);
  const remaining = scheduled.filter((d) => d > input.today);
  // The day on which the fifth working day will have finished.
  const availableFrom = scheduled.length >= MIN_COMPLETED_DAYS ? addDays(scheduled[MIN_COMPLETED_DAYS - 1], 1) : null;
  const base = { month, completedDays: completed.length, remainingDays: remaining.length, availableFrom };
  if (month < input.today.slice(0, 7)) return { ...base, available: false as const, reason: "complete" as const };

  const ids = new Set(input.people.map((p) => p.id));
  const mine = input.records.filter((r) => ids.has(r.userId) && r.workDate >= dates[0] && r.workDate <= input.today && (!input.programmeId || r.programmeId === input.programmeId));
  const actual = sum(mine, (r) => r.durationMinutes);
  if (completed.length < MIN_COMPLETED_DAYS) return { ...base, actual, available: false as const, reason: "days" as const };
  if (input.people.length < MIN_FORECAST_PEOPLE) return { ...base, actual, available: false as const, reason: "people" as const };

  const people = personFigures({ ...input, programmeId: undefined }, { from: dates[0], to: input.today });
  const coverage = ratio(sum(people, (p) => p.reportedScheduledDays), sum(people, (p) => p.scheduledDays));
  if (coverage === null || coverage < MIN_COVERAGE) return { ...base, actual, coverage, available: false as const, reason: "coverage" as const };

  const onCompleted = mine.filter((r) => completed.includes(r.workDate));
  const dailyRate = sum(onCompleted, (r) => r.durationMinutes) / completed.length;
  // Capacity still to come: each person's remaining working days, less any recorded future leave.
  const staffCount = Math.max(input.people.length, 1);
  const available = sum(input.people, (p) => remaining.filter((d) => !onLeave(input.leave, p.id, d)).length) / staffCount;
  const everything = minutesByPersonDate(input.records.filter((r) => ids.has(r.userId)));
  const overtimeOn = (days: string[]) => sum(input.people, (p) => sum(days, (d) => dayFigures(everything.get(p.id)?.get(d) ?? 0, d, input.schedule).overtime));
  const overtimeActual = overtimeOn(dates.filter((d) => d <= input.today));
  const overtimeRate = overtimeOn(completed) / completed.length;
  return {
    ...base,
    available: true as const,
    actual,
    coverage,
    dailyRate,
    projected: actual + dailyRate * available,
    overtimeActual: input.programmeId ? null : overtimeActual,
    overtimeProjected: input.programmeId ? null : overtimeActual + overtimeRate * available,
  };
}

/**
 * The month day by day: the running total of recorded time up to today, then the same
 * projection spread over the working days to come. Its last value is the projected total.
 */
export function forecastSeries(input: Input, month = input.today.slice(0, 7)) {
  const result = forecast(input, month);
  if (!result.available) return null;
  const ids = new Set(input.people.map((p) => p.id));
  const mine = input.records.filter((r) => ids.has(r.userId) && r.workDate.startsWith(month) && r.workDate <= input.today && (!input.programmeId || r.programmeId === input.programmeId));
  let running = 0;
  let ahead = 0;
  return monthDates(month).map((date) => {
    if (date <= input.today) {
      running += sum(mine.filter((r) => r.workDate === date), (r) => r.durationMinutes);
      return { date, observed: running, projected: date === input.today ? running : null };
    }
    if (expectedMinutes(date, input.schedule) > 0) ahead += sum(input.people, (p) => (onLeave(input.leave, p.id, date) ? 0 : 1)) / Math.max(input.people.length, 1);
    return { date, observed: null, projected: result.actual + result.dailyRate * ahead };
  });
}
