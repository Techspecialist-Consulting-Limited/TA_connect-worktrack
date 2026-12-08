/**
 * The summary cards' rules, in one place: what each is called, the order of importance and when
 * it shows. A figure of zero has no card, so a card on screen always says something, except
 * Reports Received: none of many is the thing to see. Where nothing at all would show, the card
 * named in `keep` stays. Zero stays in tables and exports.
 */
import { hoursValue } from "../format.ts";

export const METRIC_LABELS = {
  received: "Reports Received",
  awaiting: "Awaiting Reports",
  missing: "Missing Reports",
  worked: "Hours Worked",
  remaining: "Hours Remaining",
  outstanding: "Outstanding Hours",
  ongoing: "Ongoing Work",
  blocked: "Blocked Work",
  overtime: "Overtime",
  leave: "Leave Taken",
  onLeave: "On Leave",
} as const;
export type MetricKey = keyof typeof METRIC_LABELS;

/** Shown as hours; the rest are counts. */
const TIME = new Set<MetricKey>(["worked", "remaining", "outstanding", "overtime"]);

/** Minutes for time, a number for counts, working days for leave. "received" also needs how many reports were expected. */
export type MetricValues = Partial<Record<MetricKey, number>> & { expected?: number };

export const TIMESHEET_ORDER: MetricKey[] = ["worked", "outstanding", "leave", "overtime"];
/** One person's day, week or month. */
export const DETAIL_ORDER: MetricKey[] = ["worked", "remaining", "outstanding", "ongoing", "blocked", "overtime", "leave"];
export const TEAM_DAY_ORDER: MetricKey[] = ["received", "awaiting", "missing", "worked", "onLeave"];
export const TEAM_PERIOD_ORDER: MetricKey[] = ["received", "outstanding", "worked", "overtime", "leave"];

export interface Metric {
  key: MetricKey;
  label: string;
  value: string;
  unit?: "h" | "day" | "days";
}

export function visibleMetrics(values: MetricValues, order: MetricKey[], keep?: MetricKey): Metric[] {
  const card = (key: MetricKey): Metric => {
    const value = values[key] ?? 0;
    return {
      key,
      label: METRIC_LABELS[key],
      value: TIME.has(key) ? hoursValue(value) : key === "received" ? `${value}/${values.expected ?? 0}` : value.toLocaleString("en-GB"),
      ...(TIME.has(key) ? { unit: "h" as const } : key === "leave" ? { unit: value === 1 ? ("day" as const) : ("days" as const) } : {}),
    };
  };
  const shown = order.filter((key) => (key === "received" ? (values.expected ?? 0) > 0 : (values[key] ?? 0) > 0));
  return (shown.length ? shown : keep ? [keep] : []).map(card);
}
