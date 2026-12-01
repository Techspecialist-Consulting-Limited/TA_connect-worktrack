import { CalendarClock, ChartPie, ChevronRight, ClockAlert, OctagonAlert } from "lucide-react";
import Link from "next/link";
import { hours, hoursValue, percent, plural } from "@/lib/format";
import { defaultGrain, organisationFigures, programmeFigures, reportingTrend, type Grain } from "@/lib/reporting/analytics";
import { insights, type Category } from "@/lib/reporting/insights";
import type { Scope } from "@/lib/reporting/scope";
import { programmeColours } from "@/lib/programme-colours";
import { EmptyState, MetricCard, Metrics, Panel } from "../ui/Page";
import { BarList, ColumnChart } from "./Charts";
import type { LinkTo } from "./links";
import { Comparison, coverageColumns, GrainToggle, hourAxis, share, timeColumns } from "./parts";

const CATEGORY: Record<Category, { tone: string; Icon: typeof CalendarClock }> = {
  Reporting: { tone: "warn", Icon: CalendarClock },
  Blocker: { tone: "blocked", Icon: OctagonAlert },
  "Programme effort": { tone: "progress", Icon: ChartPie },
  Overtime: { tone: "neutral", Icon: ClockAlert },
};

export function OverviewView({ scope, link, grain }: { scope: Scope; link: LinkTo; grain?: Grain }) {
  const { input, range, earlier } = scope;
  const now = organisationFigures(input, range);
  const before = organisationFigures(input, earlier);
  const by = grain ?? defaultGrain(range);
  const buckets = reportingTrend(input, range, by);
  const programmes = programmeFigures(input, range, earlier);
  const colours = programmeColours(scope.programmes);
  const found = insights(input, range, earlier);
  const timed = now.overtime !== null;
  const noProgramme = "Not shown for one programme: the standard day belongs to a person.";
  const definition = (text: string, comparison?: React.ReactNode) => (<><span>{text}</span>{comparison}</>);

  return (
    <>
      <section className="insights-section" aria-labelledby="worth">
        <div className="section-head">
          <h2 id="worth">Worth a look</h2>
          <p>Patterns found by fixed rules in the records. Each is something to check, not a conclusion.</p>
        </div>
        {found.length ? (
          <ul className="insights">
            {found.map((insight) => {
              const { tone, Icon } = CATEGORY[insight.category];
              return (
                <li key={insight.id} className="insight">
                  <div className="insight-top">
                    <span className={`pill pill-${tone}`}><Icon size={14} aria-hidden="true" />{insight.category}</span>
                    <span className="insight-period">{insight.period}</span>
                  </div>
                  <h3>{insight.title}</h3>
                  <p>{insight.evidence}</p>
                  <div className="insight-foot">
                    <details>
                      <summary><ChevronRight size={14} aria-hidden="true" />{insight.details.length ? "Evidence and follow-up" : "Possible follow-up"}</summary>
                      {insight.details.length ? <ul>{insight.details.map((line, i) => <li key={i}>{line}</li>)}</ul> : null}
                      <p><strong>Possible follow-up:</strong> {insight.followUp}</p>
                    </details>
                    <Link className="btn btn-small" href={link({ ...insight.link.params, by: null })}>{insight.link.label}</Link>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="panel insights-none">Nothing stands out: no rule found a pattern in the records for this period.</p>
        )}
      </section>
      <Metrics columns={4}>
        <MetricCard tone="accent" label="Staff with records" value={now.staffWithRecords} meter={now.staff ? now.staffWithRecords / now.staff : null}
          note={definition(`Of ${plural(now.staff, "person", "people")}, with at least one record`, <Comparison kind="count" now={now.staffWithRecords} before={before.staffWithRecords} />)} />
        <MetricCard tone="accent" label="Reporting coverage" value={share(now.dayCoverage)} meter={now.dayCoverage}
          note={timed ? definition(`Staff working days with a record${range.to >= input.today ? ", today not counted" : ""}`, <Comparison kind="points" now={now.dayCoverage} before={before.dayCoverage} />) : noProgramme} />
        <MetricCard tone={now.missingReports ? "warn" : undefined} label="Missing daily reports" value={timed ? now.missingReports!.toLocaleString("en-GB") : "N/A"}
          note={timed ? definition(`Of ${now.scheduledDays!.toLocaleString("en-GB")} staff working days. Not proof of absence.`, <Comparison kind="count" now={now.missingReports} before={before.missingReports} />) : noProgramme} />
        <MetricCard label="Activities" value={now.activities.toLocaleString("en-GB")}
          note={definition("Activity records, not unique tasks", <Comparison now={now.activities} before={before.activities} />)} />
      </Metrics>
      <div className="grid-2 grid-wide-left">
        <Panel title="Reporting coverage over time" note="Share of staff with a record on completed working days" actions={<GrainToggle by={by} link={link} />}>
          <div className="panel-body">
            {timed ? (
              <ColumnChart label="Reporting coverage over time" columns={coverageColumns(buckets, by, false)} series={[{ name: "Coverage", colour: "var(--accent)" }]} max={100} format={(v) => `${v}%`} />
            ) : (
              <EmptyState title="Coverage is not shown for one programme">Clear the programme filter to see reporting.</EmptyState>
            )}
          </div>
        </Panel>
        <Panel title="Activity status" note="Share of activity records">
          <div className="panel-body">
            <BarList
              rows={([["completed", "Completed", now.completed, "var(--done)"], ["in_progress", "In progress", now.inProgress, "var(--progress)"], ["blocked", "Blocked", now.blocked, "var(--blocked)"]] as const).map(([status, label, count, colour]) => ({
                key: status,
                label,
                colour,
                share: now.activities ? count / now.activities : null,
                value: <><strong>{percent(count, now.activities)}</strong> {count.toLocaleString("en-GB")}</>,
                href: link({ view: "records", status, by: null }),
              }))}
            />
            <p className="footnote">These count activity records. They do not measure how much of a programme or task is finished.</p>
          </div>
        </Panel>
      </div>

      <Panel title="Time by programme" note="Share of recorded hours. The mark shows the earlier period." actions={<Link className="link small" href={link({ view: "programmes", by: null })}>All programme figures</Link>}>
        <div className="panel-body">
          <BarList
            wide
            rows={programmes.filter((p) => p.minutes).map((p) => ({
              key: p.programme.id,
              label: p.programme.shortName,
              colour: colours[p.programme.id],
              share: p.share,
              before: p.shareBefore,
              value: <><strong>{percent(p.minutes, now.minutes)}</strong> {hours(p.minutes)}</>,
              href: link({ view: "programmes", programme: p.programme.id, by: null }),
            }))}
          />
        </div>
      </Panel>

      <Metrics columns={4}>
        <MetricCard label="Recorded hours" value={hoursValue(now.minutes)} unit="h" note={definition("The duration of every activity", <Comparison now={now.minutes} before={before.minutes} />)} />
        <MetricCard label="Regular hours" value={timed ? hoursValue(now.regular!) : "N/A"} unit="h"
          note={timed ? definition("Within each person’s standard day", <Comparison now={now.regular} before={before.regular} />) : noProgramme} />
        <MetricCard label="Overtime" value={timed ? hoursValue(now.overtime!) : "N/A"} unit="h"
          note={timed ? definition(`${share(now.overtimeShare, 1)} of recorded hours, above the standard day`, <Comparison now={now.overtime} before={before.overtime} />) : noProgramme} />
        <MetricCard label="Average reported day" value={now.averageDay === null ? "N/A" : hoursValue(Math.round(now.averageDay))} unit="h"
          note={definition(`Over ${plural(now.personDays, "staff day")} with records`, <Comparison now={now.averageDay} before={before.averageDay} />)} />
      </Metrics>
      <Panel title="Recorded hours over time" note="Select a column to read its records" actions={<GrainToggle by={by} link={link} />}>
        <div className="panel-body">
          {now.minutes ? (
            <ColumnChart label="Recorded hours over time" columns={timeColumns(buckets, by, link)} series={[{ name: "Recorded hours", colour: "var(--accent)" }]} format={hourAxis} unit={60} />
          ) : (
            <EmptyState title="No work recorded in this period" />
          )}
        </div>
      </Panel>
    </>
  );
}
