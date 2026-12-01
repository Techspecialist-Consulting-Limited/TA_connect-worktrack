import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { hours, hoursValue, percent, plural, shortDate } from "@/lib/format";
import { defaultGrain, personFigures, programmeFigures, selected, trend, type PersonFigures } from "@/lib/reporting/analytics";
import type { Scope } from "@/lib/reporting/scope";
import { programmeColours } from "@/lib/programme-colours";
import { EmptyState, MetricCard, Metrics, Panel } from "../ui/Page";
import { SortHeading } from "../ui/SortHeading";
import { Pill, StatusPill } from "../ui/StatusPill";
import { BarList, ColumnChart, Sparkline } from "./Charts";
import type { LinkTo } from "./links";
import { hourAxis, timeColumns } from "./parts";

const COLUMNS: { key: string; label: string; value: (p: PersonFigures) => number | string }[] = [
  { key: "name", label: "Staff member", value: (p) => p.person.fullName },
  { key: "days", label: "Days reported", value: (p) => (p.scheduledDays ? p.reportedScheduledDays / p.scheduledDays : -1) },
  { key: "missing", label: "Missing", value: (p) => p.missingDates.length },
  { key: "activities", label: "Activities", value: (p) => p.activities },
  { key: "hours", label: "Hours", value: (p) => p.minutes },
  { key: "overtime", label: "Overtime", value: (p) => p.overtime },
  { key: "blocked", label: "Blocked", value: (p) => p.blocked },
  { key: "outcomes", label: "Outcomes", value: (p) => p.outcomes },
];

export function StaffView({ scope, link, sort, descending }: { scope: Scope; link: LinkTo; sort: string; descending: boolean }) {
  const { input, range } = scope;
  // Unless another column is chosen, those with the most missing reports come first.
  const chosen = COLUMNS.find((c) => c.key === sort);
  const column = chosen ?? COLUMNS.find((c) => c.key === (input.programmeId ? "name" : "missing"))!;
  const down = chosen ? descending : column.key === "missing";
  const rows = personFigures(input, range).sort((a, b) => {
    const x = column.value(a);
    const y = column.value(b);
    const order = typeof x === "string" ? x.localeCompare(String(y)) : x - Number(y);
    return (down ? -order : order) || a.person.fullName.localeCompare(b.person.fullName);
  });
  const timed = !input.programmeId;
  const one = scope.staffId && rows.length === 1 ? rows[0] : null;
  if (one) return <OnePerson scope={scope} link={link} figures={one} />;

  // A small line of weekly hours, where the period covers more than one week.
  const weekly = new Map(rows.map((p) => [p.person.id, trend({ ...input, people: [p.person] }, range, "week").map((b) => b.minutes)]));
  const weeks = weekly.values().next().value?.length ?? 0;

  return (
    <Panel title="Staff contributions" note="Hours show reported effort. They are not a measure of performance.">
      <div className="table-wrap">
        <table className="data staff-table">
          <thead>
            <tr>
              {COLUMNS.map((c, index) => {
                const active = c.key === column.key;
                // Numbers sort largest first when first chosen; names A to Z.
                const next = active ? !down : c.key !== "name";
                return (
                  <SortHeading key={c.key} right={index > 1} href={link({ sort: c.key, dir: next ? "desc" : "asc" })} direction={active ? (down ? "descending" : "ascending") : null}>
                    {c.label}
                  </SortHeading>
                );
              })}
              {weeks > 1 ? <th scope="col">Weekly hours</th> : null}
              <th scope="col">Programmes</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.person.id}>
                <th scope="row">
                  <Link className="person-name" href={link({ staff: p.person.id, view: "staff" })}>{p.person.fullName}</Link>
                  <div className="person-role">{p.person.department}</div>
                </th>
                <td>
                  {timed && p.scheduledDays ? (
                    <span className="cell-meter">
                      <span className="num">{p.reportedScheduledDays} of {p.scheduledDays}</span>
                      <span className="meter" aria-hidden="true"><i style={{ width: `${(p.reportedScheduledDays / p.scheduledDays) * 100}%` }} /></span>
                    </span>
                  ) : <span className="num">{p.daysWithRecords}</span>}
                </td>
                <td className="right">{!timed ? "N/A" : p.missingDates.length >= 3 ? <Pill tone="warn">{p.missingDates.length}</Pill> : p.missingDates.length}</td>
                <td className="right"><Link className="link" href={link({ staff: p.person.id, view: "records" })}>{p.activities}</Link></td>
                <td className="right"><strong>{p.minutes ? hours(p.minutes) : "0h"}</strong></td>
                <td className="right">{timed ? hours(p.overtime) : "N/A"}</td>
                <td className="right">{p.blocked ? <Link className="link" href={link({ staff: p.person.id, view: "records", status: "blocked" })}>{p.blocked}</Link> : 0}</td>
                <td className="right">{p.outcomes}</td>
                {weeks > 1 ? <td><Sparkline values={weekly.get(p.person.id)!} label={`Weekly hours, ${p.person.fullName}`} /></td> : null}
                <td className="programmes-cell">{p.programmes.join(", ") || <span className="muted">No records</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="panel-note">Days reported and missing days count completed working days. A missing report does not show absence.</p>
    </Panel>
  );
}

function OnePerson({ scope, link, figures }: { scope: Scope; link: LinkTo; figures: PersonFigures }) {
  const { input, range, earlier } = scope;
  const grain = defaultGrain(range);
  const records = selected(input, range);
  const programmes = programmeFigures(input, range, earlier).filter((p) => p.minutes);
  const colours = programmeColours(scope.programmes);
  const timed = !input.programmeId;
  const notes = [
    ...records.filter((r) => r.status === "blocked").slice(0, 6).map((r) => ({ id: r.id, record: r, text: r.blocker, kind: "blocker" as const })),
    ...records.filter((r) => r.outcome).slice(0, 8).map((r) => ({ id: `o-${r.id}`, record: r, text: r.outcome, kind: "outcome" as const })),
  ];
  return (
    <>
      <div className="subject">
        <Link className="back-link" href={link({ staff: null, sort: null, dir: null })}><ArrowLeft size={15} aria-hidden="true" /> All staff</Link>
        <h2>{figures.person.fullName}</h2>
        <p>{figures.person.department}</p>
      </div>
      <Metrics columns={5}>
        <MetricCard tone="accent" label="Reporting consistency" value={timed ? percent(figures.reportedScheduledDays, figures.scheduledDays) : "N/A"} meter={timed && figures.scheduledDays ? figures.reportedScheduledDays / figures.scheduledDays : null} note={timed ? `${figures.reportedScheduledDays} of ${figures.scheduledDays} working days` : "Not shown for one programme"} />
        <MetricCard label="Activities" value={figures.activities} note={plural(figures.daysWithRecords, "day") + " with records"} />
        <MetricCard label="Recorded hours" value={hoursValue(figures.minutes)} unit="h" />
        <MetricCard label="Overtime" value={timed ? hoursValue(figures.overtime) : "N/A"} unit="h" />
        <MetricCard tone={figures.blocked ? "warn" : undefined} label="Blocked activities" value={figures.blocked} />
      </Metrics>
      {timed && figures.missingDates.length ? (
        <Panel title="Working days without a record" note="This does not show whether the person was at work.">
          <ul className="panel-body date-chips">{figures.missingDates.map((d) => <li key={d}><Link className="chip" href={`/overview?date=${d}&staff=${figures.person.id}`}>{shortDate(d)}</Link></li>)}</ul>
        </Panel>
      ) : null}
      <Panel title="Blockers and outcomes">
        {notes.length ? (
          <ul className="note-grid">
            {notes.map((note) => (
              <li key={note.id}>
                <span className="note-meta">{note.kind === "blocker" ? <StatusPill status="blocked" /> : <Pill tone="neutral">Outcome</Pill>} {shortDate(note.record.workDate)}</span>
                <p>{note.text}</p>
                <p className="muted small">{note.record.title}</p>
              </li>
            ))}
          </ul>
        ) : <EmptyState title="None recorded in this period" />}
      </Panel>
      <div className="grid-2 grid-wide-left">
        <Panel title="Recorded hours over time">
          <div className="panel-body">
            {figures.minutes ? <ColumnChart label="Recorded hours over time" columns={timeColumns(trend(input, range, grain), grain, link)} series={[{ name: "Recorded hours", colour: "var(--accent)" }]} format={hourAxis} unit={60} /> : <EmptyState title="No work recorded in this period" />}
          </div>
        </Panel>
        <Panel title="Programmes worked on">
          <div className="panel-body">
            <BarList rows={programmes.map((p) => ({ key: p.programme.id, label: p.programme.shortName, colour: colours[p.programme.id], share: p.share, value: <><strong>{percent(p.minutes, figures.minutes)}</strong> {hours(p.minutes)}</>, href: link({ view: "records", programme: p.programme.id }) }))} />
          </div>
        </Panel>
      </div>
    </>
  );
}
