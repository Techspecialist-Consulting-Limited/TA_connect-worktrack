import { hoursValue, plural } from "@/lib/format";
import type { Timesheet } from "@/lib/reporting/timesheet";
import { MetricCard, Metrics } from "../ui/Page";

export function TimesheetTiles({ sheet }: { sheet: Timesheet }) {
  const { totals } = sheet;
  const period = sheet.complete ? "the month" : "the month up to yesterday";
  return (
    <Metrics columns={4} className="no-print">
      <MetricCard
        tone="accent"
        label="Total Hours Worked"
        value={hoursValue(totals.actual)}
        unit="h"
        note={`Reported on ${plural(totals.daysRecorded, "day")}`}
        hint="All hours in the month’s work reports: Regular Hours plus Overtime Hours."
      />
      <MetricCard
        label="Regular Hours"
        value={hoursValue(totals.regular)}
        unit="h"
        note="Within the standard working day"
        hint="Reported hours up to each day’s standard working hours."
      />
      <MetricCard
        label="Overtime Hours"
        value={hoursValue(totals.overtime)}
        unit="h"
        note="Beyond the standard working day"
        hint="Reported hours above each day’s standard working hours."
      />
      <MetricCard
        tone={totals.daysMissing ? "warn" : undefined}
        label="Outstanding Hours"
        value={hoursValue(totals.unreported)}
        unit="h"
        note={sheet.complete ? (totals.daysMissing ? `${plural(totals.daysMissing, "day")} with no work report` : "All scheduled days reported") : "Up to yesterday. Today not included"}
        hint={`Scheduled hours in ${period} not yet covered by work reports. This reflects reporting only, not attendance.`}
      />
    </Metrics>
  );
}
