/**
 * The summary cards of every management screen: reporting first, then hours. Only those with
 * something to say show, and when nothing has been reported a line says so.
 */
import { percent } from "@/lib/format";
import { TEAM_DAY_ORDER, TEAM_PERIOD_ORDER, visibleMetrics, type MetricKey } from "@/lib/reporting/metrics";
import type { ReportFigures } from "@/lib/reporting/report";
import { MetricCard, Metrics } from "../ui/Page";
import type { LinkTo } from "./Report";

const HINTS: Partial<Record<MetricKey, string>> = {
  awaiting: "Expected to report and not yet received. The day is still open, so this is not overdue.",
  missing: "Expected to report, with no work report for the day. This reflects reporting only, not attendance.",
  worked: "All hours in work reports. Leave is never counted as hours worked.",
  outstanding: "Scheduled hours not covered by work reports, worked out for each person and day, then added up. Leave, today and later days are excluded.",
  overtime: "Hours beyond each person’s scheduled day, worked out day by day. Not a pay entitlement.",
  leave: "Scheduled hours covered by recorded leave on days already over.",
  onLeave: "Staff with recorded leave on the selected day. They are not expected to report.",
};

export function TeamMetrics({ figures, date, today, link, toStaff }: {
  figures: ReportFigures;
  /** The day, when one day is in view. */
  date?: string;
  today: string;
  link: LinkTo;
  /** On the Overview, a day's reporting cards filter the staff list instead of opening a window. */
  toStaff?: (status: string) => string;
}) {
  const { now, reporting, day } = figures;
  const received = reporting?.received ?? 0;
  const expected = reporting?.expected ?? 0;
  const metrics = day
    ? visibleMetrics({ received, expected, awaiting: reporting?.awaiting, missing: reporting?.missing, worked: now.minutes, onLeave: figures.onLeaveOnDay }, TEAM_DAY_ORDER, "worked")
    : visibleMetrics({ received, expected, outstanding: now.unreported ?? 0, worked: now.minutes, overtime: now.overtime ?? 0, leave: now.leave ?? 0 }, TEAM_PERIOD_ORDER, "worked");

  const href = (key: MetricKey) => {
    if (key === "worked") return link({ detail: day && date ? `hours-${date}-${date}` : "hours" });
    if (day) return toStaff ? toStaff(key === "received" ? "reported" : key === "onLeave" ? "leave" : "missing") : link({ detail: key === "onLeave" ? "leave" : "coverage" });
    return link({ detail: key === "overtime" ? "overtime" : key === "leave" ? "leave" : key === "outstanding" ? "outstanding" : "coverage" });
  };

  return (
    <div className="team-metrics">
      {now.minutes ? null : <p className="team-empty">{date && date >= today ? "No work reported yet." : "No work reported."}</p>}
      <Metrics>
        {metrics.map((m) => (
          <MetricCard
            key={m.key}
            label={m.label}
            value={m.value}
            unit={m.unit}
            href={href(m.key)}
            tone={m.key === "received" ? "accent" : m.key === "outstanding" || m.key === "missing" ? "warn" : undefined}
            meter={m.key === "received" && !day && expected ? received / expected : undefined}
            hint={m.key === "received" ? (day ? "Staff with a work report, out of those expected to report. Staff on leave are not expected." : `Daily staff reports received, out of those expected on working days already over: ${percent(received, expected)}. Leave and non-working days are excluded.`) : HINTS[m.key]}
          />
        ))}
      </Metrics>
    </div>
  );
}
