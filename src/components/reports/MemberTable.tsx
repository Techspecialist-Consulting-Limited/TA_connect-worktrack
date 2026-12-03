import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { hours } from "@/lib/format";
import type { PersonFigures } from "@/lib/reporting/analytics";
import { Avatar } from "../Avatar";
import { share } from "../analytics/parts";
import { ClickRow } from "../ui/ClickRow";
import { Pill } from "../ui/StatusPill";

export interface MemberRow {
  figures: PersonFigures;
  jobTitle: string;
  avatarUrl: string | null;
  href: string;
}

/**
 * Team members over a week or a month. A single day's status would mislead over a period, so
 * each person's reporting is shown as coverage, outstanding hours and leave instead.
 */
export function MemberTable({ rows, showTeam }: { rows: MemberRow[]; showTeam?: boolean }) {
  return (
    <div className="table-wrap">
      <table className="data overview-table member-table">
        <thead>
          <tr>
            <th scope="col">Staff Member</th>
            <th scope="col" className="right">Work Entries</th>
            <th scope="col" className="right">Hours Worked</th>
            <th scope="col">Reporting Coverage</th>
            <th scope="col" className="right">Outstanding Hours</th>
            <th scope="col" className="right">Overtime Hours</th>
            <th scope="col">Leave</th>
            <th scope="col"><span className="sr-only">Open</span></th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ figures: p, jobTitle, avatarUrl, href }) => {
            const coverage = p.scheduledDays ? p.reportedScheduledDays / p.scheduledDays : null;
            return (
              <ClickRow key={p.person.id} href={href}>
                <th scope="row">
                  <span className="person">
                    <Avatar name={p.person.fullName} url={avatarUrl} size={36} />
                    <span>
                      <Link href={href} scroll={false} className="person-name">{p.person.fullName}</Link>
                      <span className="person-role">{jobTitle}</span>
                      {showTeam && p.person.department ? <span className="person-role">{p.person.department}</span> : null}
                    </span>
                  </span>
                </th>
                <td className="right num" data-label="Work Entries">{p.activities || <span className="muted">0</span>}</td>
                <td className="right num" data-label="Hours Worked">{p.minutes ? <strong>{hours(p.minutes)}</strong> : <span className="muted">0h</span>}</td>
                <td data-label="Reporting Coverage">
                  {coverage === null ? <span className="muted">N/A</span> : (
                    <span className="coverage-cell">
                      <span className="meter" aria-hidden="true"><i style={{ width: `${coverage * 100}%` }} /></span>
                      <span className="num">{share(coverage)}</span>
                      <span className="muted small num">{p.reportedScheduledDays} of {p.scheduledDays} days</span>
                    </span>
                  )}
                </td>
                <td className={p.unreported ? "right num is-gap" : "right num muted"} data-label="Outstanding Hours">{hours(p.unreported)}</td>
                <td className="right num" data-label="Overtime Hours">{p.overtime ? hours(p.overtime) : <span className="muted">0h</span>}</td>
                <td data-label="Leave">{p.leaveDays ? <Pill tone="leave">{p.leaveDays === 1 ? "1 day" : `${p.leaveDays} days`}</Pill> : <span className="muted">None</span>}</td>
                <td className="right open-cell"><ChevronRight size={17} aria-hidden="true" /></td>
              </ClickRow>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
