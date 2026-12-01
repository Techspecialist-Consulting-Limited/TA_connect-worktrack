import { hoursValue, plural } from "@/lib/format";
import type { Timesheet } from "@/lib/reporting/timesheet";
import { MetricCard, Metrics } from "../ui/Page";

export function TimesheetTiles({ sheet }: { sheet: Timesheet }) {
  const { totals } = sheet;
  return (
    <Metrics columns={4} className="no-print">
      <MetricCard tone="accent" label="Total recorded" value={hoursValue(totals.actual)} unit="h" note={`${plural(totals.daysRecorded, "day")} with records`} />
      <MetricCard label="Regular hours" value={hoursValue(totals.regular)} unit="h" note="Within each day’s standard hours" />
      <MetricCard label="Overtime" value={hoursValue(totals.overtime)} unit="h" note="Above the day’s standard hours" />
      <MetricCard
        tone={totals.daysMissing ? "warn" : undefined}
        label={`Unreported hours${sheet.complete ? "" : " to yesterday"}`}
        value={hoursValue(totals.unreported)}
        unit="h"
        note={totals.daysMissing ? `${plural(totals.daysMissing, "scheduled day")} with no record` : "Every scheduled day has a record"}
      />
    </Metrics>
  );
}
