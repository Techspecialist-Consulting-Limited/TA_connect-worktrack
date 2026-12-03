import type { Metadata } from "next";
import { Brand } from "@/components/Brand";
import { BarList, StatusBar } from "@/components/analytics/Charts";
import { share } from "@/components/analytics/parts";
import "@/components/analytics/analytics.css";
import { OVERSEERS } from "@/lib/auth/roles";
import { requirePage } from "@/lib/auth/session";
import { longDate } from "@/lib/dates";
import { hours, mediumDate, percent, shortDate } from "@/lib/format";
import { one, type Query } from "@/lib/params";
import { programmeColours } from "@/lib/programme-colours";
import { trend } from "@/lib/reporting/analytics";
import { datesIn } from "@/lib/reporting/period";
import { readSections, reportFigures, SECTIONS, summaryLines, type Section } from "@/lib/reporting/report";
import { loadScope, matchingRecords } from "@/lib/reporting/scope";
import { LOCATION_LABELS, STATUS_LABELS } from "@/lib/work-log";
import { PrintActions } from "./PrintActions";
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
  const sections = readSections(one(query, "sections"), figures.teams.length > 0);
  const has = (key: Section) => sections.includes(key);
  const colours = programmeColours(scope.programmes);
  const { now } = figures;
  const programme = Boolean(scope.programmeId);
  const names = new Map(scope.staff.map((p) => [p.id, p.fullName]));
  const staffName = scope.staff.find((p) => p.id === scope.staffId)?.fullName;
  const programmeName = scope.programmes.find((p) => p.id === scope.programmeId)?.name;
  const scopeName = scope.team ? `Team: ${scope.team.name}` : "Whole Organisation";
  const records = has("records") ? matchingRecords(scope).sort((a, b) => a.workDate.localeCompare(b.workDate) || (names.get(a.userId) ?? "").localeCompare(names.get(b.userId) ?? "")) : [];
  const days = datesIn(figures.trendRange).length;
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
        <div><dt>Reporting Period</dt><dd>{mediumDate(scope.range.from)} to {mediumDate(scope.range.to)}</dd></div>
        <div><dt>Scope</dt><dd>{scopeName}</dd></div>
        <div><dt>Staff Member</dt><dd>{staffName ?? "All Staff"}</dd></div>
        <div><dt>Programme</dt><dd>{programmeName ?? "All Programmes"}</dd></div>
        <div><dt>Compared With</dt><dd>{mediumDate(scope.earlier.from)} to {mediumDate(scope.earlier.to)}</dd></div>
        <div><dt>Generated</dt><dd>{longDate(scope.today)}, {viewer.fullName}</dd></div>
      </dl>

      {has("summary") ? (
        <section>
          {title("summary")}
          <dl className="report-doc-summary">
            {summaryLines(figures).map((line) => <div key={line.label}><dt>{line.label}</dt><dd>{line.value}</dd></div>)}
          </dl>
        </section>
      ) : null}

      {has("metrics") ? (
        <section>
          {title("metrics")}
          <div className="report-doc-metrics">
            {[
              ["Reporting Coverage", share(now.dayCoverage)],
              ["Total Hours Worked", hours(now.minutes)],
              ["Outstanding Hours", now.unreported === null ? "N/A" : hours(now.unreported)],
              ["Work Entries", String(now.activities)],
              ["Overtime Hours", now.overtime === null ? "N/A" : hours(now.overtime)],
              ["Leave Hours", now.leave === null ? "N/A" : hours(now.leave)],
            ].map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}
          </div>
          <p className="report-doc-note">Outstanding Hours are worked out for each person and working day before being added up; leave and days still to come are excluded. Reporting Coverage reflects reporting only, not attendance.</p>
        </section>
      ) : null}

      {has("coverage") && !programme ? (
        <section>
          {title("coverage")}
          <table>
            <thead><tr><th>Staff Member</th><th className="right">Expected Days</th><th className="right">Days Reported</th><th className="right">No Work Report</th><th className="right">Outstanding Hours</th><th className="right">Leave Days</th><th className="right">Coverage</th></tr></thead>
            <tbody>
              {[...figures.people].sort((a, b) => b.missingDates.length - a.missingDates.length || a.person.fullName.localeCompare(b.person.fullName)).map((p) => (
                <tr key={p.person.id}><td>{p.person.fullName}</td><td className="right">{p.scheduledDays}</td><td className="right">{p.reportedScheduledDays}</td><td className="right">{p.missingDates.length}</td><td className="right">{hours(p.unreported)}</td><td className="right">{p.leaveDays}</td><td className="right">{p.scheduledDays ? share(p.reportedScheduledDays / p.scheduledDays) : "N/A"}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {has("hours") ? (
        <section>
          {title("hours")}
          <table>
            <thead><tr><th>{days <= 62 ? "Date" : "Week"}</th><th className="right">Hours Worked</th>{programme ? null : <><th className="right">Regular Hours</th><th className="right">Overtime Hours</th><th className="right">Scheduled Hours</th></>}<th className="right">Work Entries</th></tr></thead>
            <tbody>
              {trend(scope.input, figures.trendRange, days <= 62 ? "day" : "week").map((b) => (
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
            <thead><tr><th>Team</th><th>Supervisor</th><th className="right">Members</th><th className="right">Hours Worked</th><th className="right">Average per Member</th><th className="right">Reporting Coverage</th><th className="right">Outstanding Hours</th><th className="right">Overtime Hours</th><th className="right">Blocked</th></tr></thead>
            <tbody>
              {figures.teams.map((t) => (
                <tr key={t.team.id}><td>{t.team.name}</td><td>{t.team.supervisor?.fullName ?? ""}</td><td className="right">{t.members}</td><td className="right">{hours(t.figures.minutes)}</td><td className="right">{t.averageMinutes === null ? "N/A" : hours(Math.round(t.averageMinutes))}</td><td className="right">{share(t.figures.dayCoverage)}</td><td className="right">{hours(t.figures.unreported ?? 0)}</td><td className="right">{hours(t.figures.overtime ?? 0)}</td><td className="right">{t.figures.blocked}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {has("staff") ? (
        <section>
          {title("staff")}
          <table>
            <thead><tr><th>Staff Member</th><th className="right">Hours Worked</th><th className="right">Work Entries</th><th className="right">Programmes</th><th className="right">Completed</th><th className="right">Ongoing</th><th className="right">Blocked</th><th className="right">Coverage</th></tr></thead>
            <tbody>
              {figures.people.map((p) => (
                <tr key={p.person.id}><td>{p.person.fullName}</td><td className="right">{hours(p.minutes)}</td><td className="right">{p.activities}</td><td className="right">{p.programmes.length}</td><td className="right">{p.completed}</td><td className="right">{p.inProgress}</td><td className="right">{p.blocked}</td><td className="right">{programme || !p.scheduledDays ? "N/A" : share(p.reportedScheduledDays / p.scheduledDays)}</td></tr>
              ))}
            </tbody>
          </table>
          <p className="report-doc-note">Hours worked describe reported time. They are not a measure of productivity.</p>
        </section>
      ) : null}

      {has("programmes") ? (
        <section>
          {title("programmes")}
          <BarList rows={figures.programmes.map((p) => ({ key: p.programme.id, label: p.programme.name, colour: colours[p.programme.id], share: p.share, value: <><strong>{share(p.share)}</strong> {hours(p.minutes)}</>, note: `${p.contributors} contributors, ${p.activities} work entries` }))} />
        </section>
      ) : null}

      {has("status") ? (
        <section>
          {title("status")}
          <StatusBar counts={now} label="Work Entry Status" />
          <table>
            <thead><tr><th>Status</th><th className="right">Work Entries</th><th className="right">Share</th></tr></thead>
            <tbody>
              {([["Completed", now.completed], ["Ongoing", now.inProgress], ["Blocked", now.blocked]] as const).map(([label, n]) => <tr key={label}><td>{label}</td><td className="right">{n}</td><td className="right">{percent(n, statusTotal)}</td></tr>)}
            </tbody>
          </table>
          <p className="report-doc-note">A status describes one work entry, not the progress of a programme.</p>
        </section>
      ) : null}

      {has("leave") ? (
        <section>
          {title("leave")}
          {figures.leave.length ? (
            <table>
              <thead><tr><th>Staff Member</th><th className="right">Leave Days Taken</th><th className="right">Leave Hours</th><th className="right">Scheduled Leave Days</th></tr></thead>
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
              <thead><tr><th>Blocker</th><th className="right">Work Entries</th><th className="right">Staff Affected</th><th>Reported</th></tr></thead>
              <tbody>{figures.blockers.slice(0, 15).map((g, i) => <tr key={i}><td>“{g.text}”</td><td className="right">{g.count}</td><td className="right">{g.people}</td><td>{g.from === g.to ? mediumDate(g.from) : `${mediumDate(g.from)} to ${mediumDate(g.to)}`}</td></tr>)}</tbody>
            </table>
          ) : <p>No blocked work entries in this period.</p>}
        </section>
      ) : null}

      {has("insights") ? (
        <section>
          {title("insights")}
          {figures.insights.length ? (
            <ul className="report-doc-insights">
              {figures.insights.map((i) => <li key={i.id}><strong>{i.title}</strong><span>{i.evidence}</span><em>Suggested Action: {i.followUp}</em></li>)}
            </ul>
          ) : <p>Nothing requires attention in this period.</p>}
        </section>
      ) : null}

      {has("records") ? (
        <section>
          {title("records")}
          {records.length > RECORD_LIMIT ? <p className="report-doc-note">The first {RECORD_LIMIT} of {records.length} activities. The Excel export holds every record.</p> : null}
          <table className="report-doc-records">
            <thead><tr><th>Date</th><th>Staff Member</th><th>Programme</th><th>Work Entry</th><th className="right">Hours</th><th>Status</th></tr></thead>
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
