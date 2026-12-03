import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { hours } from "@/lib/format";
import type { PersonFigures } from "@/lib/reporting/analytics";
import { share } from "../analytics/parts";
import { ClickRow } from "../ui/ClickRow";
import type { LinkTo } from "./Report";

/** Each team member's reported work. A row opens the person's timesheet. */
export function StaffContributions({ people, link, programme }: { people: PersonFigures[]; link: LinkTo; programme: boolean }) {
  if (!people.length) return <p className="panel-body muted">No staff in view.</p>;
  return (
    <div className="table-wrap">
      <table className="data data-compact contributions">
        <thead>
          <tr>
            <th scope="col">Staff Member</th>
            <th scope="col" className="right">Hours Worked</th>
            <th scope="col" className="right">Work Entries</th>
            <th scope="col" className="right">Programmes</th>
            <th scope="col" className="right">Completed</th>
            <th scope="col" className="right">Ongoing</th>
            <th scope="col" className="right">Blocked</th>
            <th scope="col" className="right">Reporting Coverage</th>
            <th scope="col"><span className="sr-only">Open</span></th>
          </tr>
        </thead>
        <tbody>
          {people.map((p) => {
            const href = link({ person: p.person.id });
            return (
              <ClickRow key={p.person.id} href={href}>
                <th scope="row">
                  <Link href={href} scroll={false} className="person-name">{p.person.fullName}</Link>
                  {p.person.department ? <span className="person-role">{p.person.department}</span> : null}
                </th>
                <td className="right num">{hours(p.minutes)}</td>
                <td className="right num">{p.activities}</td>
                <td className="right num" title={p.programmes.join(", ")}>{p.programmes.length}</td>
                <td className="right num">{p.completed}</td>
                <td className="right num">{p.inProgress}</td>
                <td className={p.blocked ? "right num is-blocked" : "right num"}>{p.blocked}</td>
                <td className="right num">{programme ? "N/A" : p.scheduledDays ? `${share(p.reportedScheduledDays / p.scheduledDays)} (${p.reportedScheduledDays} of ${p.scheduledDays})` : "N/A"}</td>
                <td className="right open-cell"><ChevronRight size={16} aria-hidden="true" /></td>
              </ClickRow>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
