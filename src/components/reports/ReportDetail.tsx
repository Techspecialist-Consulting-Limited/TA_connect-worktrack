/**
 * The window behind each report card: the breakdown of one figure, down to the activities and
 * their files. Every list here is the same records the card counted, so they reconcile.
 */
import Link from "next/link";
import { withAttachments } from "@/lib/data/records";
import { datesIn } from "@/lib/reporting/period";
import { hours, mediumDate, monthName, percent, plural, shortDate } from "@/lib/format";
import { selected, trend, type Input } from "@/lib/reporting/analytics";
import type { ReportFigures } from "@/lib/reporting/report";
import type { LeavePeriod } from "@/lib/leave";
import { STATUS_LABELS, STATUSES, type Activity } from "@/lib/work-log";
import { BarList } from "../analytics/Charts";
import { share } from "../analytics/parts";
import { ClickRow } from "../ui/ClickRow";
import { Layer } from "../ui/Layer";
import { EmptyState, MetricCard, Metrics, Panel } from "../ui/Page";
import { ActivityList } from "../work/ActivityList";
import type { LinkTo } from "./Report";
import { StaffContributions } from "./StaffContributions";

/** How many activities a window lists before pointing to the export. */
const LIMIT = 150;

const DETAIL = /^(hours|coverage|activities|programmes|staff|challenges|overtime|leave|forecast)$|^(status)-(completed|in_progress|blocked)$|^(programme)-([0-9a-f-]{36})$|^(challenge)-(\d+)$|^(hours)-(\d{4}-\d{2}-\d{2})-(\d{4}-\d{2}-\d{2})$/;
export const isDetail = (value: string) => DETAIL.test(value);

export async function ReportDetail({ detail, figures, input, range, label, link, colours, names, leavePeriods, back, closeAll }: {
  detail: string;
  figures: ReportFigures;
  input: Input;
  range: { from: string; to: string };
  /** The period, in words. */
  label: string;
  link: LinkTo;
  colours: Record<string, string>;
  names: Map<string, string>;
  leavePeriods: LeavePeriod[];
  back?: string;
  closeAll?: string[];
}) {
  const records = selected(input, range);
  const programme = Boolean(input.programmeId);
  const frame = (title: string, children: React.ReactNode, size: "drill" | "wide" = "wide") => (
    <Layer close={["detail"]} closeAll={closeAll} back={back} size={size} title={title} subtitle={label}>{children}</Layer>
  );
  const list = async (items: Activity[], empty = "No work entries in this selection") => {
    const sorted = [...items].sort((a, b) => b.workDate.localeCompare(a.workDate) || (names.get(a.userId) ?? "").localeCompare(names.get(b.userId) ?? ""));
    const shown = await withAttachments(sorted.slice(0, LIMIT));
    if (!shown.length) return <EmptyState title={empty} />;
    return (
      <>
        {sorted.length > LIMIT ? <p className="muted small">Showing the latest {LIMIT} of {sorted.length} activities. Generate a report for the full list.</p> : null}
        <ActivityList activities={shown} colours={colours} headings context={Object.fromEntries(shown.map((a) => [a.id, `${shortDate(a.workDate)}, ${names.get(a.userId) ?? ""}`]))} />
      </>
    );
  };

  const bucket = /^hours-(\d{4}-\d{2}-\d{2})-(\d{4}-\d{2}-\d{2})$/.exec(detail);
  if (bucket) {
    const [, from, to] = bucket;
    const items = records.filter((r) => r.workDate >= from && r.workDate <= to);
    const minutes = items.reduce((sum, r) => sum + r.durationMinutes, 0);
    return frame(from === to ? `Daily Work Summary, ${mediumDate(from)}` : `Work Summary, ${mediumDate(from)} to ${mediumDate(to)}`, (
      <>
        <Metrics columns={3} className="metrics-compact">
          <MetricCard label="Hours Worked" value={hours(minutes)} />
          <MetricCard label="Work Entries" value={items.length} />
          <MetricCard label="Staff Reporting" value={new Set(items.map((r) => r.userId)).size} />
        </Metrics>
        {await list(items)}
      </>
    ));
  }

  if (detail === "hours") {
    const days = datesIn(figures.trendRange).length;
    const buckets = trend(input, figures.trendRange, days <= 62 ? "day" : "week");
    return frame("Work Hours Breakdown", (
      <div className="table-wrap">
        <table className="data data-compact">
          <thead><tr><th scope="col">{days <= 62 ? "Date" : "Week"}</th><th scope="col" className="right">Hours Worked</th>{programme ? null : <><th scope="col" className="right">Regular Hours</th><th scope="col" className="right">Overtime Hours</th><th scope="col" className="right">Scheduled Hours</th></>}<th scope="col" className="right">Work Entries</th></tr></thead>
          <tbody>
            {buckets.map((b) => (
              <ClickRow key={b.key} href={link({ detail: `hours-${b.from}-${b.to}` })}>
                <th scope="row"><Link href={link({ detail: `hours-${b.from}-${b.to}` })} scroll={false}>{b.from === b.to ? shortDate(b.from) : `${mediumDate(b.from)} to ${mediumDate(b.to)}`}</Link></th>
                <td className="right num">{hours(b.minutes)}</td>
                {programme ? null : <><td className="right num">{hours(b.regular)}</td><td className="right num">{hours(b.overtime)}</td><td className="right num muted">{b.expected ? hours(b.expected) : "N/A"}</td></>}
                <td className="right num">{b.activities}</td>
              </ClickRow>
            ))}
          </tbody>
          <tfoot><tr><th scope="row">Total</th><td className="right num">{hours(buckets.reduce((s, b) => s + b.minutes, 0))}</td>{programme ? null : <><td className="right num">{hours(buckets.reduce((s, b) => s + b.regular, 0))}</td><td className="right num">{hours(buckets.reduce((s, b) => s + b.overtime, 0))}</td><td className="right num muted">{hours(buckets.reduce((s, b) => s + b.expected, 0))}</td></>}<td className="right num">{buckets.reduce((s, b) => s + b.activities, 0)}</td></tr></tfoot>
        </table>
      </div>
    ));
  }

  if (detail === "coverage") {
    const rows = [...figures.people].sort((a, b) => b.missingDates.length - a.missingDates.length || b.unreported - a.unreported || a.person.fullName.localeCompare(b.person.fullName));
    return frame("Reporting Coverage", programme ? <p className="muted">Not applicable to a programme filter.</p> : (
      <>
        <p className="muted small">Completed working days only. Leave and days still to come are excluded. This reflects reporting only, not attendance.</p>
        <div className="table-wrap">
          <table className="data data-compact">
            <thead><tr><th scope="col">Staff Member</th><th scope="col" className="right">Expected Days</th><th scope="col" className="right">Days Reported</th><th scope="col">No Work Report</th><th scope="col" className="right">Outstanding Hours</th><th scope="col" className="right">Leave Days</th><th scope="col" className="right">Coverage</th></tr></thead>
            <tbody>
              {rows.map((p) => (
                <ClickRow key={p.person.id} href={link({ person: p.person.id })}>
                  <th scope="row"><Link href={link({ person: p.person.id })} scroll={false} className="person-name">{p.person.fullName}</Link></th>
                  <td className="right num">{p.scheduledDays}</td>
                  <td className="right num">{p.reportedScheduledDays}</td>
                  <td className={p.missingDates.length ? "is-gap" : "muted"}>{p.missingDates.length ? `${p.missingDates.length}: ${p.missingDates.slice(0, 4).map(shortDate).join(", ")}${p.missingDates.length > 4 ? " and more" : ""}` : "None"}</td>
                  <td className="right num">{hours(p.unreported)}</td>
                  <td className="right num">{p.leaveDays || <span className="muted">0</span>}</td>
                  <td className="right num">{p.scheduledDays ? share(p.reportedScheduledDays / p.scheduledDays) : "N/A"}</td>
                </ClickRow>
              ))}
            </tbody>
          </table>
        </div>
      </>
    ));
  }

  const status = /^status-(.+)$/.exec(detail)?.[1];
  if (detail === "activities" || status) {
    const items = status ? records.filter((r) => r.status === status) : records;
    return frame(status ? `${STATUS_LABELS[status as keyof typeof STATUS_LABELS]} Work Entries` : "Work Entries", (
      <>
        <nav className="toggle detail-tabs" aria-label="Work Entry Status">
          <Link href={link({ detail: "activities" })} scroll={false} replace aria-current={!status ? "true" : undefined}>All ({records.length})</Link>
          {STATUSES.map((s) => <Link key={s} href={link({ detail: `status-${s}` })} scroll={false} replace aria-current={status === s ? "true" : undefined}>{STATUS_LABELS[s]} ({records.filter((r) => r.status === s).length})</Link>)}
        </nav>
        {await list(items)}
      </>
    ));
  }

  if (detail === "programmes") {
    return frame("Programme Allocation", (
      <div className="table-wrap">
        <table className="data data-compact">
          <thead><tr><th scope="col">Programme</th><th scope="col" className="right">Hours Worked</th><th scope="col" className="right">Share</th><th scope="col" className="right">Previous Period</th><th scope="col" className="right">Contributors</th><th scope="col" className="right">Work Entries</th><th scope="col" className="right">Completed</th><th scope="col" className="right">Blocked</th></tr></thead>
          <tbody>
            {figures.programmes.map((p) => (
              <ClickRow key={p.programme.id} href={link({ detail: `programme-${p.programme.id}` })}>
                <th scope="row"><Link href={link({ detail: `programme-${p.programme.id}` })} scroll={false}><i className="dot" style={{ background: colours[p.programme.id] }} aria-hidden="true" /> {p.programme.name}</Link></th>
                <td className="right num">{hours(p.minutes)}</td>
                <td className="right num">{share(p.share)}</td>
                <td className="right num muted">{hours(p.minutesBefore)}</td>
                <td className="right num">{p.contributors}</td>
                <td className="right num">{p.activities}</td>
                <td className="right num">{p.completed}</td>
                <td className="right num">{p.blocked}</td>
              </ClickRow>
            ))}
          </tbody>
        </table>
      </div>
    ));
  }

  const programmeId = /^programme-(.+)$/.exec(detail)?.[1];
  if (programmeId) {
    const row = figures.programmes.find((p) => p.programme.id === programmeId);
    const items = records.filter((r) => r.programmeId === programmeId);
    const byPerson = [...new Set(items.map((r) => r.userId))]
      .map((id) => ({ id, minutes: items.filter((r) => r.userId === id).reduce((s, r) => s + r.durationMinutes, 0) }))
      .sort((a, b) => b.minutes - a.minutes);
    const most = Math.max(...byPerson.map((p) => p.minutes), 1);
    return frame(row?.programme.name ?? "Programme", (
      <>
        <Metrics columns={4} className="metrics-compact">
          <MetricCard label="Hours Worked" value={hours(row?.minutes ?? 0)} note={row ? `${share(row.share)} of hours worked` : undefined} />
          <MetricCard label="Contributors" value={byPerson.length} />
          <MetricCard label="Work Entries" value={items.length} />
          <MetricCard label="Blocked Work Entries" value={row?.blocked ?? 0} />
        </Metrics>
        <Panel title="Staff Contributions">
          <div className="panel-body">
            <BarList rows={byPerson.map((p) => ({ key: p.id, label: names.get(p.id) ?? "", share: p.minutes / most, colour: colours[programmeId], value: <strong>{hours(p.minutes)}</strong>, href: link({ person: p.id }) }))} />
          </div>
        </Panel>
        <Panel title="Work Entries">
          <div className="panel-body">{await list(items)}</div>
        </Panel>
      </>
    ));
  }

  if (detail === "staff") {
    return frame("Staff Contributions", <StaffContributions people={figures.people} link={link} programme={programme} />);
  }

  const challenge = /^challenge-(\d+)$/.exec(detail);
  if (detail === "challenges" || challenge) {
    const group = challenge ? figures.blockers[Number(challenge[1])] : undefined;
    const blocked = records.filter((r) => r.status === "blocked");
    return frame(group ? "Work Challenge" : "Work Challenges", (
      <>
        {group ? (
          <p className="challenge-quote">“{group.text}”<span className="muted small"> {plural(group.count, "work entry", "work entries")}, {plural(group.people, "staff member")}, {group.from === group.to ? mediumDate(group.from) : `${mediumDate(group.from)} to ${mediumDate(group.to)}`}</span></p>
        ) : figures.blockers.length ? (
          <ul className="challenge-list">
            {figures.blockers.map((g, i) => (
              <li key={i}>
                <Link href={link({ detail: `challenge-${i}` })} scroll={false}>
                  <span className="challenge-text">“{g.text}”</span>
                  <span className="muted small">{plural(g.count, "work entry", "work entries")}, {plural(g.people, "staff member")}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
        {await list(group ? group.records : blocked, "No blocked work entries in this period")}
      </>
    ));
  }

  if (detail === "overtime") {
    const rows = figures.people.filter((p) => p.overtime).sort((a, b) => b.overtime - a.overtime);
    return frame("Overtime and Workload", programme ? <p className="muted">Not applicable to a programme filter.</p> : rows.length ? (
      <div className="table-wrap">
        <table className="data data-compact">
          <thead><tr><th scope="col">Staff Member</th><th scope="col" className="right">Hours Worked</th><th scope="col" className="right">Regular Hours</th><th scope="col" className="right">Overtime Hours</th><th scope="col" className="right">Share of Hours</th></tr></thead>
          <tbody>
            {rows.map((p) => (
              <ClickRow key={p.person.id} href={link({ person: p.person.id })}>
                <th scope="row"><Link href={link({ person: p.person.id })} scroll={false} className="person-name">{p.person.fullName}</Link></th>
                <td className="right num">{hours(p.minutes)}</td>
                <td className="right num">{hours(p.regular)}</td>
                <td className="right num"><strong>{hours(p.overtime)}</strong></td>
                <td className="right num">{percent(p.overtime, p.minutes)}</td>
              </ClickRow>
            ))}
          </tbody>
        </table>
      </div>
    ) : <EmptyState title="No overtime hours in this period" />);
  }

  if (detail === "leave") {
    const ids = new Set(input.people.map((p) => p.id));
    const periods = leavePeriods.filter((l) => ids.has(l.userId) && l.startDate <= range.to && l.endDate >= range.from).sort((a, b) => a.startDate.localeCompare(b.startDate));
    return frame("Leave Summary", periods.length ? (
      <>
        <p className="muted small">Leave Hours count days already over. Leave still to come is shown but not counted as taken.</p>
        <div className="table-wrap">
          <table className="data data-compact">
            <thead><tr><th scope="col">Staff Member</th><th scope="col">Start Date</th><th scope="col">End Date</th><th scope="col" className="right">Leave Days Taken</th><th scope="col" className="right">Leave Hours</th><th scope="col" className="right">Scheduled Leave Days</th></tr></thead>
            <tbody>
              {figures.leave.map((row) => {
                const mine = periods.filter((l) => l.userId === row.person.id);
                return (
                  <ClickRow key={row.person.id} href={link({ person: row.person.id })}>
                    <th scope="row"><Link href={link({ person: row.person.id })} scroll={false} className="person-name">{row.person.fullName}</Link></th>
                    <td>{mine.map((l) => mediumDate(l.startDate)).join(", ")}</td>
                    <td>{mine.map((l) => mediumDate(l.endDate)).join(", ")}</td>
                    <td className="right num">{row.days}</td>
                    <td className="right num">{hours(row.minutes)}</td>
                    <td className="right num">{row.upcomingDays || <span className="muted">0</span>}</td>
                  </ClickRow>
                );
              })}
            </tbody>
          </table>
        </div>
      </>
    ) : <EmptyState title="No leave recorded in this period" />);
  }

  if (detail === "forecast") {
    const p = figures.projection;
    return frame(`Workload Forecast, ${monthName(figures.month)}`, (
      <>
        {p.available ? (
          <Metrics columns={4} className="metrics-compact">
            <MetricCard label="Hours Worked So Far" value={hours(p.actual)} />
            <MetricCard label="Projected Hours Worked" value={hours(Math.round(p.projected))} note="Estimate" />
            <MetricCard label="Projected Overtime Hours" value={p.overtimeProjected === null ? "N/A" : hours(Math.round(p.overtimeProjected))} note="Estimate" />
            <MetricCard label="Available Capacity" value={hours(figures.capacity)} note="Scheduled hours still to come, less recorded leave" />
          </Metrics>
        ) : <EmptyState title="Insufficient data for a reliable estimate" />}
        <dl className="fact-list">
          <div><dt>Completed Working Days</dt><dd className="num">{p.completedDays}</dd></div>
          <div><dt>Working Days Remaining</dt><dd className="num">{p.remainingDays}</dd></div>
          {"dailyRate" in p && p.available ? <div><dt>Average Hours per Completed Working Day</dt><dd className="num">{hours(Math.round(p.dailyRate))}</dd></div> : null}
          {"coverage" in p && p.coverage !== undefined && p.coverage !== null ? <div><dt>Reporting Coverage This Month</dt><dd className="num">{share(p.coverage)}</dd></div> : null}
        </dl>
        <p className="muted small">Method: hours worked so far, plus the average of completed working days for each working day still to come, adjusted for recorded future leave. Shown only after five completed working days with Reporting Coverage of at least 60%. An estimate, not a guaranteed outcome.</p>
      </>
    ), "drill");
  }

  return null;
}
