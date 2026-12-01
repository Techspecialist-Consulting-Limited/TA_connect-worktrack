import Link from "next/link";
import { weekdayOf } from "@/lib/dates";
import { hours, hoursValue, mediumDate, percent, plural, shortDate } from "@/lib/format";
import { dailyReporting, defaultGrain, departmentFigures, locationFigures, organisationFigures, personFigures, trend, weekdayFigures, type Grain } from "@/lib/reporting/analytics";
import { mondayOf } from "@/lib/reporting/period";
import type { Scope } from "@/lib/reporting/scope";
import { EmptyState, MetricCard, Metrics, Panel } from "../ui/Page";
import { BarList, ColumnChart } from "./Charts";
import type { LinkTo } from "./links";
import { Comparison, GrainToggle, hourAxis, share, timeColumns } from "./parts";

export function TimeView({ scope, link, grain }: { scope: Scope; link: LinkTo; grain?: Grain }) {
  const { input, range, earlier } = scope;
  const figures = organisationFigures(input, range);
  const before = organisationFigures(input, earlier);
  const timed = !input.programmeId;
  const departments = departmentFigures(personFigures(input, range));
  const weekdays = weekdayFigures(input, range).filter((d) => d.minutes);
  const locations = locationFigures(input, range);
  const longest = Math.max(...weekdays.map((d) => d.average ?? 0), 1);
  const days = dailyReporting(input, range);
  const weeks = new Map<string, typeof days>();
  for (const day of days) weeks.set(mondayOf(day.date), [...(weeks.get(mondayOf(day.date)) ?? []), day]);
  const people = input.people.length;
  const by = grain ?? defaultGrain(range);
  const noProgramme = "Not shown for one programme";

  return (
    <>
      <Metrics columns={4}>
        <MetricCard tone="accent" label="Reporting coverage" value={share(figures.dayCoverage)} meter={figures.dayCoverage} note={timed ? <><span>Staff working days with a record</span><Comparison kind="points" now={figures.dayCoverage} before={before.dayCoverage} /></> : noProgramme} />
        <MetricCard tone={figures.missingReports ? "warn" : undefined} label="Missing daily reports" value={timed ? figures.missingReports!.toLocaleString("en-GB") : "N/A"} note={timed ? <><span>Of {figures.scheduledDays!.toLocaleString("en-GB")} staff working days</span><Comparison kind="count" now={figures.missingReports} before={before.missingReports} /></> : noProgramme} />
        <MetricCard label="Work-hour coverage" value={share(figures.hourCoverage, 1)} meter={figures.hourCoverage} note={timed ? "Regular hours against standard hours, completed days" : "No programme capacity is defined"} />
        <MetricCard label="Unreported hours" value={timed ? hoursValue(figures.unreported!) : "N/A"} unit="h" note="A reporting gap, not proof of absence" />
      </Metrics>

      <div className="grid-2">
        <Panel title="Daily reporting" note={`People with a record on each date, of ${people}`}>
          <div className="panel-body table-wrap">
            <table className="heat num">
              <thead><tr><th scope="col">Week of</th>{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <th key={d} scope="col">{d}</th>)}</tr></thead>
              <tbody>
                {[...weeks].map(([monday, list]) => (
                  <tr key={monday}>
                    <th scope="row">{shortDate(monday).replace(/^\w+ /, "")}</th>
                    {[0, 1, 2, 3, 4, 5, 6].map((index) => {
                      const day = list.find((d) => (weekdayOf(d.date) + 6) % 7 === index);
                      if (!day || day.future) return <td key={index} />;
                      // Five steps of shade; the number carries the value.
                      const step = day.reporting ? Math.min(4, Math.ceil((day.reporting / Math.max(people, 1)) * 4)) : 0;
                      return (
                        <td key={index} className={`heat-${step}${day.scheduled ? "" : " heat-off"}`}>
                          <Link href={link({ view: "records", range: "custom", from: day.date, to: day.date, by: null })} aria-label={`${mediumDate(day.date)}: ${day.reporting} of ${people} reported${day.open ? " so far" : ""}`} title={`${mediumDate(day.date)}: ${day.reporting} of ${people} reported${day.open ? " so far" : ""}`}>{day.reporting}</Link>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="panel-note">Darker means more people reported. Dashed cells are not scheduled working days. Today is still open.</p>
        </Panel>
        <Panel title="Days reported by department" note="Completed working days with a record">
          <div className="panel-body">
            {timed ? (
              <BarList rows={departments.map((d) => ({ key: d.name, label: d.name, share: d.coverage, value: <strong>{share(d.coverage)}</strong>, note: `${plural(d.staff, "person", "people")}` }))} />
            ) : <EmptyState title={noProgramme}>Clear the programme filter to see reporting.</EmptyState>}
          </div>
        </Panel>
      </div>

      <Metrics columns={4}>
        <MetricCard label="Recorded hours" value={hoursValue(figures.minutes)} unit="h" note={<Comparison now={figures.minutes} before={before.minutes} />} />
        <MetricCard label="Standard hours" value={timed ? hoursValue(figures.expected!) : "N/A"} unit="h" note={timed ? "Of completed working days" : noProgramme} />
        <MetricCard label="Regular hours" value={timed ? hoursValue(figures.regular!) : "N/A"} unit="h" note={timed ? "Within each person’s standard day" : noProgramme} />
        <MetricCard label="Overtime share" value={share(figures.overtimeShare, 1)} note={timed ? `${hours(figures.overtime!)} of ${hours(figures.minutes)}` : noProgramme} />
      </Metrics>

      <Panel title={timed ? "Regular and overtime hours over time" : "Recorded hours over time"} note="Select a column to read its records" actions={<GrainToggle by={by} link={link} />}>
        <div className="panel-body">
          {figures.minutes ? (
            <ColumnChart
              label="Hours over time"
              columns={timeColumns(trend(input, range, by), by, link, timed ? (b) => [b.regular, b.overtime] : undefined)}
              series={timed ? [{ name: "Regular hours", colour: "var(--accent)" }, { name: "Overtime", colour: "#c07a0a" }] : [{ name: "Recorded hours", colour: "var(--accent)" }]}
              format={hourAxis} unit={60}
            />
          ) : <EmptyState title="No work recorded in this period" />}
        </div>
      </Panel>

      {timed ? (
        <Panel title="Departments against the standard schedule">
          <div className="table-wrap">
            <table className="data">
              <thead><tr><th scope="col">Department</th><th scope="col" className="right">Staff</th><th scope="col" className="right">Days reported</th><th scope="col" className="right">Standard</th><th scope="col" className="right">Recorded</th><th scope="col" className="right">Regular</th><th scope="col" className="right">Unreported</th><th scope="col" className="right">Overtime</th></tr></thead>
              <tbody>
                {departments.map((d) => (
                  <tr key={d.name}>
                    <th scope="row">{d.name}</th><td className="right">{d.staff}</td><td className="right">{share(d.coverage)}</td><td className="right">{hours(d.expected)}</td><td className="right">{hours(d.minutes)}</td>
                    <td className="right">{hours(d.regular)}</td><td className="right">{hours(d.unreported)}</td><td className="right">{hours(d.overtime)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="panel-note">Standard and unreported time cover completed working days; recorded and overtime include today where the period does.</p>
        </Panel>
      ) : null}

      <div className="grid-2">
        <Panel title="By day of the week" note="Average hours for each person with records that day">
          <div className="panel-body">
            <BarList rows={weekdays.map((d) => ({ key: d.name, label: d.name, share: (d.average ?? 0) / longest, value: <strong>{hours(Math.round(d.average ?? 0))}</strong>, note: plural(d.personDays, "staff day") }))} />
          </div>
        </Panel>
        <Panel title="Work location" note="Share of recorded hours">
          <div className="panel-body">
            <BarList rows={locations.filter((l) => l.minutes).map((l) => ({ key: l.name, label: l.name, share: l.share, value: <><strong>{percent(l.minutes, figures.minutes)}</strong> {hours(l.minutes)}</> }))} />
          </div>
        </Panel>
      </div>
    </>
  );
}
