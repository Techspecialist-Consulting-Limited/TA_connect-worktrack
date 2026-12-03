"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { hours } from "@/lib/format";
import { Avatar } from "../Avatar";
import { ProgrammeChip } from "../ui/ProgrammeChip";
import { SortHeading, type Sorting } from "../ui/SortHeading";
import { Pill, OvertimeNote, ReportingPill } from "../ui/StatusPill";

export interface TableRow {
  id: string;
  name: string;
  avatarUrl: string | null;
  jobTitle: string;
  department: string;
  count: number;
  minutes: number;
  status: "missing" | "partial" | "reported" | "off" | "leave";
  statusLabel: string;
  overtime: number;
  work: { title: string; programme: string; colour?: string } | null;
  more: number;
  blocked: number;
  href: string;
}

export function OverviewTable({ rows, sorting, showTeam = true }: { rows: TableRow[]; sorting?: Record<"name" | "activities" | "hours" | "status", Sorting>; showTeam?: boolean }) {
  const heading = (key: "name" | "activities" | "hours" | "status", text: string, right?: boolean) =>
    sorting ? <SortHeading {...sorting[key]} right={right}>{text}</SortHeading> : <th scope="col" className={right ? "right" : undefined}>{text}</th>;
  const router = useRouter();
  return (
    <div className="table-wrap">
      <table className="data overview-table">
        <thead>
          <tr>
            {heading("name", "Staff Member")}
            {heading("activities", "Work Entries", true)}
            {heading("hours", "Hours Worked", true)}
            {heading("status", "Reporting Status")}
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
                    <Link href={row.href} scroll={false} className="person-name" onClick={(e) => e.stopPropagation()}>{row.name}</Link>
                    <span className="person-role">{row.jobTitle}</span>
                    {showTeam && row.department ? <span className="person-role">{row.department}</span> : null}
                  </span>
                </span>
              </th>
              <td className="right" data-label="Work Entries">{row.count || <span className="muted">0</span>}</td>
              <td className="right" data-label="Hours Worked">{row.minutes ? <strong>{hours(row.minutes)}</strong> : <span className="muted">0h</span>}</td>
              <td data-label="Reporting Status">
                <span className="stack">
                  <ReportingPill state={row.status} label={row.statusLabel} />
                  {row.overtime ? <OvertimeNote>Overtime: {hours(row.overtime)}</OvertimeNote> : null}
                </span>
              </td>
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
                ) : <span className="muted">No work reported</span>}
              </td>
              <td className="right open-cell"><ChevronRight size={17} aria-hidden="true" /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
