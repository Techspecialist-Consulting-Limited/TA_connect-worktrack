/**
 * The shared analytics: the same panels for a supervisor's team, the organisation and a team
 * opened by an executive. A panel with nothing to show is not drawn; supporting records open in
 * a window over the page ("detail" in the address).
 */
import { CalendarClock, ChevronRight, OctagonAlert, TrendingUp } from "lucide-react";
import Link from "next/link";
import { hours, mediumDate, monthName, percent, plural, shortDate } from "@/lib/format";
import { overviewRows } from "@/lib/reporting/overview";
import type { ReportFigures } from "@/lib/reporting/report";
import type { Bucket, Grain, Input } from "@/lib/reporting/analytics";
import { COMPARISONS, comparisonsFor, type Comparison as Metric } from "@/lib/reporting/teams";
import { BarList, ColumnChart, StatusBar, STATUS_SERIES, type Column } from "../analytics/Charts";
import { bucketTitle, hourAxis, share } from "../analytics/parts";
import { InfoTip } from "../ui/InfoTip";
import { Panel } from "../ui/Page";
import { CompareSelect } from "./CompareSelect";
import "./reports.css";

export type LinkTo = (changes: Record<string, string | null>) => string;

const tick = (key: string, grain: Grain) => (grain === "month" ? monthName(key).slice(0, 3) : grain === "week" ? mediumDate(key).replace(/ \d{4}$/, "") : String(Number(key.slice(8))));

function CardHead({ title, hint, href, label = "View Details" }: { title: string; hint?: string; href?: string; label?: string }) {
  return (
    <div className="panel-head">
      <div><h2>{title}{hint ? <InfoTip label={title}>{hint}</InfoTip> : null}</h2></div>
      {href ? <Link className="card-link" href={href} scroll={false}>{label}<ChevronRight size={15} aria-hidden="true" /></Link> : null}
    </div>
  );
}

/** Said once, above the analysis, when too few reports are in to read the totals as work done. */
export function DataNote({ figures }: { figures: ReportFigures }) {
  if (!figures.limited || !figures.reporting) return null;
  return (
    <p className="data-note">
      <strong>Limited reporting data.</strong> {figures.reporting.received} of {figures.reporting.expected} expected reports received, so hours and patterns describe reported work only.
    </p>
  );
}

interface Row {
  id: string;
  title: string;
  text: string;
  href: string;
  tone: "warn" | "blocked" | "plain";
  icon: React.ReactNode;
}

function Rows({ title, items, action }: { title: string; items: Row[]; action: string }) {
  if (!items.length) return null;
  return (
    <Panel className="report-card" title={title}>
      <ul className="attention">
        {items.map((item) => (
          <li key={item.id}>
            <Link href={item.href} scroll={false}>
              <span className={`attention-icon attention-${item.tone}`} aria-hidden="true">{item.icon}</span>
              <span className="attention-text"><strong>{item.title}</strong><span>{item.text}</span></span>
              <span className="attention-action">{action}</span>
              <ChevronRight size={16} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function Attention({ figures, link }: { figures: ReportFigures; link: LinkTo }) {
  return (
    <Rows title="Requires Attention" action="View Records" items={figures.attention.map((a) => ({
      id: a.id,
      title: a.title,
      text: a.text,
      href: link({ detail: a.detail }),
      tone: a.id === "blocked" ? "blocked" : "warn",
      icon: a.id === "blocked" ? <OctagonAlert size={17} /> : <CalendarClock size={17} />,
    }))} />
  );
}

export function Insights({ figures, link }: { figures: ReportFigures; link: LinkTo }) {
  return (
    <Rows title="Management Insights" action="View Details" items={figures.insights.map((i) => ({
      id: i.id,
      title: i.title,
      text: i.text,
      href: link({ detail: i.detail }),
      tone: "plain",
      icon: <TrendingUp size={17} />,
    }))} />
  );
}

/** Teams side by side on one measure and one scale. Each team opens its summary. */
export function TeamComparison({ figures, metric, link }: { figures: ReportFigures; metric: string; link: LinkTo }) {
  const options = comparisonsFor(figures.teams);
  if (!figures.teams.length || !options.length) return null;
  const key: Metric = options.includes(metric as Metric) ? (metric as Metric) : options[0];
  const chosen = COMPARISONS[key];
  const rows = figures.teams
    .map((t) => ({ t, value: chosen.value(t) }))
    .sort((a, b) => (b.value ?? -1) - (a.value ?? -1) || a.t.team.name.localeCompare(b.t.team.name));
  const top = chosen.unit === "percent" ? 1 : Math.max(...rows.map((r) => r.value ?? 0), 0);
  const show = (v: number | null) => (v === null ? "N/A" : chosen.unit === "hours" ? hours(Math.round(v)) : chosen.unit === "percent" ? share(v) : chosen.unit === "days" ? plural(v, "day") : v.toLocaleString("en-GB"));
  return (
    <Panel
      className="report-card team-comparison"
      title={<>Team Comparison<InfoTip label="Team Comparison">Teams differ in size: Reporting Rate and Average Hours per Staff Member allow a fair comparison. Hours describe reported time, not performance.</InfoTip></>}
      actions={<CompareSelect value={key} options={options} />}
    >
      <div className="panel-body">
        <BarList
          rows={rows.map(({ t, value }) => ({
            key: t.team.id,
            label: t.team.name,
            share: value === null || !top ? null : value / top,
            value: <><strong>{show(value)}</strong>{key === "rate" && t.reporting ? `${t.reporting.received} of ${t.reporting.expected} reports` : `${t.members} staff`}</>,
            href: link({ report: t.team.id }),
          }))}
        />
      </div>
    </Panel>
  );
}

export function ProgrammeHours({ figures, link, colours }: { figures: ReportFigures; link: LinkTo; colours: Record<string, string> }) {
  const total = figures.programmes.reduce((sum, p) => sum + p.minutes, 0);
  if (!total) return null;
  return (
    <Panel className="report-card">
      <CardHead title="Hours Worked by Programme" hint="Hours reported on each programme and its share of all hours reported. Hours do not measure a programme’s progress." href={link({ detail: "programmes" })} label="View All" />
      <div className="panel-body">
        <BarList
          rows={figures.programmes.slice(0, 6).map((p) => ({
            key: p.programme.id,
            label: p.programme.shortName,
            colour: colours[p.programme.id],
            share: p.share,
            value: <><strong>{hours(p.minutes)}</strong>{percent(p.minutes, total)}</>,
            href: link({ detail: `programme-${p.programme.id}` }),
          }))}
        />
      </div>
    </Panel>
  );
}

const TREND_TITLE: Record<Grain, string> = { day: "Hours Worked by Day", week: "Hours Worked by Week", month: "Hours Worked by Month" };

export function HoursTrend({ figures, link, programme, today }: { figures: ReportFigures; link: LinkTo; programme: boolean; today: string }) {
  if (figures.day || !figures.now.minutes) return null;
  const column = (b: Bucket): Column => {
    const upcoming = b.from > today;
    const notes = programme || upcoming ? "" : [b.missing ? `${b.missing} missing reports` : "", b.outstanding ? `${hours(b.outstanding)} outstanding` : ""].filter(Boolean).join(", ");
    return {
      key: b.key,
      tick: tick(b.key, figures.grain),
      title: bucketTitle(b, figures.grain),
      upcoming,
      values: upcoming || (!b.minutes && b.missing) ? null : programme ? [b.minutes] : [b.regular, b.overtime],
      empty: "Not Reported",
      standard: programme ? undefined : b.expected || undefined,
      note: notes || undefined,
      href: upcoming ? undefined : link({ detail: `hours-${b.from}-${b.to}` }),
    };
  };
  return (
    <Panel className="report-card">
      <CardHead title={TREND_TITLE[figures.grain]} hint={programme ? "Hours reported on the chosen programme." : "Regular hours and overtime reported, against the scheduled hours of the staff in view, less leave."} href={link({ detail: "hours" })} />
      <div className="panel-body">
        <ColumnChart
          columns={figures.chart.map(column)}
          series={programme ? [{ name: "Hours Worked", colour: "var(--accent)" }] : [{ name: "Regular Hours", colour: "var(--accent)" }, { name: "Overtime", colour: "var(--warn)" }]}
          format={hours}
          axis={hourAxis}
          unit={60}
          label={TREND_TITLE[figures.grain]}
        />
      </div>
    </Panel>
  );
}

/** A single day has no trend: who the hours came from instead. */
export function DayHours({ input, date, link }: { input: Input; date: string; link: LinkTo }) {
  const people = input.people.map((p) => ({ ...p, jobTitle: "", departmentId: p.departmentId ?? null, avatarUrl: null }));
  const rows = overviewRows(people, input.records, date, input.schedule, input.programmeId ?? "", input.leave, input.today)
    .sort((a, b) => b.minutes - a.minutes || a.person.fullName.localeCompare(b.person.fullName));
  if (!rows.some((r) => r.minutes)) return null;
  const top = Math.max(...rows.map((r) => Math.max(r.minutes, r.reporting.expected)), 1);
  return (
    <Panel className="report-card">
      <CardHead title="Hours Worked by Staff Member" />
      <div className="panel-body">
        <BarList
          rows={rows.map((r) => ({
            key: r.person.id,
            label: r.person.fullName,
            share: r.minutes / top,
            value: r.minutes ? <strong>{hours(r.minutes)}</strong> : r.status === "leave" ? "On Leave" : !r.reporting.expected ? "Non-working day" : date < input.today ? "Not Reported" : "Awaiting Report",
            href: link({ person: r.person.id }),
          }))}
        />
      </div>
    </Panel>
  );
}

export function ActivityStatus({ figures, link }: { figures: ReportFigures; link: LinkTo }) {
  const { now } = figures;
  const total = now.completed + now.inProgress + now.blocked;
  if (!total) return null;
  const parts = (["completed", "in_progress", "blocked"] as const)
    .map((key, i) => ({ key, series: STATUS_SERIES[i], count: [now.completed, now.inProgress, now.blocked][i] }))
    .filter((p) => p.count);
  return (
    <Panel className="report-card">
      <CardHead title="Activity Status" hint="Reported activities by status. A status describes one activity, not the progress of a programme or a person’s performance." href={link({ detail: "activities" })} label="View Records" />
      <div className="panel-body status-card">
        <StatusBar counts={now} label="Activity Status" />
        <ul className="status-inline">
          {parts.map((p) => (
            <li key={p.key}>
              <Link href={link({ detail: `status-${p.key}` })} scroll={false}>
                <i style={{ background: p.series.colour }} aria-hidden="true" />
                {p.series.name} <strong className="num">{p.count}</strong> <span className="muted num">{percent(p.count, total)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
}

/** The ways into the detail, each with its one figure. Those with nothing to show are left out. */
export function FurtherAnalysis({ figures, link, programme }: { figures: ReportFigures; link: LinkTo; programme: boolean }) {
  const { now, before, reporting, projection } = figures;
  const entries = [
    { detail: "staff", label: "Staff Contributions", value: `${figures.people.length} staff` },
    now.activities ? { detail: "activities", label: "Activity Records", value: now.activities.toLocaleString("en-GB") } : null,
    reporting?.expected ? { detail: "coverage", label: "Reporting Details", value: `${reporting.received} of ${reporting.expected} reports` } : null,
    now.overtime ? { detail: "overtime", label: "Overtime Analysis", value: hours(now.overtime) } : null,
    figures.leave.length ? { detail: "leave", label: "Leave Analysis", value: `${figures.leave.length} staff` } : null,
    { detail: "forecast", label: "Forecast Working Hours", value: projection.available ? `${monthName(figures.month)}: about ${hours(Math.round(projection.projected / 60) * 60)}` : "No estimate yet" },
    !programme && before.minutes ? { detail: "history", label: "Historical Comparison", value: figures.comparable ? "With the earlier period" : "Periods not like for like" } : null,
  ].filter((e) => e !== null);
  return (
    <section className="further" aria-labelledby="further-heading">
      <h2 id="further-heading">Further Analysis</h2>
      <ul>
        {entries.map((e) => (
          <li key={e.detail}>
            <Link href={link({ detail: e.detail })} scroll={false}>
              <span><strong>{e.label}</strong><span>{e.value}</span></span>
              <ChevronRight size={16} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Dates named in a table cell, shortened where there are many. */
export const dateList = (dates: string[], limit = 4) => `${dates.slice(0, limit).map(shortDate).join(", ")}${dates.length > limit ? ` and ${dates.length - limit} more` : ""}`;
