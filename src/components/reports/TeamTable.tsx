import { ChevronRight, Users } from "lucide-react";
import Link from "next/link";
import { hours } from "@/lib/format";
import type { TeamFigures } from "@/lib/reporting/teams";
import { share } from "../analytics/parts";
import { ClickRow } from "../ui/ClickRow";
import { SortHeading, type Sorting } from "../ui/SortHeading";

export type TeamSort = "name" | "members" | "reporting" | "hours" | "outstanding";

/**
 * The organisation team by team. On a single day it says who has reported; over a week or a
 * month it gives reporting coverage and outstanding hours. A row opens the team's report.
 */
export function TeamTable({ rows, day, scheduled, href, sorting }: {
  rows: TeamFigures[];
  /** One day rather than a week or month. */
  day: boolean;
  /** Whether that day is a working day. */
  scheduled: boolean;
  href: (id: string) => string;
  sorting: Record<TeamSort, Sorting>;
}) {
  return (
    <div className="table-wrap">
      <table className="data overview-table team-table">
        <thead>
          <tr>
            <SortHeading {...sorting.name}>Team</SortHeading>
            <th scope="col">Supervisor</th>
            <SortHeading {...sorting.members} right>Team Members</SortHeading>
            <SortHeading {...sorting.reporting}>{day ? "Staff Reporting" : "Reporting Coverage"}</SortHeading>
            <th scope="col" className="right">{day ? "On Leave" : "Leave Days"}</th>
            <SortHeading {...sorting.hours} right>Hours Worked</SortHeading>
            <SortHeading {...sorting.outstanding} right>{day ? "Awaiting Reports" : "Outstanding Hours"}</SortHeading>
            <th scope="col"><span className="sr-only">Open</span></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((t) => {
            const link = href(t.team.id);
            const reportingShare = day ? (t.members ? t.reportingOnDay / t.members : null) : t.figures.dayCoverage;
            const awaiting = scheduled ? Math.max(t.members - t.reportingOnDay - t.onLeaveOnDay, 0) : 0;
            return (
              <ClickRow key={t.team.id} href={link}>
                <th scope="row">
                  <span className="person">
                    <span className="team-mark" aria-hidden="true"><Users size={17} /></span>
                    <Link href={link} scroll={false} className="person-name">{t.team.name}</Link>
                  </span>
                </th>
                <td data-label="Supervisor">{t.team.supervisor?.fullName ?? <span className="muted">Not assigned</span>}</td>
                <td className="right num" data-label="Team Members">{t.members}</td>
                <td data-label={day ? "Staff Reporting" : "Reporting Coverage"}>
                  <span className="coverage-cell">
                    <span className="meter" aria-hidden="true"><i style={{ width: `${(reportingShare ?? 0) * 100}%` }} /></span>
                    <span className="num">{day ? `${t.reportingOnDay} of ${t.members}` : share(reportingShare)}</span>
                  </span>
                </td>
                <td className="right num" data-label={day ? "On Leave" : "Leave Days"}>{(day ? t.onLeaveOnDay : t.figures.leaveDays) || <span className="muted">0</span>}</td>
                <td className="right num" data-label="Hours Worked"><strong>{hours(t.figures.minutes)}</strong></td>
                <td className={(day ? awaiting : t.figures.unreported) ? "right num is-gap" : "right num muted"} data-label={day ? "Awaiting Reports" : "Outstanding Hours"}>
                  {day ? (scheduled ? awaiting : "N/A") : hours(t.figures.unreported ?? 0)}
                </td>
                <td className="right open-cell"><ChevronRight size={17} aria-hidden="true" /></td>
              </ClickRow>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function sortTeams(rows: TeamFigures[], sort: TeamSort | null, descending: boolean, day: boolean): TeamFigures[] {
  const value = (t: TeamFigures) =>
    sort === "members" ? t.members : sort === "reporting" ? (day ? t.reportingOnDay / Math.max(t.members, 1) : (t.figures.dayCoverage ?? -1)) : sort === "hours" ? t.figures.minutes : sort === "outstanding" ? (day ? t.members - t.reportingOnDay - t.onLeaveOnDay : (t.figures.unreported ?? 0)) : 0;
  return [...rows].sort((a, b) => {
    const order = !sort || sort === "name" ? a.team.name.localeCompare(b.team.name) : value(a) - value(b);
    return (descending ? -order : order) || a.team.name.localeCompare(b.team.name);
  });
}
