/**
 * The window behind each figure: the breakdown, down to the activities and their files. Every
 * list here is the same records the figure counted, so they reconcile.
 */
import Link from "next/link";
import { withAttachments } from "@/lib/data/records";
import { datesIn } from "@/lib/reporting/period";
import { hours, mediumDate, monthName, plural, shortDate } from "@/lib/format";
import { selected, trend } from "@/lib/reporting/analytics";
import { overviewRows } from "@/lib/reporting/overview";
import type { ReportFigures } from "@/lib/reporting/report";
import type { Scope } from "@/lib/reporting/scope";
import { STATUS_LABELS, STATUSES, type Activity } from "@/lib/work-log";
import { BarList } from "../analytics/Charts";
import { share } from "../analytics/parts";
import { ClickRow } from "../ui/ClickRow";
import { Layer } from "../ui/Layer";
import { EmptyState, MetricCard, Metrics, Panel } from "../ui/Page";
import { ActivityList } from "../work/ActivityList";
import { memberRows } from "./memberRows";
import { dateList, type LinkTo } from "./Report";
import { StaffContributions } from "./StaffContributions";

/** How many activities a window lists before pointing to the export. */
const LIMIT = 150;

const UUID = "[0-9a-f-]{36}";
const DETAIL = new RegExp(`^(hours|coverage|outstanding|activities|programmes|staff|challenges|overtime|leave|forecast|history)$|^status-(completed|in_progress|blocked)$|^programme-${UUID}$|^leave-${UUID}$|^hours-\\d{4}-\\d{2}-\\d{2}-\\d{4}-\\d{2}-\\d{2}$`);
export const isDetail = (value: string) => DETAIL.test(value);

export async function ReportDetail({ detail, scope, figures, label, link, colours, back, closeAll }: {
  detail: string;
  scope: Scope;
  figures: ReportFigures;
  /** The period, in words. */
  label: string;
  link: LinkTo;
  colours: Record<string, string>;
  back?: string;
  closeAll?: string[];
}) {
  const { input, range, today, schedule, leavePeriods } = scope;
  const names = new Map(scope.staff.map((p) => [p.id, p.fullName]));
  const records = selected(input, range);
  const programme = Boolean(input.programmeId);
  const frame = (title: string, children: React.ReactNode, size: "drill" | "wide" = "wide") => (
    <Layer close={["detail"]} closeAll={closeAll} back={back} size={size} title={title} subtitle={label}>{children}</Layer>
  );
  const noProgramme = <p className="muted">Not available for a single programme: no hours are expected by programme.</p>;
  const person = (id: string, name: string) => <Link href={link({ person: id })} scroll={false} className="person-name">{name}</Link>;
  const list = async (items: Activity[], empty = "No activities in this selection") => {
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
        {items.length ? (
          <Metrics className="metrics-compact">
            <MetricCard label="Hours Worked" value={hours(minutes)} />
            <MetricCard label="Activities" value={items.length} />
            <MetricCard label="Staff Reporting" value={new Set(items.map((r) => r.userId)).size} />
          </Metrics>
        ) : null}
        {await list(items)}
      </>
    ));
  }

  if (detail === "hours") {
    const days = datesIn(scope.shown).length;
    const buckets = trend(input, scope.shown, days <= 62 ? "day" : "week");
    const total = (value: (b: (typeof buckets)[number]) => number) => buckets.reduce((sum, b) => sum + value(b), 0);
    return frame("Hours Worked", (
      <div className="table-wrap">
        <table className="data data-compact">
          <thead><tr><th scope="col">{days <= 62 ? "Date" : "Week"}</th><th scope="col" className="right">Hours Worked</th>{programme ? null : <><th scope="col" className="right">Regular Hours</th><th scope="col" className="right">Overtime</th><th scope="col" className="right">Expected Hours</th></>}<th scope="col" className="right">Activities</th></tr></thead>
          <tbody>
            {buckets.map((b) => (
              <ClickRow key={b.key} href={link({ detail: `hours-${b.from}-${b.to}` })}>
                <th scope="row"><Link href={link({ detail: `hours-${b.from}-${b.to}` })} scroll={false}>{b.from === b.to ? shortDate(b.from) : `${mediumDate(b.from)} to ${mediumDate(b.to)}`}</Link></th>
                <td className="right num">{hours(b.minutes)}</td>
                {programme ? null : <><td className="right num">{hours(b.regular)}</td><td className="right num">{hours(b.overtime)}</td><td className="right num muted">{b.expected ? hours(b.expected) : "None"}</td></>}
                <td className="right num">{b.activities}</td>
              </ClickRow>
            ))}
          </tbody>
          <tfoot><tr><th scope="row">Total</th><td className="right num">{hours(total((b) => b.minutes))}</td>{programme ? null : <><td className="right num">{hours(total((b) => b.regular))}</td><td className="right num">{hours(total((b) => b.overtime))}</td><td className="right num muted">{hours(total((b) => b.expected))}</td></>}<td className="right num">{total((b) => b.activities)}</td></tr></tfoot>
        </table>
      </div>
    ));
  }

  if (detail === "coverage") {
    const { reporting } = figures;
    if (!reporting) return frame("Reporting Details", noProgramme);
    const cards = (
      <Metrics className="metrics-compact">
        <MetricCard label="Expected Reports" value={reporting.expected} />
        <MetricCard label="Reports Received" value={reporting.received} />
        {reporting.awaiting ? <MetricCard label="Awaiting Reports" value={reporting.awaiting} /> : null}
        {reporting.missing ? <MetricCard tone="warn" label="Missing Reports" value={reporting.missing} /> : null}
      </Metrics>
    );
    if (figures.day) {
      const people = input.people.map((p) => ({ ...p, jobTitle: "", departmentId: p.departmentId ?? null, avatarUrl: null }));
      const rows = overviewRows(people, input.records, range.from, schedule, "", input.leave, today).sort((a, b) => a.person.fullName.localeCompare(b.person.fullName));
      const state = (r: (typeof rows)[number]) => (r.reporting.state === "leave" ? "On Leave" : !r.reporting.expected ? "Non-working day" : r.activities.length ? "Received" : range.from < today ? "Missing" : "Awaiting");
      return frame("Reporting Details", (
        <>
          {cards}
          <div className="table-wrap">
            <table className="data data-compact">
              <thead><tr><th scope="col">Staff Member</th><th scope="col">Report</th><th scope="col" className="right">Hours Worked</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <ClickRow key={r.person.id} href={link({ person: r.person.id })}>
                    <th scope="row">{person(r.person.id, r.person.fullName)}</th>
                    <td className={state(r) === "Missing" ? "is-gap" : undefined}>{state(r)}</td>
                    <td className="right num">{hours(r.minutes)}</td>
                  </ClickRow>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ));
    }
    const rows = [...figures.people].sort((a, b) => b.missingDates.length - a.missingDates.length || a.person.fullName.localeCompare(b.person.fullName));
    return frame("Reporting Details", (
      <>
        {cards}
        <p className="muted small">Completed working days only. Leave is excluded. This reflects reporting, not attendance.</p>
        <div className="table-wrap">
          <table className="data data-compact">
            <thead><tr><th scope="col">Staff Member</th><th scope="col" className="right">Expected</th><th scope="col" className="right">Received</th><th scope="col">Missing Reports</th><th scope="col" className="right">Leave Days Excluded</th></tr></thead>
            <tbody>
              {rows.map((p) => (
                <ClickRow key={p.person.id} href={link({ person: p.person.id })}>
                  <th scope="row">{person(p.person.id, p.person.fullName)}</th>
                  <td className="right num">{p.scheduledDays}</td>
                  <td className="right num">{p.reportedScheduledDays}</td>
                  <td className={p.missingDates.length ? "is-gap" : "muted"}>{p.missingDates.length ? `${p.missingDates.length}: ${dateList(p.missingDates)}` : "None"}</td>
                  <td className="right num">{p.leaveDays}</td>
                </ClickRow>
              ))}
            </tbody>
          </table>
        </div>
      </>
    ));
  }

  if (detail === "outstanding") {
    if (programme) return frame("Outstanding Hours", noProgramme);
    const rows = figures.people.filter((p) => p.unreported).sort((a, b) => b.unreported - a.unreported);
    return frame("Outstanding Hours", rows.length ? (
      <div className="table-wrap">
        <table className="data data-compact">
          <thead><tr><th scope="col">Staff Member</th><th scope="col">Dates</th><th scope="col" className="right">Outstanding Hours</th></tr></thead>
          <tbody>
            {rows.map((p) => (
              <ClickRow key={p.person.id} href={link({ person: p.person.id })}>
                <th scope="row">{person(p.person.id, p.person.fullName)}</th>
                <td className="small">{p.shortDays.slice(0, 8).map((d) => `${shortDate(d.date)} (${hours(d.minutes)})`).join(", ")}{p.shortDays.length > 8 ? ` and ${p.shortDays.length - 8} more` : ""}</td>
                <td className="right num"><strong>{hours(p.unreported)}</strong></td>
              </ClickRow>
            ))}
          </tbody>
          <tfoot><tr><th scope="row">Total</th><td /><td className="right num">{hours(figures.now.unreported ?? 0)}</td></tr></tfoot>
        </table>
      </div>
    ) : <EmptyState title="No outstanding hours in this period" />);
  }

  const status = /^status-(.+)$/.exec(detail)?.[1];
  if (detail === "activities" || status) {
    const items = status ? records.filter((r) => r.status === status) : records;
    return frame("Activity Records", (
      <>
        <nav className="toggle detail-tabs" aria-label="Activity Status">
          <Link href={link({ detail: "activities" })} scroll={false} replace aria-current={!status ? "true" : undefined}>All ({records.length})</Link>
          {STATUSES.map((s) => <Link key={s} href={link({ detail: `status-${s}` })} scroll={false} replace aria-current={status === s ? "true" : undefined}>{STATUS_LABELS[s]} ({records.filter((r) => r.status === s).length})</Link>)}
        </nav>
        {await list(items)}
      </>
    ));
  }

  if (detail === "programmes") {
    return frame("Hours Worked by Programme", figures.programmes.length ? (
      <div className="table-wrap">
        <table className="data data-compact">
          <thead><tr><th scope="col">Programme</th><th scope="col" className="right">Hours Worked</th><th scope="col" className="right">Share</th><th scope="col" className="right">Staff</th><th scope="col" className="right">Activities</th><th scope="col" className="right">Blocked Work</th></tr></thead>
          <tbody>
            {figures.programmes.map((p) => (
              <ClickRow key={p.programme.id} href={link({ detail: `programme-${p.programme.id}` })}>
                <th scope="row"><Link href={link({ detail: `programme-${p.programme.id}` })} scroll={false}><i className="dot" style={{ background: colours[p.programme.id] }} aria-hidden="true" /> {p.programme.name}</Link></th>
                <td className="right num">{hours(p.minutes)}</td>
                <td className="right num">{share(p.share)}</td>
                <td className="right num">{p.contributors}</td>
                <td className="right num">{p.activities}</td>
                <td className="right num">{p.blocked}</td>
              </ClickRow>
            ))}
          </tbody>
        </table>
      </div>
    ) : <EmptyState title="No hours reported in this period" />);
  }

  const programmeId = /^programme-(.+)$/.exec(detail)?.[1];
  if (programmeId) {
    const row = figures.programmes.find((p) => p.programme.id === programmeId);
    const items = records.filter((r) => r.programmeId === programmeId);
    const minutesBy = (key: (userId: string) => string) => {
      const totals = new Map<string, number>();
      for (const r of items) totals.set(key(r.userId), (totals.get(key(r.userId)) ?? 0) + r.durationMinutes);
      return [...totals].sort((a, b) => b[1] - a[1]);
    };
    const byPerson = minutesBy((id) => id);
    const departments = new Map(input.people.map((p) => [p.id, p.department ?? "No team"]));
    const byTeam = minutesBy((id) => departments.get(id) ?? "No team");
    const bars = (rows: [string, number][], name: (key: string) => string, href?: (key: string) => string) => (
      <div className="panel-body">
        <BarList rows={rows.map(([key, minutes]) => ({ key, label: name(key), share: minutes / Math.max(rows[0][1], 1), colour: colours[programmeId], value: <strong>{hours(minutes)}</strong>, href: href?.(key) }))} />
      </div>
    );
    return frame(scope.programmes.find((p) => p.id === programmeId)?.name ?? "Programme", items.length ? (
      <>
        <Metrics className="metrics-compact">
          <MetricCard label="Hours Worked" value={hours(row?.minutes ?? 0)} />
          <MetricCard label="Staff" value={byPerson.length} />
          <MetricCard label="Activities" value={items.length} />
          {row?.blocked ? <MetricCard label="Blocked Work" value={row.blocked} /> : null}
        </Metrics>
        {byTeam.length > 1 ? <Panel title="Teams">{bars(byTeam, (key) => key)}</Panel> : null}
        <Panel title="Staff Contributions">{bars(byPerson, (id) => names.get(id) ?? "", (id) => link({ person: id }))}</Panel>
        <Panel title="Activity Records"><div className="panel-body">{await list(items)}</div></Panel>
      </>
    ) : <EmptyState title="No hours reported on this programme in this period" />);
  }

  if (detail === "staff") {
    return frame("Staff Contributions", <StaffContributions rows={memberRows(figures.people, scope.staff, leavePeriods, schedule, range, today, (id) => link({ person: id }))} programme={programme} />);
  }

  if (detail === "challenges") {
    const blocked = records.filter((r) => r.status === "blocked");
    return frame("Reported Blockers", (
      <>
        {figures.blockers.length ? (
          <ul className="challenge-list">
            {figures.blockers.map((g, i) => (
              <li key={i}>
                <span className="challenge-text">“{g.text}”</span>
                <span className="muted small">{plural(g.count, "activity", "activities")}, {g.people} staff, {g.from === g.to ? mediumDate(g.from) : `${mediumDate(g.from)} to ${mediumDate(g.to)}`}</span>
              </li>
            ))}
          </ul>
        ) : null}
        {await list(blocked, "No blocked activities in this period")}
      </>
    ));
  }

  if (detail === "overtime") {
    if (programme) return frame("Overtime Analysis", noProgramme);
    const rows = figures.people.filter((p) => p.overtime).sort((a, b) => b.overtime - a.overtime);
    return frame("Overtime Analysis", rows.length ? (
      <>
        {figures.comparable && figures.before.overtime !== null ? <p className="muted small">{hours(figures.now.overtime ?? 0)} of overtime, against {hours(figures.before.overtime)} from {mediumDate(scope.earlier.from)} to {mediumDate(scope.earlier.to)}.</p> : null}
        <div className="table-wrap">
          <table className="data data-compact">
            <thead><tr><th scope="col">Staff Member</th><th scope="col">Team</th><th scope="col">Dates</th><th scope="col" className="right">Overtime</th></tr></thead>
            <tbody>
              {rows.map((p) => (
                <ClickRow key={p.person.id} href={link({ person: p.person.id })}>
                  <th scope="row">{person(p.person.id, p.person.fullName)}</th>
                  <td>{p.person.department}</td>
                  <td className="small">{p.overtimeDays.slice(0, 6).map((d) => `${shortDate(d.date)} (${hours(d.minutes)})`).join(", ")}{p.overtimeDays.length > 6 ? ` and ${p.overtimeDays.length - 6} more` : ""}</td>
                  <td className="right num"><strong>{hours(p.overtime)}</strong></td>
                </ClickRow>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted small">Overtime is hours beyond a scheduled day. It is not by itself excessive, and is not a pay entitlement.</p>
      </>
    ) : <EmptyState title="No overtime in this period" />);
  }

  const teamLeave = /^leave-(.+)$/.exec(detail)?.[1];
  if (detail === "leave" || teamLeave) {
    const members = new Set(input.people.filter((p) => !teamLeave || p.departmentId === teamLeave).map((p) => p.id));
    const periods = leavePeriods.filter((l) => members.has(l.userId) && l.startDate <= range.to && l.endDate >= range.from);
    const rows = figures.leave.filter((r) => members.has(r.person.id));
    const team = scope.teams.find((t) => t.id === teamLeave)?.name;
    const on = periods.length ? (
      <div className="table-wrap">
        <table className="data data-compact">
          <thead><tr><th scope="col">Staff Member</th><th scope="col">Leave Dates</th><th scope="col" className="right">Days Taken</th><th scope="col" className="right">Hours Not Expected</th><th scope="col" className="right">Days Still to Come</th></tr></thead>
          <tbody>
            {[...new Set(periods.map((l) => l.userId))].map((id) => {
              const row = rows.find((r) => r.person.id === id);
              return (
                <ClickRow key={id} href={link({ person: id })}>
                  <th scope="row">{person(id, names.get(id) ?? "")}</th>
                  <td>{periods.filter((l) => l.userId === id).map((l) => (l.startDate === l.endDate ? mediumDate(l.startDate) : `${mediumDate(l.startDate)} to ${mediumDate(l.endDate)}`)).join(", ")}</td>
                  <td className="right num">{row?.days ?? 0}</td>
                  <td className="right num">{hours(row?.minutes ?? 0)}</td>
                  <td className="right num">{row?.upcomingDays ?? 0}</td>
                </ClickRow>
              );
            })}
          </tbody>
        </table>
      </div>
    ) : <EmptyState title="No leave recorded in this period" />;
    return frame(team ? `Leave: ${team}` : "Leave Analysis", on);
  }

  if (detail === "history") {
    const { now, before, comparable } = figures;
    const rows: [string, string, string][] = [
      ["Reporting Rate", share(now.dayCoverage), share(before.dayCoverage)],
      ["Hours Worked", hours(now.minutes), hours(before.minutes)],
      ["Outstanding Hours", now.unreported === null ? "N/A" : hours(now.unreported), before.unreported === null ? "N/A" : hours(before.unreported)],
      ["Overtime", now.overtime === null ? "N/A" : hours(now.overtime), before.overtime === null ? "N/A" : hours(before.overtime)],
      ["Activities", String(now.activities), String(before.activities)],
      ["Blocked Work", String(now.blocked), String(before.blocked)],
    ];
    return frame("Historical Comparison", (
      <>
        {comparable ? null : <p className="data-note"><strong>Not like for like.</strong> Reporting or expected hours differ too much between these periods to read a change from them.</p>}
        <div className="table-wrap">
          <table className="data data-compact">
            <thead><tr><th scope="col">Measure</th><th scope="col" className="right">{label}</th><th scope="col" className="right">{mediumDate(scope.earlier.from)} to {mediumDate(scope.earlier.to)}</th></tr></thead>
            <tbody>{rows.map(([name, a, b]) => <tr key={name}><th scope="row">{name}</th><td className="right num">{a}</td><td className="right num muted">{b}</td></tr>)}</tbody>
          </table>
        </div>
      </>
    ), "drill");
  }

  if (detail === "forecast") {
    const p = figures.projection;
    const why = p.available ? "" : p.reason === "days" ? `At least five completed working days are needed${p.availableFrom ? `, from ${mediumDate(p.availableFrom)}` : ""}.`
      : p.reason === "coverage" ? `Only ${"coverage" in p ? share(p.coverage ?? null) : "N/A"} of this month’s reports are in; at least 60% are needed.`
      : p.reason === "people" ? "Too few people are in view: one person’s pattern would decide the figure."
      : "This month is over.";
    return frame(`Forecast Working Hours, ${monthName(figures.month)}`, (
      <>
        {p.available ? (
          <>
            <Metrics className="metrics-compact">
              <MetricCard label="Hours Worked So Far" value={hours(p.actual)} />
              <MetricCard label="Estimated by Month End" value={hours(Math.round(p.projected / 60) * 60)} />
              {p.overtimeProjected ? <MetricCard label="Estimated Overtime" value={hours(Math.round(p.overtimeProjected / 60) * 60)} /> : null}
              <MetricCard label="Expected Hours Still to Come" value={hours(figures.capacity)} />
            </Metrics>
            <p className="muted small">An estimate of hours that will be reported if reporting continues at this month’s rate: hours so far plus the average completed working day for each working day left, less recorded leave. It says nothing about progress or output.</p>
          </>
        ) : <EmptyState title="No estimate for this selection">{why}</EmptyState>}
      </>
    ), "drill");
  }

  return null;
}
