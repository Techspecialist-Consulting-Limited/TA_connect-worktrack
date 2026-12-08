/**
 * What management screens and reports say about a period, decided once: how many daily reports
 * were due and received, whether the figures are complete enough to compare or interpret, and
 * what needs following up. It states what was reported; it never judges anyone or claims a cause.
 */
import { expectedMinutes } from "../calc.ts";
import { hours, plural } from "../format.ts";
import { onLeave } from "../leave.ts";
import { blockerGroups, personFigures, selected, type Input, type PersonFigures } from "./analytics.ts";
import type { Range } from "./period.ts";

export interface Reporting {
  /** Daily staff reports received, out of those expected. Leave and non-working days expect none. */
  received: number;
  expected: number;
  /** Not received for a day already over. */
  missing: number;
  /** Not yet received for a day still open: not overdue. */
  awaiting: number;
}

/**
 * A single day counts that day, open or not. A longer period counts completed days only, so
 * today never sits in one half of the sum. Null for a programme: reports are not due by programme.
 */
export function reportingCount(input: Input, range: Range): Reporting | null {
  if (input.programmeId) return null;
  if (range.from === range.to) {
    const date = range.from;
    const due = expectedMinutes(date, input.schedule) > 0 ? input.people.filter((p) => !onLeave(input.leave, p.id, date)) : [];
    const reported = new Set(input.records.filter((r) => r.workDate === date).map((r) => r.userId));
    const received = due.filter((p) => reported.has(p.id)).length;
    const short = due.length - received;
    const open = date >= input.today;
    return { received, expected: due.length, missing: open ? 0 : short, awaiting: open ? short : 0 };
  }
  const people = personFigures(input, range);
  const expected = people.reduce((sum, p) => sum + p.scheduledDays, 0);
  const received = people.reduce((sum, p) => sum + p.reportedScheduledDays, 0);
  return { received, expected, missing: expected - received, awaiting: 0 };
}

/** Below this share of reports received, figures describe reporting rather than work. */
export const RELIABLE_REPORTING = 0.6;
/** Two periods are set side by side only when their reporting and expected hours are this close. */
const RATE_GAP = 0.1;
const HOURS_GAP = 0.15;

interface Period {
  dayCoverage: number | null;
  expected: number | null;
}

export function comparable(now: Period, before: Period): boolean {
  if (now.dayCoverage === null || before.dayCoverage === null || !now.expected || !before.expected) return false;
  if (now.dayCoverage < RELIABLE_REPORTING || before.dayCoverage < RELIABLE_REPORTING) return false;
  return Math.abs(now.dayCoverage - before.dayCoverage) <= RATE_GAP && Math.abs(before.expected / now.expected - 1) <= HOURS_GAP;
}

/** Whether too few reports are in for the period's totals to stand for the work done. */
export const limitedData = (reporting: Reporting | null) =>
  Boolean(reporting && !reporting.awaiting && reporting.expected && reporting.received / reporting.expected < RELIABLE_REPORTING);

export interface Attention {
  id: "reports" | "outstanding" | "blocked";
  title: string;
  text: string;
  /** The window that lists the records. */
  detail: string;
}

/** Days with no report before this are named as repeated. */
const REPEATED = 3;

/**
 * Only what may need following up in the period chosen: reports or hours that are overdue, and
 * work reported as blocked. A day still open raises nothing about reporting.
 */
export function attention(input: Input, range: Range, reporting: Reporting | null, people: PersonFigures[]): Attention[] {
  const found: Attention[] = [];
  const outstanding = people.reduce((sum, p) => sum + p.unreported, 0);
  if (reporting?.missing) {
    const affected = people.filter((p) => p.missingDates.length);
    const repeated = affected.filter((p) => p.missingDates.length >= REPEATED).length;
    found.push({
      id: "reports",
      title: plural(reporting.missing, "missing report"),
      text: [
        range.from === range.to ? `${hours(outstanding)} outstanding` : `${affected.length} staff, ${hours(outstanding)} outstanding`,
        repeated ? `${repeated} with ${REPEATED} or more days missing` : "",
      ].filter(Boolean).join(". "),
      detail: "coverage",
    });
  } else if (reporting && outstanding) {
    found.push({
      id: "outstanding",
      title: `${hours(outstanding)} outstanding`,
      text: `${people.filter((p) => p.unreported).length} staff with days partly reported`,
      detail: "outstanding",
    });
  }
  const blocked = selected(input, range).filter((r) => r.status === "blocked");
  if (blocked.length) {
    const top = blockerGroups(blocked)[0];
    found.push({
      id: "blocked",
      title: plural(blocked.length, "blocked activity", "blocked activities"),
      text: [
        `Reported by ${new Set(blocked.map((r) => r.userId)).size} staff`,
        top && top.count > 1 ? `Most repeated: “${top.text}” (${top.count})` : "",
      ].filter(Boolean).join(". "),
      detail: "challenges",
    });
  }
  return found;
}
