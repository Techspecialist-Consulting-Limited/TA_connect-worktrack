import { SearchX } from "lucide-react";
import type { Person } from "@/lib/data/records";
import { personFigures, type Input } from "@/lib/reporting/analytics";
import { hours } from "@/lib/format";
import { overviewRows, type DayReporting, type DayState, type OverviewRow } from "@/lib/reporting/overview";
import type { Range } from "@/lib/reporting/period";
import { OverviewTable, type TableRow } from "../overview/OverviewTable";
import type { Sorting } from "../ui/SortHeading";
import { EmptyState } from "../ui/Page";
import { MemberTable } from "./MemberTable";

/** The day's reporting filters. Their words follow the day: today is still in progress. */
export const dayStatuses = (isToday: boolean) => [
  { value: "missing", label: isToday ? "Awaiting Report" : "Not Reported" },
  { value: "partial", label: isToday ? "Hours Remaining" : "Hours Outstanding" },
  { value: "full", label: "Fully Reported" },
  { value: "reported", label: "Any Work Reported" },
  { value: "leave", label: "On Leave" },
  { value: "overtime", label: "With Overtime Hours" },
];
export const PERIOD_STATUSES = [
  { value: "outstanding", label: "With Outstanding Hours" },
  { value: "complete", label: "All Days Reported" },
  { value: "overtime", label: "With Overtime Hours" },
  { value: "leave", label: "With Leave" },
];

export type PeopleSort = "name" | "activities" | "hours" | "status";
// Most in need of a look first: nothing reported, then hours short (largest first), then complete.
const STATE_ORDER: Record<DayState, number> = { awaiting: 0, not_reported: 0, outstanding: 1, remaining: 1, full: 2, leave: 3, off: 4 };
const stateRank = (r: DayReporting) => STATE_ORDER[r.state] * 100000 - r.short;
const STATE_MATCH: Record<string, (r: OverviewRow) => boolean> = {
  missing: (r) => r.reporting.state === "awaiting" || r.reporting.state === "not_reported",
  partial: (r) => r.reporting.state === "remaining" || r.reporting.state === "outstanding",
  full: (r) => r.reporting.state === "full",
  reported: (r) => r.status === "reported" || r.status === "partial",
  leave: (r) => r.reporting.state === "leave",
  overtime: (r) => r.overtime > 0,
};

function stateLabel({ state, short }: DayReporting): string {
  return {
    full: "Fully Reported",
    remaining: `${hours(short)} Remaining`,
    outstanding: `${hours(short)} Outstanding`,
    awaiting: "Awaiting Report",
    not_reported: "Not Reported",
    leave: "On Leave",
    off: "Day Off",
  }[state];
}

/**
 * Staff in view for the chosen period. A day gives each person's reporting status; a week or a
 * month gives coverage, outstanding hours and leave, because one day's status would mislead.
 */
export function People({ people, input, period, range, today, colours, href, search, status, showTeam, sort, descending, sorting, clear }: {
  people: Person[];
  input: Input;
  period: "day" | "week" | "month" | "custom";
  range: Range;
  today: string;
  colours: Record<string, string>;
  href: (id: string) => string;
  search: string;
  status: string;
  showTeam: boolean;
  sort?: PeopleSort | null;
  descending?: boolean;
  sorting?: Record<PeopleSort, Sorting>;
  /** Shown when the filters leave nobody. */
  clear?: React.ReactNode;
}) {
  const term = search.trim().toLowerCase();
  const named = people.filter((p) => !term || p.fullName.toLowerCase().includes(term));
  const empty = <EmptyState title="No matching staff" icon={<SearchX size={22} />} action={clear} />;

  if (period === "day") {
    const date = range.from;
    const rows = overviewRows(named, input.records.filter((r) => r.workDate === date), date, input.schedule, input.programmeId ?? "", input.leave, today)
      .filter((row) => !status || (STATE_MATCH[status]?.(row) ?? true))
      .sort((a, b) => {
        // Unless asked otherwise: blocked work first, then those who reported, then the rest.
        const attention = (row: OverviewRow) => (row.activities.some((x) => x.status === "blocked") ? 0 : row.activities.length ? 1 : row.status === "leave" ? 3 : 2);
        const value = (row: OverviewRow) => (sort === "activities" ? row.activities.length : sort === "hours" ? row.minutes : sort === "status" ? stateRank(row.reporting) : sort ? 0 : attention(row));
        const order = sort === "name" ? a.person.fullName.localeCompare(b.person.fullName) : value(a) - value(b);
        return (descending ? -order : order) || a.person.fullName.localeCompare(b.person.fullName);
      });
    if (!rows.length) return empty;
    const table: TableRow[] = rows.map((row) => {
      const first = row.activities[0];
      return {
        id: row.person.id,
        name: row.person.fullName,
        avatarUrl: row.person.avatarUrl,
        jobTitle: row.person.jobTitle,
        department: row.person.department ?? "",
        count: row.activities.length,
        minutes: row.minutes,
        reporting: row.reporting,
        statusLabel: stateLabel(row.reporting),
        overtime: row.overtime,
        work: first ? { title: first.title, programme: first.programme, colour: colours[first.programmeId] } : null,
        more: Math.max(row.activities.length - 1, 0),
        blocked: row.activities.filter((a) => a.status === "blocked").length,
        href: href(row.person.id),
      };
    });
    return <OverviewTable rows={table} sorting={sorting} showTeam={showTeam} />;
  }

  const byId = new Map(named.map((p) => [p.id, p]));
  const figures = personFigures({ ...input, people: named }, range)
    .filter((p) => !status || (status === "outstanding" ? p.unreported > 0 : status === "complete" ? p.scheduledDays > 0 && !p.missingDates.length : status === "overtime" ? p.overtime > 0 : p.leaveDays > 0))
    .sort((a, b) => {
      const value = (p: typeof a) => (sort === "activities" ? p.activities : sort === "hours" ? p.minutes : sort === "status" ? (p.scheduledDays ? p.reportedScheduledDays / p.scheduledDays : 2) : sort ? 0 : -p.unreported);
      const order = sort === "name" ? a.person.fullName.localeCompare(b.person.fullName) : value(a) - value(b);
      return (descending ? -order : order) || a.person.fullName.localeCompare(b.person.fullName);
    });
  if (!figures.length) return empty;
  return (
    <MemberTable
      showTeam={showTeam}
      rows={figures.map((p) => ({ figures: p, jobTitle: byId.get(p.person.id)?.jobTitle ?? "", avatarUrl: byId.get(p.person.id)?.avatarUrl ?? null, href: href(p.person.id) }))}
    />
  );
}
