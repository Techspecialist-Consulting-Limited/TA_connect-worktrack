"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import { MemberTable, type MemberRow, type MemberSort } from "./MemberTable";

const VALUE: Record<Exclude<MemberSort, "name">, (r: MemberRow) => number> = {
  hours: (r) => r.figures.minutes,
  status: (r) => (r.figures.scheduledDays ? r.figures.reportedScheduledDays / r.figures.scheduledDays : 2),
  outstanding: (r) => r.figures.unreported,
  overtime: (r) => r.figures.overtime,
  completed: (r) => r.figures.completed,
  ongoing: (r) => r.figures.inProgress,
  blocked: (r) => r.figures.blocked,
};

/**
 * Staff Contributions in full: in name order unless asked otherwise, so nothing reads as a
 * ranking. Search, sort and the further columns work in place. A row opens the timesheet.
 */
export function StaffContributions({ rows, programme }: { rows: MemberRow[]; programme?: boolean }) {
  const [search, setSearch] = useState("");
  const [more, setMore] = useState(false);
  const [sort, setSort] = useState<{ key: MemberSort; descending: boolean }>({ key: "name", descending: false });
  const term = search.trim().toLowerCase();
  const shown = rows
    .filter((r) => !term || r.figures.person.fullName.toLowerCase().includes(term))
    .sort((a, b) => {
      const order = sort.key === "name" ? a.figures.person.fullName.localeCompare(b.figures.person.fullName) : VALUE[sort.key](a) - VALUE[sort.key](b);
      return (sort.descending ? -order : order) || a.figures.person.fullName.localeCompare(b.figures.person.fullName);
    });
  const sorting = Object.fromEntries((["name", ...Object.keys(VALUE)] as MemberSort[]).map((key) => [key, {
    direction: sort.key === key ? (sort.descending ? ("descending" as const) : ("ascending" as const)) : null,
    onSelect: () => setSort((now) => ({ key, descending: now.key === key ? !now.descending : key !== "name" })),
  }]));
  return (
    <div className="contributions">
      <div className="contributions-bar">
        <label className="contributions-search">
          <Search size={16} aria-hidden="true" />
          <span className="sr-only">Search Staff</span>
          <input type="search" className="input" placeholder="Staff name" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        <button type="button" className="btn btn-small" aria-pressed={more} onClick={() => setMore((v) => !v)}>{more ? "Fewer Columns" : "More Columns"}</button>
      </div>
      {shown.length ? <MemberTable rows={shown} showTeam more={more} programme={programme} sorting={sorting} /> : <p className="panel-body muted">No matching staff.</p>}
    </div>
  );
}
