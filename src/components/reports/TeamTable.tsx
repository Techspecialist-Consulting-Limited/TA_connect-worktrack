import { ChevronRight, Users } from "lucide-react";
import Link from "next/link";
import { hours, percent, plural } from "@/lib/format";
import { reportingRate, type TeamFigures } from "@/lib/reporting/teams";
import { ClickRow } from "../ui/ClickRow";
import { SortControl, SortHeading, type Sorting } from "../ui/SortHeading";

export type TeamSort = "name" | "reporting" | "rate" | "hours" | "outstanding";

/**
 * The organisation team by team: reports received against expected, and hours; over a week or a
 * month, outstanding hours too. Supervisor, size and leave sit under the team's name. A row
 * opens the team; the leave tag opens that team's leave.
 */
export function TeamTable({ rows, day, href, leaveHref, sorting }: {
  rows: TeamFigures[];
  /** One day rather than a week or month. */
  day: boolean;
  href: (id: string) => string;
  leaveHref: (id: string) => string;
  sorting: Record<TeamSort, Sorting>;
}) {
  return (
    <div className="table-wrap">
      <table className="data overview-table team-table">
        <thead>
          <tr>
            <SortHeading {...sorting.name}>Team</SortHeading>
            <th scope="col" aria-sort={sorting.reporting.direction ?? sorting.rate.direction ?? undefined}>
              <span className="two-sorts"><SortControl {...sorting.reporting}>Reports Received</SortControl><SortControl {...sorting.rate}>Rate</SortControl></span>
            </th>
            <SortHeading {...sorting.hours} right>Hours Worked</SortHeading>
            {day ? null : <SortHeading {...sorting.outstanding} right>Outstanding Hours</SortHeading>}
            <th scope="col"><span className="sr-only">Open</span></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((t) => {
            const link = href(t.team.id);
            const rate = reportingRate(t);
            const leave = day ? t.onLeaveOnDay : t.figures.leaveDays ?? 0;
            return (
              <ClickRow key={t.team.id} href={link}>
                <th scope="row">
                  <span className="person">
                    <span className="team-mark" aria-hidden="true"><Users size={17} /></span>
                    <span>
                      <span className="person-line">
                        <Link href={link} scroll={false} className="person-name">{t.team.name}</Link>
                        {leave ? <Link className="leave-tag" href={leaveHref(t.team.id)} scroll={false}>{day ? `${leave} on leave` : `${plural(leave, "day")} of leave`}</Link> : null}
                      </span>
                      <span className="person-role">{t.team.supervisor?.fullName ?? "No supervisor"} · {t.members} staff</span>
                    </span>
                  </span>
                </th>
                <td data-label="Reports Received">
                  {t.reporting?.expected ? (
                    <span className="coverage-cell">
                      <span className="meter" aria-hidden="true"><i style={{ width: `${(rate ?? 0) * 100}%` }} /></span>
                      <span className="num">{t.reporting.received} of {t.reporting.expected}{day ? null : <span className="muted"> · {percent(t.reporting.received, t.reporting.expected)}</span>}</span>
                    </span>
                  ) : <span className="muted">Not Applicable</span>}
                </td>
                <td className="right num" data-label="Hours Worked"><strong>{hours(t.figures.minutes)}</strong></td>
                {day ? null : <td className={t.figures.unreported ? "right num is-gap" : "right num muted"} data-label="Outstanding Hours">{hours(t.figures.unreported ?? 0)}</td>}
                <td className="right open-cell"><ChevronRight size={17} aria-hidden="true" /></td>
              </ClickRow>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function sortTeams(rows: TeamFigures[], sort: TeamSort | null, descending: boolean): TeamFigures[] {
  const value = (t: TeamFigures) =>
    sort === "reporting" ? (t.reporting?.received ?? 0) : sort === "rate" ? (reportingRate(t) ?? -1) : sort === "hours" ? t.figures.minutes : sort === "outstanding" ? (t.figures.unreported ?? 0) : 0;
  return [...rows].sort((a, b) => {
    const order = !sort || sort === "name" ? a.team.name.localeCompare(b.team.name) : value(a) - value(b);
    return (descending ? -order : order) || a.team.name.localeCompare(b.team.name);
  });
}
