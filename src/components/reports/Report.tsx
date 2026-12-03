/**
 * The shared report: the same cards for a supervisor's team, a team opened by an executive, and
 * the whole organisation. Each card answers one question at a glance; its detail opens in a
 * window over the page ("detail" in the address), so the page itself stays short.
 */
import { CalendarClock, ChartPie, ChevronRight, ClockAlert, OctagonAlert } from "lucide-react";
import Link from "next/link";
import { hours, hoursValue, mediumDate, monthName, percent, plural } from "@/lib/format";
import { COMPARISONS, type Comparison as Metric } from "@/lib/reporting/teams";
import type { ReportFigures } from "@/lib/reporting/report";
import type { Grain } from "@/lib/reporting/analytics";
import { BarList, ColumnChart, StatusBar, STATUS_SERIES, type Column } from "../analytics/Charts";
import { bucketTitle, Comparison, hourAxis, share } from "../analytics/parts";
import { InfoTip } from "../ui/InfoTip";
import { MetricCard, Metrics, Panel } from "../ui/Page";
import { CompareSelect } from "./CompareSelect";
import { StaffContributions } from "./StaffContributions";
import "./reports.css";

export type LinkTo = (changes: Record<string, string | null>) => string;

const tick = (key: string, grain: Grain) => (grain === "month" ? monthName(key).slice(0, 3) : grain === "week" ? mediumDate(key).replace(/ \d{4}$/, "") : String(Number(key.slice(8))));

/** Where each kind of insight's records are: the detail that shows them. */
export function insightDetail(id: string, programmeId?: string): string {
  if (id.startsWith("gaps")) return "coverage";
  if (id.startsWith("blocker")) return "challenges";
  if (id.startsWith("overtime")) return "overtime";
  return programmeId ? `programme-${programmeId}` : "programmes";
}

const INSIGHT_ICON = { Reporting: CalendarClock, Blocker: OctagonAlert, "Programme effort": ChartPie, Overtime: ClockAlert } as const;

function CardHead({ title, hint, href, label = "View Details" }: { title: string; hint?: string; href?: string; label?: string }) {
  return (
    <div className="panel-head">
      <div><h2>{title}{hint ? <InfoTip label={title}>{hint}</InfoTip> : null}</h2></div>
      {href ? <Link className="card-link" href={href} scroll={false}>{label}<ChevronRight size={15} aria-hidden="true" /></Link> : null}
    </div>
  );
}

/** The six figures that lead every report, each with the earlier period beside it. */
export function ReportMetrics({ figures, link, includesToday, programme }: { figures: ReportFigures; link: LinkTo; includesToday: boolean; programme: boolean }) {
  const { now, before } = figures;
  const na = programme ? "Not applicable to a programme filter" : undefined;
  return (
    <Metrics columns={6} className="report-metrics">
      <MetricCard
        tone="accent"
        label="Reporting Coverage"
        href={link({ detail: "coverage" })}
        hint="Working days with a work report, as a share of the scheduled working days of the staff in view. Leave, weekends and days still to come are not counted. Worked out over every person-day together, not as an average of percentages."
        value={now.dayCoverage === null ? "N/A" : `${Math.round(now.dayCoverage * 100)}%`}
        note={na ?? (now.scheduledDays ? <>{now.scheduledDays - (now.missingReports ?? 0)} of {plural(now.scheduledDays ?? 0, "working day")}<br /><Comparison now={now.dayCoverage} before={before.dayCoverage} kind="points" /></> : "No completed working days yet")}
      />
      <MetricCard
        label="Total Hours Worked"
        href={link({ detail: "hours" })}
        hint="All hours in work reports for the period. Leave is never counted as hours worked."
        value={hoursValue(now.minutes)}
        unit="h"
        note={<><span>Staff Reporting: {now.staffWithRecords} of {now.staff}</span><br /><Comparison now={now.minutes} before={before.minutes} /></>}
      />
      <MetricCard
        tone={now.unreported ? "warn" : undefined}
        label="Outstanding Hours"
        href={link({ detail: "coverage" })}
        hint="Scheduled hours not yet covered by work reports, worked out for each person and each working day, then added up. Extra hours on one day never cancel a gap on another. Leave and days still to come are excluded."
        value={now.unreported === null ? "N/A" : hoursValue(now.unreported)}
        unit="h"
        note={na ?? (<>{includesToday ? "Up to yesterday. Today not included" : `${plural(now.missingReports ?? 0, "day")} with no work report`}<br /><Comparison now={now.unreported} before={before.unreported} /></>)}
      />
      <MetricCard
        label="Work Entries"
        href={link({ detail: "activities" })}
        hint="Work entries reported in the period. A status describes one work entry, not the progress of a programme."
        value={now.activities.toLocaleString("en-GB")}
        note={<><span>Completed: {now.completed}. Blocked: {now.blocked}</span><br /><Comparison now={now.activities} before={before.activities} /></>}
      />
      <MetricCard
        label="Overtime Hours"
        href={link({ detail: "overtime" })}
        hint="Hours worked beyond each person’s scheduled day, worked out day by day. A reporting figure, not a pay entitlement."
        value={now.overtime === null ? "N/A" : hoursValue(now.overtime)}
        unit="h"
        note={na ?? (<>{now.overtimeShare === null ? "No hours worked" : `${share(now.overtimeShare)} of hours worked`}<br /><Comparison now={now.overtime} before={before.overtime} /></>)}
      />
      <MetricCard
        label="Leave Hours"
        href={link({ detail: "leave" })}
        hint="Scheduled hours covered by recorded leave on days already over. Leave is excluded from outstanding hours and reporting coverage."
        value={now.leave === null ? "N/A" : hoursValue(now.leave)}
        unit="h"
        note={na ?? `Leave Days: ${now.leaveDays ?? 0}`}
      />
    </Metrics>
  );
}

/** Teams side by side on one measure, chosen from a list. Each team opens its report. */
export function TeamComparison({ figures, metric, link }: { figures: ReportFigures; metric: Metric; link: LinkTo }) {
  const chosen = COMPARISONS[metric];
  const rows = figures.teams
    .map((t) => ({ t, value: chosen.value(t) }))
    .sort((a, b) => (b.value ?? -1) - (a.value ?? -1) || a.t.team.name.localeCompare(b.t.team.name));
  const top = Math.max(...rows.map((r) => r.value ?? 0), chosen.unit === "percent" ? 1 : 0);
  const show = (v: number | null) => (v === null ? "N/A" : chosen.unit === "hours" ? hours(v) : chosen.unit === "percent" ? share(v) : v.toLocaleString("en-GB"));
  return (
    <Panel
      className="report-card team-comparison span-2"
      title={<>Team Comparison<InfoTip label="Team Comparison">Teams differ in size. Average Hours per Team Member and Reporting Coverage allow a fair comparison; totals grow with the number of people.</InfoTip></>}
      actions={<CompareSelect value={metric} />}
    >
      <div className="panel-body">
        <BarList
          wide
          rows={rows.map(({ t, value }) => ({
            key: t.team.id,
            label: t.team.name,
            share: value === null || !top ? null : value / top,
            value: <strong>{show(value)}</strong>,
            note: `Team Members: ${t.members}${t.team.supervisor ? `. Supervisor: ${t.team.supervisor.fullName}` : ""}`,
            href: link({ report: t.team.id }),
          }))}
          empty="No teams in view"
        />
      </div>
    </Panel>
  );
}

const INSIGHT_KIND = { Reporting: "Reporting", Blocker: "Blocked Work", "Programme effort": "Programme Effort", Overtime: "Overtime" } as const;

/** Up to four observations from fixed rules, as cards under the figures. Each opens its evidence. */
export function ReportInsights({ figures, link, title }: { figures: ReportFigures; link: LinkTo; title: string }) {
  const items = figures.insights.slice(0, 4);
  const sameRange = figures.insightRange.from === figures.trendRange.from;
  return (
    <section className="insight-section" aria-labelledby="insight-heading">
      <div className="insight-head">
        <h2 id="insight-heading">{title}</h2>
        {sameRange ? null : <span className="muted small">Past 4 weeks</span>}
      </div>
      {items.length ? (
        <ul className="insight-cards">
          {items.map((item) => {
            const Icon = INSIGHT_ICON[item.category];
            const tone = item.category === "Blocker" ? "blocked" : item.category === "Reporting" ? "warn" : "plain";
            return (
              <li key={item.id}>
                <Link className={`insight-card insight-${tone}`} href={link({ attention: item.id })} scroll={false}>
                  <span className="insight-kind"><span className={`attention-icon attention-${tone}`}><Icon size={16} aria-hidden="true" /></span>{INSIGHT_KIND[item.category]}</span>
                  <strong className="insight-title">{item.title}</strong>
                  <span className="insight-evidence">{item.evidence}</span>
                  <span className="insight-more">View Evidence<ChevronRight size={15} aria-hidden="true" /></span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="insight-none">Nothing requires attention in this period.</p>
      )}
    </section>
  );
}

/**
 * The analytical cards under Requires Attention: who did the work and where it went first, then
 * the team comparison (when given), reporting and challenges, the hours trend, and workload last.
 */
export function ReportCards({ figures, link, colours, programme, comparison, members }: { figures: ReportFigures; link: LinkTo; colours: Record<string, string>; programme: boolean; comparison?: React.ReactNode;
  /** In a team's report: its members, on a switch that shares the Staff Contributions card. */
  members?: { content: React.ReactNode; showing: boolean };
}) {
  const { now, hours: buckets, grain, programmes, people, blockers, projection } = figures;
  const columns: Column[] = buckets.map((b) => ({
    key: b.key,
    tick: tick(b.key, grain),
    title: bucketTitle(b, grain),
    values: programme ? [b.minutes] : [b.regular, b.overtime],
    standard: programme ? undefined : b.expected || undefined,
    href: link({ detail: `hours-${b.from}-${b.to}` }),
  }));
  const total = programmes.reduce((sum, p) => sum + p.minutes, 0);
  const overtimePeople = people.filter((p) => p.overtime).sort((a, b) => b.overtime - a.overtime).slice(0, 5);
  const most = Math.max(...overtimePeople.map((p) => p.overtime), 1);
  const statusTotal = now.completed + now.inProgress + now.blocked;

  return (
    <div className="report-grid">
      {members ? (
        <Panel className="report-card span-2">
          <div className="panel-head">
            <h2 className="sr-only">{members.showing ? "Team Members" : "Staff Contributions"}</h2>
            <nav className="toggle card-switch" aria-label="Show">
              <Link href={link({ show: null })} scroll={false} aria-current={members.showing ? undefined : "true"}>Staff Contributions</Link>
              <Link href={link({ show: "members" })} scroll={false} aria-current={members.showing ? "true" : undefined}>Team Members</Link>
            </nav>
            {members.showing ? null : <Link className="card-link" href={link({ detail: "staff" })} scroll={false}>View All<ChevronRight size={15} aria-hidden="true" /></Link>}
          </div>
          {members.showing ? members.content : <StaffContributions people={people.slice(0, 8)} link={link} programme={programme} />}
        </Panel>
      ) : (
        <Panel className="report-card span-2">
          <CardHead title="Staff Contributions" hint="Work reported by each team member. Hours worked describe reported time; they are not a measure of productivity." href={link({ detail: "staff" })} label="View All" />
          <StaffContributions people={people.slice(0, 8)} link={link} programme={programme} />
        </Panel>
      )}

      <Panel className="report-card">
        <CardHead title="Programme Allocation" hint="Hours worked on each programme as a share of all hours worked in the period. Contributors are the staff who reported work on it." href={link({ detail: "programmes" })} label="View All" />
        <div className="panel-body">
          <BarList
            rows={programmes.slice(0, 6).map((p) => ({
              key: p.programme.id,
              label: p.programme.shortName,
              colour: colours[p.programme.id],
              share: p.share,
              value: <><strong>{percent(p.minutes, total)}</strong> {hours(p.minutes)}</>,
              note: plural(p.contributors, "contributor"),
              href: link({ detail: `programme-${p.programme.id}` }),
            }))}
          />
        </div>
      </Panel>

      <Panel className="report-card">
        <CardHead title="Work Entry Status" hint="Reported work entries by status. A status describes one work entry, not the progress or success of a programme." href={link({ detail: "activities" })} label="View Work Entries" />
        <div className="panel-body status-card">
          <StatusBar counts={now} label="Work Entry Status" />
          <ul className="status-rows">
            {STATUS_SERIES.map((s, i) => {
              const key = (["completed", "in_progress", "blocked"] as const)[i];
              const count = [now.completed, now.inProgress, now.blocked][i];
              return (
                <li key={key}>
                  <Link href={link({ detail: `status-${key}` })} scroll={false}>
                    <i style={{ background: s.colour }} aria-hidden="true" />
                    <span>{s.name}</span>
                    <strong className="num">{count}</strong>
                    <span className="muted num">{percent(count, statusTotal)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </Panel>

      {comparison}

      <Panel className="report-card">
        <CardHead title="Reporting Coverage" hint="Scheduled working days with a work report. Leave and days still to come are excluded. This reflects reporting only, not attendance." href={link({ detail: "coverage" })} />
        <div className="panel-body">
          {programme ? <p className="muted">Not applicable to a programme filter: a programme has no scheduled hours of its own.</p> : (
            <dl className="fact-list">
              <div><dt>Expected Reporting Days</dt><dd className="num">{now.scheduledDays ?? 0}</dd></div>
              <div><dt>Days With Work Reports</dt><dd className="num">{(now.scheduledDays ?? 0) - (now.missingReports ?? 0)}</dd></div>
              <div><dt>No Work Report</dt><dd className="num">{now.missingReports ?? 0}</dd></div>
              <div><dt>Outstanding Hours</dt><dd className="num">{hours(now.unreported ?? 0)}</dd></div>
              <div><dt>Leave Days Excluded</dt><dd className="num">{now.leaveDays ?? 0}</dd></div>
            </dl>
          )}
        </div>
      </Panel>

      <Panel className="report-card">
        <CardHead title="Work Challenges" hint="Blockers reported on work entries, grouped where the same wording recurs. Causes are not inferred." href={link({ detail: "challenges" })} label="View Work Entries" />
        <div className="panel-body">
          {blockers.length ? (
            <ul className="challenge-list">
              {blockers.slice(0, 3).map((group, i) => (
                <li key={i}>
                  <Link href={link({ detail: `challenge-${i}` })} scroll={false}>
                    <span className="challenge-text">“{group.text}”</span>
                    <span className="muted small">{plural(group.count, "work entry", "work entries")}, {plural(group.people, "staff member")}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="muted">No blocked work entries in this period.</p>}
        </div>
      </Panel>

      <Panel className="report-card span-2">
        <CardHead title="Work Hours Trend" hint={programme ? "Hours worked on the chosen programme." : "Hours worked each day (or week), split into regular and overtime hours, against the scheduled hours of the staff in view, less leave."} href={link({ detail: "hours" })} />
        <div className="panel-body">
          <ColumnChart
            columns={columns}
            series={programme ? [{ name: "Hours Worked", colour: "var(--accent)" }] : [{ name: "Regular Hours", colour: "var(--accent)" }, { name: "Overtime Hours", colour: "var(--warn)" }]}
            format={hours}
            axis={hourAxis}
            unit={60}
            label="Work Hours Trend"
          />
        </div>
      </Panel>

      <Panel className="report-card">
        <CardHead title="Overtime and Workload" hint="Hours beyond each person’s scheduled day. A sustained pattern may point to workload pressure; it does not measure productivity." href={link({ detail: "overtime" })} />
        <div className="panel-body">
          {programme ? <p className="muted">Not applicable to a programme filter.</p> : overtimePeople.length ? (
            <BarList
              rows={overtimePeople.map((p) => ({
                key: p.person.id,
                label: p.person.fullName,
                share: p.overtime / most,
                value: <strong>{hours(p.overtime)}</strong>,
                href: link({ person: p.person.id }),
              }))}
            />
          ) : <p className="muted">No overtime hours in this period.</p>}
        </div>
      </Panel>

      <Panel className="report-card">
        <CardHead title="Workload Forecast" hint="An estimate for the current month: hours worked so far, plus the average of completed working days for each working day still to come, less recorded future leave. Not a guaranteed outcome." href={link({ detail: "forecast" })} />
        <div className="panel-body">
          {projection.available ? (
            <dl className="fact-list">
              <div><dt>Hours Worked So Far</dt><dd className="num">{hours(projection.actual)}</dd></div>
              <div><dt>Projected Hours, {monthName(figures.month)}</dt><dd className="num">{hours(Math.round(projection.projected))} <span className="estimate">Estimate</span></dd></div>
              {projection.overtimeProjected !== null ? <div><dt>Projected Overtime Hours</dt><dd className="num">{hours(Math.round(projection.overtimeProjected))} <span className="estimate">Estimate</span></dd></div> : null}
              <div><dt>Available Capacity, Rest of Month</dt><dd className="num">{hours(figures.capacity)}</dd></div>
            </dl>
          ) : (
            <p className="muted">
              Insufficient data for a reliable estimate of {monthName(figures.month)}.{" "}
              {projection.reason === "days" ? `At least five completed working days are needed${projection.availableFrom ? `, from ${mediumDate(projection.availableFrom)}` : ""}.` : projection.reason === "coverage" ? "Reporting Coverage this month is below 60%." : ""}
            </p>
          )}
        </div>
      </Panel>
    </div>
  );
}
