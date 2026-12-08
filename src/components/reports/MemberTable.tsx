import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { hours, plural } from "@/lib/format";
import type { PersonFigures } from "@/lib/reporting/analytics";
import { Avatar } from "../Avatar";
import { ClickRow } from "../ui/ClickRow";
import { SortHeading, type Sorting } from "../ui/SortHeading";
import { LeaveTag, type LeaveNote } from "./LeaveTag";

export interface MemberRow {
  figures: PersonFigures;
  jobTitle: string;
  avatarUrl: string | null;
  href: string;
  leave?: LeaveNote;
}

export type MemberSort = "name" | "hours" | "status" | "outstanding" | "overtime" | "completed" | "ongoing" | "blocked";

/**
 * Staff over a week or a month: who, hours, days reported and what is outstanding. A single
 * day's status would mislead over a period. `more` adds the further measures when asked for.
 * Under a programme only its work is counted, as no days or hours are expected by programme.
 */
export function MemberTable({ rows, showTeam, more, programme, sorting }: {
  rows: MemberRow[];
  showTeam?: boolean;
  more?: boolean;
  programme?: boolean;
  sorting?: Partial<Record<MemberSort, Sorting>>;
}) {
  const heading = (key: MemberSort, text: string, right = true) =>
    sorting?.[key] ? <SortHeading {...sorting[key]!} right={right}>{text}</SortHeading> : <th scope="col" className={right ? "right" : undefined}>{text}</th>;
  return (
    <div className="table-wrap">
      <table className={more ? "data overview-table member-table" : "data overview-table member-table period-compact"}>
        <thead>
          <tr>
            {heading("name", "Staff Member", false)}
            {heading("hours", "Hours Worked")}
            {programme ? <th scope="col" className="right">Activities</th> : <>{heading("status", "Days Reported", false)}{heading("outstanding", "Outstanding Hours")}</>}
            {more ? <>{programme ? null : heading("overtime", "Overtime")}{heading("completed", "Completed")}{heading("ongoing", "Ongoing Work")}{heading("blocked", "Blocked Work")}<th scope="col">Programmes</th></> : null}
            <th scope="col"><span className="sr-only">Open</span></th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ figures: p, jobTitle, avatarUrl, href, leave }) => (
            <ClickRow key={p.person.id} href={href}>
              <th scope="row">
                <span className="person">
                  <Avatar name={p.person.fullName} url={avatarUrl} size={36} />
                  <span>
                    <span className="person-line">
                      <Link href={href} scroll={false} className="person-name">{p.person.fullName}</Link>
                      {leave ? <LeaveTag note={leave} person={{ fullName: p.person.fullName, jobTitle }} /> : null}
                    </span>
                    <span className="person-role">{jobTitle}</span>
                    {showTeam && p.person.department ? <span className="person-role">{p.person.department}</span> : null}
                  </span>
                </span>
              </th>
              <td className="right num" data-label="Hours Worked">{p.minutes ? <strong>{hours(p.minutes)}</strong> : <span className="muted">0h</span>}</td>
              {programme ? <td className="right num" data-label="Activities">{p.activities}</td> : (
                <>
                  <td data-label="Days Reported">
                    {p.scheduledDays ? (
                      <span className="coverage-cell">
                        <span className="meter" aria-hidden="true"><i style={{ width: `${(p.reportedScheduledDays / p.scheduledDays) * 100}%` }} /></span>
                        <span className="num">{p.reportedScheduledDays} of {plural(p.scheduledDays, "working day")}</span>
                      </span>
                    ) : <span className="muted">Not Applicable</span>}
                  </td>
                  <td className={p.unreported ? "right num is-gap" : "right num muted"} data-label="Outstanding Hours">{hours(p.unreported)}</td>
                </>
              )}
              {more ? (
                <>
                  {programme ? null : <td className="right num" data-label="Overtime">{hours(p.overtime)}</td>}
                  <td className="right num" data-label="Completed">{p.completed}</td>
                  <td className="right num" data-label="Ongoing Work">{p.inProgress}</td>
                  <td className={p.blocked ? "right num is-blocked" : "right num"} data-label="Blocked Work">{p.blocked}</td>
                  <td className="small" data-label="Programmes">{p.programmes.join(", ") || <span className="muted">None</span>}</td>
                </>
              ) : null}
              <td className="right open-cell"><ChevronRight size={17} aria-hidden="true" /></td>
            </ClickRow>
          ))}
        </tbody>
      </table>
    </div>
  );
}
