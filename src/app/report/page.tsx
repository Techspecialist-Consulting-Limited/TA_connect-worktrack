import type { Metadata } from "next";
import { Brand } from "@/components/Brand";
import { BarList, StatusBar } from "@/components/analytics/Charts";
import { share } from "@/components/analytics/parts";
import "@/components/analytics/analytics.css";
import { OVERSEERS } from "@/lib/auth/roles";
import { requirePage } from "@/lib/auth/session";
import { longDate } from "@/lib/dates";
import { hours, mediumDate, percent, shortDate } from "@/lib/format";
import { ORGANISATION } from "@/lib/organisation";
import { one, type Query } from "@/lib/params";
import { programmeColours } from "@/lib/programme-colours";
import { trend } from "@/lib/reporting/analytics";
import { datesIn } from "@/lib/reporting/period";
import { limitations, readSections, reportFigures, SECTIONS, writtenSections, type Section } from "@/lib/reporting/report";
import { reportingRate } from "@/lib/reporting/teams";
import { loadScope, matchingRecords } from "@/lib/reporting/scope";
import { LOCATION_LABELS, STATUS_LABELS } from "@/lib/work-log";
import { PrintActions } from "./PrintActions";
import "@/components/shell/shell.css";
import "./report.css";

export const metadata: Metadata = { title: "Work Report" };

/** How many activities the PDF lists; the Excel export holds every one. */
const RECORD_LIMIT = 300;

/**
 * The report as a document for meetings: A4, the scope and filters stated at the top, then the
 * sections chosen. It reads the same figures as the screen, within what the viewer may see.
 */
export default async function ReportPage({ searchParams }: { searchParams: Promise<Query> }) {
  const viewer = await requirePage(OVERSEERS);
  const query = await searchParams;
  const scope = await loadScope(query, viewer, { period: "month" });
  const figures = reportFigures(scope);
  const sections = writtenSections(readSections(one(query, "sections"), figures.teams.length > 0), figures);
  const has = (key: Section) => sections.includes(key);
  const colours = programmeColours(scope.programmes);
  const { now } = figures;
  const programme = Boolean(scope.programmeId);
  const names = new Map(scope.staff.map((p) => [p.id, p.fullName]));
  const staffName = scope.staff.find((p) => p.id === scope.staffId)?.fullName;
  const programmeName = scope.programmes.find((p) => p.id === scope.programmeId)?.name;
  const scopeName = scope.team ? `Team: ${scope.team.name}` : "Whole Organisation";
  const records = has("records") ? matchingRecords(scope).sort((a, b) => a.workDate.localeCompare(b.workDate) || (names.get(a.userId) ?? "").localeCompare(names.get(b.userId) ?? "")) : [];
  const days = datesIn(scope.shown).length;
  const notes = limitations(figures, scope.range, scope.today);
  const cutOff = scope.range.to < scope.today ? scope.range.to : scope.today;
  const statusTotal = now.completed + now.inProgress + now.blocked;
  const title = (key: Section) => <h2>{SECTIONS[key]}</h2>;

  return (
    <article className="report-doc">
      <PrintActions />
      <header className="report-doc-head">
        <Brand />
        <div>
          <h1>Work Report{scope.team ? `: ${scope.team.name}` : ""}</h1>
          <p>{scope.label}</p>
        </div>
      </header>
      <dl className="report-doc-scope">
        <div><dt>Organisation</dt><dd>{ORGANISATION.name}</dd></div>
        <div><dt>Reporting Period</dt><dd>{mediumDate(scope.range.from)} to {mediumDate(scope.range.to)}</dd></div>
        <div><dt>Scope</dt><dd>{scopeName}</dd></div>
        <div><dt>Staff Member</dt><dd>{staffName ?? "All Staff"}</dd></div>
        <div><dt>Programme</dt><dd>{programmeName ?? "All Programmes"}</dd></div>
        <div><dt>Records Up To</dt><dd>{mediumDate(cutOff)}</dd></div>
        <div><dt>Generated</dt><dd>{longDate(scope.today)}, {viewer.fullName}</dd></div>
      </dl>

      {notes.length ? <ul className="report-doc-note">{notes.map((note) => <li key={note}>{note}</li>)}</ul> : null}

      {has("metrics") ? (
        <section>
          {title("metrics")}
          <div className="report-doc-metrics">
            {[
              ["Reports Received", figures.reporting ? `${figures.reporting.received} of ${figures.reporting.expected}` : "N/A"],
              ["Hours Worked", hours(now.minutes)],
              ["Outstanding Hours", now.unreported === null ? "N/A" : hours(now.unreported)],
              ["Activities", String(now.activities)],
              ["Overtime", now.overtime === null ? "N/A" : hours(now.overtime)],
              ["Leave", now.leave === null ? "N/A" : hours(now.leave)],
            ].map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}
          </div>
          <p className="report-doc-note">Outstanding Hours are worked out for each person and working day before being added up; leave and days still to come are excluded. Reports Received reflects reporting only, not attendance.</p>
        </section>
      ) : null}

      {has("attention") ? (
        <section>
          {title("attention")}
          <ul className="report-doc-insights">{figures.attention.map((a) => <li key={a.id}><strong>{a.title}</strong><span>{a.text}</span></li>)}</ul>
        </section>
      ) : null}

      {has("insights") ? (
        <section>
          {title("insights")}
          {figures.insights.length ? (
            <ul className="report-doc-insights">{figures.insights.map((i) => <li key={i.id}><strong>{i.title}</strong><span>{i.text}</span></li>)}</ul>
          ) : <p>No change in this period is large and well enough reported to record.</p>}
        </section>
      ) : null}

      {has("coverage") ? (
        <section>
          {title("coverage")}
          <table>
            <thead><tr><th>Staff Member</th><th className="right">Expected Reports</th><th className="right">Reports Received</th><th className="right">Missing Reports</th><th className="right">Leave Days</th></tr></thead>
            <tbody>
              {figures.people.map((p) => (
                <tr key={p.person.id}><td>{p.person.fullName}</td><td className="right">{p.scheduledDays}</td><td className="right">{p.reportedScheduledDays}</td><td className="right">{p.missingDates.length}</td><td className="right">{p.leaveDays}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {has("outstanding") && !programme ? (
        <section>
          {title("outstanding")}
          <table>
            <thead><tr><th>Staff Member</th><th>Dates</th><th className="right">Outstanding Hours</th></tr></thead>
            <tbody>
              {figures.people.filter((p) => p.unreported).map((p) => (
                <tr key={p.person.id}><td>{p.person.fullName}</td><td>{p.shortDays.map((d) => `${shortDate(d.date)} (${hours(d.minutes)})`).join(", ")}</td><td className="right">{hours(p.unreported)}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {has("overtime") && !programme ? (
        <section>
          {title("overtime")}
          <table>
            <thead><tr><th>Staff Member</th><th>Dates</th><th className="right">Overtime</th></tr></thead>
            <tbody>
              {figures.people.filter((p) => p.overtime).map((p) => (
                <tr key={p.person.id}><td>{p.person.fullName}</td><td>{p.overtimeDays.map((d) => `${shortDate(d.date)} (${hours(d.minutes)})`).join(", ")}</td><td className="right">{hours(p.overtime)}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {has("hours") ? (
        <section>
          {title("hours")}
          <table>
            <thead><tr><th>{days <= 62 ? "Date" : "Week"}</th><th className="right">Hours Worked</th>{programme ? null : <><th className="right">Regular Hours</th><th className="right">Overtime</th><th className="right">Expected Hours</th></>}<th className="right">Activities</th></tr></thead>
            <tbody>
              {trend(scope.input, scope.shown, days <= 62 ? "day" : "week").map((b) => (
                <tr key={b.key}><td>{b.from === b.to ? shortDate(b.from) : `${mediumDate(b.from)} to ${mediumDate(b.to)}`}</td><td className="right">{hours(b.minutes)}</td>{programme ? null : <><td className="right">{hours(b.regular)}</td><td className="right">{hours(b.overtime)}</td><td className="right">{hours(b.expected)}</td></>}<td className="right">{b.activities}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {has("teams") && figures.teams.length ? (
        <section>
          {title("teams")}
          <table>
            <thead><tr><th>Team</th><th>Supervisor</th><th className="right">Staff</th><th className="right">Hours Worked</th><th className="right">Average per Staff Member</th><th className="right">Reports Received</th><th className="right">Reporting Rate</th><th className="right">Outstanding Hours</th><th className="right">Overtime</th><th className="right">Blocked</th></tr></thead>
            <tbody>
              {figures.teams.map((t) => (
                <tr key={t.team.id}><td>{t.team.name}</td><td>{t.team.supervisor?.fullName ?? ""}</td><td className="right">{t.members}</td><td className="right">{hours(t.figures.minutes)}</td><td className="right">{t.averageMinutes === null ? "N/A" : hours(Math.round(t.averageMinutes))}</td><td className="right">{t.reporting ? `${t.reporting.received} of ${t.reporting.expected}` : "N/A"}</td><td className="right">{share(reportingRate(t))}</td><td className="right">{hours(t.figures.unreported ?? 0)}</td><td className="right">{hours(t.figures.overtime ?? 0)}</td><td className="right">{t.figures.blocked}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {has("staff") ? (
        <section>
          {title("staff")}
          <table>
            <thead><tr><th>Staff Member</th><th className="right">Hours Worked</th><th className="right">Days Reported</th><th className="right">Outstanding Hours</th><th className="right">Activities</th><th className="right">Completed</th><th className="right">Ongoing</th><th className="right">Blocked</th></tr></thead>
            <tbody>
              {figures.people.map((p) => (
                <tr key={p.person.id}><td>{p.person.fullName}</td><td className="right">{hours(p.minutes)}</td><td className="right">{programme ? "N/A" : `${p.reportedScheduledDays} of ${p.scheduledDays}`}</td><td className="right">{programme ? "N/A" : hours(p.unreported)}</td><td className="right">{p.activities}</td><td className="right">{p.completed}</td><td className="right">{p.inProgress}</td><td className="right">{p.blocked}</td></tr>
              ))}
            </tbody>
          </table>
          <p className="report-doc-note">Hours worked describe reported time. They are not a measure of productivity.</p>
        </section>
      ) : null}

      {has("programmes") ? (
        <section>
          {title("programmes")}
          <BarList rows={figures.programmes.map((p) => ({ key: p.programme.id, label: p.programme.name, colour: colours[p.programme.id], share: p.share, value: <><strong>{share(p.share)}</strong> {hours(p.minutes)}</>, note: `${p.contributors} staff, ${p.activities} activities` }))} />
        </section>
      ) : null}

      {has("status") ? (
        <section>
          {title("status")}
          <StatusBar counts={now} label="Activity Status" />
          <table>
            <thead><tr><th>Status</th><th className="right">Activities</th><th className="right">Share</th></tr></thead>
            <tbody>
              {([["Completed", now.completed], ["Ongoing", now.inProgress], ["Blocked", now.blocked]] as const).map(([label, n]) => <tr key={label}><td>{label}</td><td className="right">{n}</td><td className="right">{percent(n, statusTotal)}</td></tr>)}
            </tbody>
          </table>
          <p className="report-doc-note">A status describes one activity, not the progress of a programme.</p>
        </section>
      ) : null}

      {has("leave") ? (
        <section>
          {title("leave")}
          {figures.leave.length ? (
            <table>
              <thead><tr><th>Staff Member</th><th className="right">Leave Days Taken</th><th className="right">Leave</th><th className="right">Scheduled Leave Days</th></tr></thead>
              <tbody>{figures.leave.map((l) => <tr key={l.person.id}><td>{l.person.fullName}</td><td className="right">{l.days}</td><td className="right">{hours(l.minutes)}</td><td className="right">{l.upcomingDays}</td></tr>)}</tbody>
            </table>
          ) : <p>No leave recorded in this period.</p>}
        </section>
      ) : null}

      {has("challenges") ? (
        <section>
          {title("challenges")}
          {figures.blockers.length ? (
            <table>
              <thead><tr><th>Blocker</th><th className="right">Activities</th><th className="right">Staff Affected</th><th>Reported</th></tr></thead>
              <tbody>{figures.blockers.slice(0, 15).map((g, i) => <tr key={i}><td>“{g.text}”</td><td className="right">{g.count}</td><td className="right">{g.people}</td><td>{g.from === g.to ? mediumDate(g.from) : `${mediumDate(g.from)} to ${mediumDate(g.to)}`}</td></tr>)}</tbody>
            </table>
          ) : <p>No blocked activities in this period.</p>}
        </section>
      ) : null}

      {has("records") ? (
        <section>
          {title("records")}
          {records.length > RECORD_LIMIT ? <p className="report-doc-note">The first {RECORD_LIMIT} of {records.length} activities. The Excel export holds every record.</p> : null}
          <table className="report-doc-records">
            <thead><tr><th>Date</th><th>Staff Member</th><th>Programme</th><th>Activity</th><th className="right">Hours</th><th>Status</th></tr></thead>
            <tbody>
              {records.slice(0, RECORD_LIMIT).map((r) => (
                <tr key={r.id}><td>{shortDate(r.workDate)}</td><td>{names.get(r.userId)}</td><td>{r.programme}</td><td><strong>{r.title}</strong><span>{r.description}</span>{r.blocker ? <span>Blocker: {r.blocker}</span> : null}{r.location ? <span>{LOCATION_LABELS[r.location]}</span> : null}</td><td className="right">{hours(r.durationMinutes)}</td><td>{STATUS_LABELS[r.status]}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}
      <footer className="report-doc-foot">Generated {longDate(scope.today)} from work reports in WorkTrack.</footer>
    </article>
  );
}
