import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { hours, hoursValue, mediumDate, percent, plural, shortDate } from "@/lib/format";
import { blockerGroups, defaultGrain, programmeFigures, selected, trend } from "@/lib/reporting/analytics";
import type { Scope } from "@/lib/reporting/scope";
import { programmeColours } from "@/lib/programme-colours";
import { EmptyState, MetricCard, Metrics, Panel } from "../ui/Page";
import { BarList, ColumnChart, Legend, StatusBar, STATUS_SERIES } from "./Charts";
import type { LinkTo } from "./links";
import { Comparison, hourAxis, timeColumns } from "./parts";

export function ProgrammesView({ scope, link }: { scope: Scope; link: LinkTo }) {
  const { input, range, earlier } = scope;
  const rows = programmeFigures(input, range, earlier);
  const colours = programmeColours(scope.programmes);
  const total = rows.reduce((sum, r) => sum + r.minutes, 0);
  const chosen = input.programmeId ? input.programmes.find((p) => p.id === input.programmeId) : undefined;
  const records = selected(input, range);
  const names = new Map(input.people.map((p) => [p.id, p.fullName]));
  const contributors = input.people
    .map((person) => {
      const mine = records.filter((r) => r.userId === person.id);
      return { person, minutes: mine.reduce((s, r) => s + r.durationMinutes, 0), activities: mine.length, blocked: mine.filter((r) => r.status === "blocked").length };
    })
    .filter((c) => c.activities)
    .sort((a, b) => a.person.fullName.localeCompare(b.person.fullName));
  const most = Math.max(...contributors.map((c) => c.minutes), 1);
  const blockers = blockerGroups(records).slice(0, 8);
  const grain = defaultGrain(range);
  const compared = `Compared with ${mediumDate(earlier.from)} to ${mediumDate(earlier.to)}`;

  const table = (
    <Panel title={chosen ? "Programme figures" : "All programme figures"} note={compared}>
      {rows.length ? (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th scope="col">Programme</th><th scope="col" className="right">Hours</th>{chosen ? null : <th scope="col" className="right">Share</th>}
                <th scope="col" className="right">Change in hours</th><th scope="col" className="right">People</th><th scope="col" className="right">Activities</th>
                <th scope="col" className="right">Completed</th><th scope="col" className="right">In progress</th><th scope="col" className="right">Blocked</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.programme.id}>
                  <th scope="row">
                    <span className="programme-name"><i className="dot" style={{ background: colours[row.programme.id] }} aria-hidden="true" /><Link className="person-name" href={link({ programme: row.programme.id })}>{row.programme.shortName}</Link></span>
                  </th>
                  <td className="right"><Link className="link" href={link({ view: "records", programme: row.programme.id })}>{hours(row.minutes)}</Link></td>
                  {chosen ? null : <td className="right">{percent(row.minutes, total, 1)}</td>}
                  <td className="right">{row.change === null ? "N/A" : `${row.change > 0 ? "+" : ""}${(row.change * 100).toFixed(0)}%`}</td>
                  <td className="right">{row.contributors}</td><td className="right">{row.activities}</td>
                  <td className="right">{row.completed}</td><td className="right">{row.inProgress}</td><td className="right">{row.blocked}</td>
                </tr>
              ))}
            </tbody>
            {chosen ? null : (
              <tfoot><tr><th scope="row">All programmes</th><td className="right">{hours(total)}</td><td className="right">{total ? "100%" : "N/A"}</td><td colSpan={6} /></tr></tfoot>
            )}
          </table>
        </div>
      ) : <EmptyState title="No work recorded in this period" />}
      <p className="panel-note">These figures describe reported effort. They do not measure clinical impact, grant compliance or programme completion.</p>
    </Panel>
  );

  if (!chosen) {
    return (
      <>
        <div className="grid-2">
          <Panel title="Effort by programme" note="Share of recorded hours. The mark shows the earlier period.">
            <div className="panel-body">
              <BarList
                rows={rows.map((row) => ({
                  key: row.programme.id,
                  label: row.programme.shortName,
                  colour: colours[row.programme.id],
                  share: row.share,
                  before: row.shareBefore,
                  value: <><strong>{percent(row.minutes, total)}</strong> {hours(row.minutes)}</>,
                  note: <><Comparison now={row.minutes} before={row.minutesBefore} /><span>{plural(row.contributors, "person", "people")}</span></>,
                  href: link({ programme: row.programme.id }),
                }))}
              />
            </div>
          </Panel>
          <Panel title="Activity status by programme" note="How each programme’s activity records stand">
            <div className="panel-body">
              <Legend series={STATUS_SERIES} />
              <ul className="status-rows">
                {rows.filter((r) => r.activities).map((row) => (
                  <li key={row.programme.id}>
                    <span className="bars-label"><i className="dot" style={{ background: colours[row.programme.id] }} aria-hidden="true" />{row.programme.shortName}</span>
                    <span className="bars-value num">{plural(row.activities, "activity", "activities")}</span>
                    <StatusBar counts={row} label={row.programme.shortName} />
                    <span className="bars-note num">{row.completed} completed, {row.inProgress} in progress, {row.blocked} blocked</span>
                  </li>
                ))}
              </ul>
              {records.length ? null : <p className="bars-empty">No records in this period</p>}
            </div>
          </Panel>
        </div>
        {table}
      </>
    );
  }

  const row = rows.find((r) => r.programme.id === chosen.id);
  return (
    <>
      <div className="subject">
        <Link className="back-link" href={link({ programme: null })}><ArrowLeft size={15} aria-hidden="true" /> All programmes</Link>
        <h2><i className="dot" style={{ background: colours[chosen.id] }} aria-hidden="true" />{chosen.name}</h2>
      </div>
      <Metrics columns={4}>
        <MetricCard tone="accent" label="Recorded hours" value={hoursValue(row?.minutes ?? 0)} unit="h" note={<Comparison now={row?.minutes ?? 0} before={row?.minutesBefore ?? 0} />} />
        <MetricCard label="Contributors" value={contributors.length} note="People with a record for it" />
        <MetricCard label="Activities" value={records.length} note="Activity records" />
        <MetricCard tone={row?.blocked ? "warn" : undefined} label="Blocked activities" value={row?.blocked ?? 0} />
      </Metrics>
      <div className="grid-2">
        <Panel title="Reported blockers" note="Grouped only where the wording is the same">
          {blockers.length ? (
            <ul className="notes scroll-box">
              {blockers.map((b) => (
                <li key={b.text}>
                  <p><strong>{b.text}</strong></p>
                  <p className="muted small">{plural(b.count, "activity", "activities")}, {plural(b.people, "person", "people")}, latest {shortDate(b.to)}. <Link className="link" href={link({ view: "records", status: "blocked", q: b.text })}>Read</Link></p>
                </li>
              ))}
            </ul>
          ) : <EmptyState title="No blocked activities in this period" />}
        </Panel>
        <Panel title="Activity status" note="Share of activity records">
          <div className="panel-body">
            <BarList
              rows={([["completed", "Completed", row?.completed ?? 0, "var(--done)"], ["in_progress", "In progress", row?.inProgress ?? 0, "var(--progress)"], ["blocked", "Blocked", row?.blocked ?? 0, "var(--blocked)"]] as const).map(([status, label, count, colour]) => ({
                key: status, label, colour,
                share: records.length ? count / records.length : null,
                value: <><strong>{percent(count, records.length)}</strong> {count}</>,
                href: link({ view: "records", status }),
              }))}
            />
          </div>
        </Panel>
      </div>
      <Panel title="Recorded hours over time">
        <div className="panel-body">
          {records.length ? <ColumnChart label="Recorded hours over time" columns={timeColumns(trend(input, range, grain), grain, link)} series={[{ name: "Recorded hours", colour: "var(--accent)" }]} format={hourAxis} unit={60} /> : <EmptyState title="No work recorded in this period" />}
        </div>
      </Panel>
      <Panel title="Contributors" note={plural(contributors.length, "person", "people")}>
        {contributors.length ? (
          <div className="table-wrap scroll-box">
            <table className="data">
              <thead><tr><th scope="col">Staff member</th><th scope="col">Hours</th><th scope="col" className="right">Activities</th><th scope="col" className="right">Blocked</th></tr></thead>
              <tbody>
                {contributors.map((c) => (
                  <tr key={c.person.id}>
                    <th scope="row"><Link className="person-name" href={link({ view: "records", staff: c.person.id })}>{c.person.fullName}</Link></th>
                    <td><span className="cell-meter"><span className="num">{hours(c.minutes)}</span><span className="meter" aria-hidden="true"><i style={{ width: `${(c.minutes / most) * 100}%` }} /></span></span></td>
                    <td className="right">{c.activities}</td><td className="right">{c.blocked}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState title="No contributors in this period" />}
      </Panel>
      {table}
      <Panel title="Latest work and outcomes" actions={<Link className="link small" href={link({ view: "records" })}>All records</Link>}>
        {records.length ? (
          <ul className="note-grid">
            {records.slice(0, 9).map((r) => (
              <li key={r.id}>
                <span className="note-meta">{shortDate(r.workDate)}, {names.get(r.userId)}</span>
                <p><strong>{r.title}</strong></p>
                <p>{r.description}</p>
                {r.outcome ? <p className="small muted">Outcome: {r.outcome}</p> : null}
              </li>
            ))}
          </ul>
        ) : <EmptyState title="No records in this period" />}
      </Panel>
    </>
  );
}
