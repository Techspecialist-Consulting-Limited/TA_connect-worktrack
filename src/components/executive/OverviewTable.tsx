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
  status: "missing" | "partial" | "reported" | "off";
  statusLabel: string;
  overtime: number;
  work: { title: string; programme: string; colour?: string } | null;
  more: number;
  blocked: number;
  href: string;
}

export function OverviewTable({ rows, sorting }: { rows: TableRow[]; sorting: Record<"name" | "activities" | "hours" | "status", Sorting> }) {
  const router = useRouter();
  return (
    <div className="table-wrap">
      <table className="data overview-table">
        <thead>
          <tr>
            <SortHeading {...sorting.name}>Staff member</SortHeading>
            <SortHeading {...sorting.activities} right>Activities</SortHeading>
            <SortHeading {...sorting.hours} right>Hours</SortHeading>
            <SortHeading {...sorting.status}>Reporting</SortHeading>
            <th scope="col">Work reported</th>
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
                    <span className="person-role">{row.department}</span>
                  </span>
                </span>
              </th>
              <td className="right" data-label="Activities">{row.count || <span className="muted">0</span>}</td>
              <td className="right" data-label="Hours">{row.minutes ? <strong>{hours(row.minutes)}</strong> : <span className="muted">0h</span>}</td>
              <td data-label="Reporting">
                <span className="stack">
                  <ReportingPill state={row.status} label={row.statusLabel} />
                  {row.overtime ? <OvertimeNote>{hours(row.overtime)} overtime</OvertimeNote> : null}
                </span>
              </td>
              <td className="work-cell">
                {row.work ? (
                  <span className="stack">
                    <span className="work-title">{row.work.title}</span>
                    <span className="work-meta">
                      <ProgrammeChip name={row.work.programme} colour={row.work.colour} />
                      {row.more ? <span className="muted">+{row.more} more</span> : null}
                      {row.blocked ? <Pill tone="blocked">{row.blocked} blocked</Pill> : null}
                    </span>
                  </span>
                ) : <span className="muted">No work to show</span>}
              </td>
              <td className="right open-cell"><ChevronRight size={17} aria-hidden="true" /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
