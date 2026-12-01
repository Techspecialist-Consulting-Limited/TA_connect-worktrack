import { CircleCheck, Hourglass } from "lucide-react";
import Link from "next/link";
import { expectedMinutes } from "@/lib/calc";
import { addDays, weekdayOf } from "@/lib/dates";
import { hours, hoursValue, mediumDate, monthName, plural, shortDate } from "@/lib/format";
import { forecast, forecastSeries, MIN_COMPLETED_DAYS, MIN_COVERAGE, recurringGaps, trend } from "@/lib/reporting/analytics";
import { datesIn, mondayOf } from "@/lib/reporting/period";
import type { Scope } from "@/lib/reporting/scope";
import { EmptyState, MetricCard, Metrics, Panel } from "../ui/Page";
import { Pill } from "../ui/StatusPill";
import { ColumnChart, ProjectionChart } from "./Charts";
import type { LinkTo } from "./links";
import { hourAxis, timeColumns } from "./parts";

export function ForecastView({ scope, link }: { scope: Scope; link: LinkTo }) {
  const { input, today } = scope;
  const result = forecast(input);
  const series = forecastSeries(input);
  const departments = [...new Set(input.people.map((p) => p.department ?? "No department"))].sort();

  // Eight complete weeks, so one unfinished week does not look like a fall.
  const thisMonday = mondayOf(today);
  const weeks = trend(input, { from: addDays(thisMonday, -56), to: addDays(thisMonday, -1) }, "week");

  // The latest twenty completed working days.
  const completed = datesIn({ from: addDays(today, -45), to: addDays(today, -1) }).filter((d) => expectedMinutes(d, input.schedule) > 0).slice(-20);
  const gaps = completed.length ? recurringGaps(input, { from: completed[0], to: completed.at(-1)! }) : [];
  const timed = !input.programmeId;

  return (
    <>
      <Panel title="Recurring reporting gaps" note={completed.length ? `Three or more unreported working days between ${mediumDate(completed[0])} and ${mediumDate(completed.at(-1)!)}` : undefined}>
        {!timed ? (
          <EmptyState title="Reporting gaps are not shown for one programme" />
        ) : gaps.length ? (
          <div className="table-wrap">
            <table className="data">
              <thead><tr><th scope="col">Staff member</th><th scope="col">Days without a record</th><th scope="col">Dates</th></tr></thead>
              <tbody>
                {gaps.map((g) => (
                  <tr key={g.person.id}>
                    <th scope="row"><Link className="person-name" href={link({ view: "staff", staff: g.person.id, range: "custom", from: completed[0], to: completed.at(-1)! })}>{g.person.fullName}</Link><div className="person-role">{g.person.department}</div></th>
                    <td><Pill tone="warn">{g.missingDates.length} of {g.scheduledDays} days</Pill></td>
                    <td className="dates-cell">{g.missingDates.map(shortDate).join(", ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState icon={<CircleCheck size={22} />} title="No one has three or more unreported working days in this window" />}
        <p className="panel-note">A gap is a missing report. It does not show absence: check leave and field travel first.</p>
      </Panel>

      <Panel title={`${monthName(result.month)}: projected recorded hours`} note="A conditional estimate, not a promise">
        {result.available && series ? (
          <>
            <div className="panel-body stack-gap">
              <Metrics columns={4} className="metrics-compact">
                <MetricCard label="Recorded so far" value={hoursValue(result.actual)} unit="h" note={`To ${shortDate(today)}, today as recorded so far`} />
                <MetricCard tone="accent" label="Projected month end" value={hoursValue(Math.round(result.projected))} unit="h" note={`${plural(result.remainingDays, "working day")} still to come`} />
                <MetricCard label="Average completed working day" value={hoursValue(Math.round(result.dailyRate))} unit="h" note={`All staff in view, from ${plural(result.completedDays, "day")}`} />
                <MetricCard label="Projected overtime" value={result.overtimeProjected === null ? "N/A" : hoursValue(Math.round(result.overtimeProjected))} unit="h" note={result.overtimeActual === null ? "Not shown for one programme" : `${hours(result.overtimeActual)} so far`} />
              </Metrics>
              <ProjectionChart days={series} />
            </div>
            {timed && departments.length > 1 ? (
              <div className="table-wrap">
                <table className="data">
                  <thead><tr><th scope="col">Department</th><th scope="col" className="right">Recorded so far</th><th scope="col" className="right">Projected month end</th><th scope="col" className="right">Projected overtime</th></tr></thead>
                  <tbody>
                    {departments.map((name) => {
                      const part = forecast({ ...input, people: input.people.filter((p) => (p.department ?? "No department") === name) });
                      return (
                        <tr key={name}>
                          <th scope="row">{name}</th>
                          {part.available ? (
                            <><td className="right">{hours(part.actual)}</td><td className="right">{hours(Math.round(part.projected))}</td><td className="right">{part.overtimeProjected === null ? "N/A" : hours(Math.round(part.overtimeProjected))}</td></>
                          ) : <td colSpan={3} className="muted">Not enough reporting to project</td>}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : null}
            <p className="panel-note">
              Method: recorded hours to date plus the average of this month’s completed working days for each working day after today. Reporting coverage so far: {(result.coverage * 100).toFixed(0)}%.
              Limitations: weekend work already recorded is counted but not projected; public holidays and leave are not known to the system.
            </p>
          </>
        ) : (
          <EmptyState icon={<Hourglass size={22} />} title={`Not enough data to project ${monthName(result.month)}`}>
            {result.available ? null : result.reason === "days"
              ? `A projection needs ${MIN_COMPLETED_DAYS} completed working days. ${result.completedDays === 0 ? "None has finished" : `${result.completedDays} ${result.completedDays === 1 ? "has" : "have"} finished`} so far${result.availableFrom ? `; the first estimate is possible on ${mediumDate(result.availableFrom)}${weekdayOf(result.availableFrom) % 6 === 0 ? " or after" : ""}` : ""}.`
              : result.reason === "coverage"
                ? `Fewer than ${MIN_COVERAGE * 100}% of expected daily reports are in.`
                : "This month has finished, so its recorded figures are final."}
            {!result.available && "actual" in result && result.actual ? ` Recorded so far: ${hours(result.actual)}.` : ""}
          </EmptyState>
        )}
      </Panel>

      <Panel title="Recent recorded hours" note="The last eight complete weeks. These are observed, not projected.">
        <div className="panel-body">
          <ColumnChart label="Recorded hours in the last eight complete weeks" columns={timeColumns(weeks, "week", link)} series={[{ name: "Recorded hours", colour: "var(--accent)" }]} format={hourAxis} unit={60} />
        </div>
      </Panel>
    </>
  );
}
