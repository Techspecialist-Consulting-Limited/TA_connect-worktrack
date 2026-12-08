"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { hours } from "@/lib/format";
import type { DayReporting } from "@/lib/reporting/overview";
import { Avatar } from "../Avatar";
import { LeaveTag, type LeaveNote } from "../reports/LeaveTag";
import { ProgrammeChip } from "../ui/ProgrammeChip";
import { SortHeading, type Sorting } from "../ui/SortHeading";
import { Pill } from "../ui/StatusPill";

export interface TableRow {
  id: string;
  name: string;
  avatarUrl: string | null;
  jobTitle: string;
  department: string;
  minutes: number;
  /** The day's reporting against the schedule. */
  reporting: DayReporting;
  work: { title: string; programme: string; colour?: string } | null;
  more: number;
  blocked: number;
  href: string;
  leave?: LeaveNote;
}

/** What stands in the Work Summary column when there is no work. Nothing is said of someone on leave. */
const NO_WORK: Partial<Record<DayReporting["state"], string>> = { awaiting: "Awaiting Report", not_reported: "Not Reported", off: "Non-working day" };

/**
 * A day's staff list: who, how many hours and what on. The reporting status is carried by those
 * two, so it has no column of its own.
 */
export function OverviewTable({ rows, sorting, showTeam = true }: { rows: TableRow[]; sorting?: Partial<Record<"name" | "hours", Sorting>>; showTeam?: boolean }) {
  const heading = (key: "name" | "hours", text: string, right?: boolean) =>
    sorting?.[key] ? <SortHeading {...sorting[key]!} right={right}>{text}</SortHeading> : <th scope="col" className={right ? "right" : undefined}>{text}</th>;
  const router = useRouter();
  return (
    <div className="table-wrap">
      <table className="data overview-table day-compact">
        <thead>
          <tr>
            {heading("name", "Staff Member")}
            {heading("hours", "Hours Worked", true)}
            <th scope="col">Work Summary</th>
            <th scope="col"><span className="sr-only">Open</span></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="row-link" onClick={() => router.push(row.href, { scroll: false })}>
              <th scope="row">
                <span className="person">
                  <Avatar name={row.name} url={row.avatarUrl} size={36} />
                  <span>
                    <span className="person-line">
                      <Link href={row.href} scroll={false} className="person-name" onClick={(e) => e.stopPropagation()}>{row.name}</Link>
                      {row.leave ? <LeaveTag note={row.leave} person={{ fullName: row.name, jobTitle: row.jobTitle }} /> : null}
                    </span>
                    <span className="person-role">{row.jobTitle}</span>
                    {showTeam && row.department ? <span className="person-role">{row.department}</span> : null}
                  </span>
                </span>
              </th>
              <td className="right" data-label="Hours Worked"><HoursCell minutes={row.minutes} reporting={row.reporting} /></td>
              <td className="work-cell">
                {row.work ? (
                  <span className="stack">
                    <span className="work-title">{row.work.title}</span>
                    <span className="work-meta">
                      <ProgrammeChip name={row.work.programme} colour={row.work.colour} />
                      {row.more ? <span className="muted">+{row.more} more</span> : null}
                      {row.blocked ? <Pill tone="blocked">Blocked: {row.blocked}</Pill> : null}
                    </span>
                  </span>
                ) : <span className="muted">{NO_WORK[row.reporting.state]}</span>}
              </td>
              <td className="right open-cell"><ChevronRight size={17} aria-hidden="true" /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Hours worked, and on a scheduled day a slim bar of reported against expected hours. No bar on
 * leave or a day off: nothing is expected, so there is nothing to measure against.
 */
function HoursCell({ minutes, reporting }: { minutes: number; reporting: DayReporting }) {
  const value = minutes ? <strong>{hours(minutes)}</strong> : <span className="muted">0h</span>;
  if (!reporting.expected) return value;
  const filled = Math.min(reporting.actual / reporting.expected, 1);
  return (
    <span className="hours-progress">
      <span>{value}<span className="muted"> / {hours(reporting.expected)}</span></span>
      <span className={`meter meter-${reporting.state}`} aria-hidden="true"><i style={{ width: `${filled * 100}%` }} /></span>
    </span>
  );
}
