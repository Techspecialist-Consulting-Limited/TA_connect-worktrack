import { NotebookPen, SearchX } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { OverviewDate, PersonDrawer } from "@/components/executive/OverviewControls";
import { OverviewTable, type TableRow } from "@/components/executive/OverviewTable";
import "@/components/executive/executive.css";
import { FilterBar, FilterSearch, FilterSelect } from "@/components/ui/FilterBar";
import { EmptyState, MetricCard, Metrics, PageHeader, Panel } from "@/components/ui/Page";
import { ActivityList } from "@/components/work/ActivityList";
import { requirePage } from "@/lib/auth/session";
import { dayFigures, expectedMinutes } from "@/lib/calc";
import { getActivities, getDepartments, getProgrammes, getSchedule, getStaff, withAttachments } from "@/lib/data/records";
import { isDateKey, lagosToday, longDate } from "@/lib/dates";
import { hours, hoursValue, percent, plural } from "@/lib/format";
import { isUuid, one, queryValues, withQuery, type Query } from "@/lib/params";
import { programmeColours } from "@/lib/programme-colours";
import { overviewRows, overviewSummary, type OverviewRow } from "@/lib/reporting/overview";

export const metadata: Metadata = { title: "Daily overview" };

const SORTS = ["name", "activities", "hours", "status"] as const;
type Sort = (typeof SORTS)[number];
const STATUS_ORDER = { missing: 0, partial: 1, reported: 2 };

export default async function OverviewPage({ searchParams }: { searchParams: Promise<Query> }) {
  await requirePage("executive");
  const query = await searchParams;
  const today = lagosToday();
  const asked = one(query, "date");
  const date = isDateKey(asked) && asked <= today ? asked : today;
  const isToday = date === today;
  const department = isUuid(one(query, "department")) ? one(query, "department") : "";
  const programme = isUuid(one(query, "programme")) ? one(query, "programme") : "";
  const statusFilters = [
    ["missing", isToday ? "Not yet reported" : "Not reported"],
    ["reported", "Has reported"],
    ["partial", "Partial day"],
    ["overtime", "With overtime"],
  ] as const;
  const status = statusFilters.find(([value]) => value === one(query, "status"))?.[0] ?? "";
  const search = one(query, "q").trim().toLowerCase().slice(0, 80);
  const staffId = isUuid(one(query, "staff")) ? one(query, "staff") : "";
  // With no column chosen, blocked work comes first, then those who have reported.
  const sort: Sort | null = SORTS.find((s) => s === one(query, "sort")) ?? null;
  const descending = one(query, "dir") === "desc";

  const [staff, records, programmes, departments, schedule] = await Promise.all([
    getStaff(),
    getActivities({ from: date, to: date }),
    getProgrammes(),
    getDepartments(),
    getSchedule(),
  ]);
  const colours = programmeColours(programmes);
  const active = staff.filter((p) => p.isActive);
  const scheduled = expectedMinutes(date, schedule) > 0;
  const programmeName = programmes.find((p) => p.id === programme)?.shortName;
  const inDepartment = active.filter((p) => !department || p.departmentId === department);
  const rows = overviewRows(inDepartment, records, date, schedule, programme);
  // The figures follow the department and programme; searching for a name or a status only narrows the list.
  const summary = overviewSummary(rows);
  const attention = (row: OverviewRow) => (row.activities.some((a) => a.status === "blocked") ? 0 : row.activities.length ? 1 : 2);
  const value = (row: OverviewRow) =>
    sort === "activities" ? row.activities.length : sort === "hours" ? row.minutes : sort === "status" ? STATUS_ORDER[row.status] : sort === null ? attention(row) : 0;
  const shown = rows
    .filter(
      (row) =>
        (!search || row.person.fullName.toLowerCase().includes(search)) &&
        (!status || (status === "overtime" ? row.overtime > 0 : status === "reported" ? row.status !== "missing" : row.status === status))
    )
    .sort((a, b) => {
      const order = sort === "name" ? a.person.fullName.localeCompare(b.person.fullName) : value(a) - value(b);
      return (descending ? -order : order) || a.person.fullName.localeCompare(b.person.fullName);
    });

  const label = (row: OverviewRow) => {
    if (row.status === "missing") return !scheduled ? "No record" : isToday ? "Not yet reported" : "Not reported";
    if (programme && !row.activities.length) return "None for this programme";
    return row.status === "partial" ? "Partial" : "Reported";
  };
  const tableRows: TableRow[] = shown.map((row) => {
    const first = row.activities[0];
    const none = programme && !row.activities.length;
    return {
      id: row.person.id,
      name: row.person.fullName,
      avatarUrl: row.person.avatarUrl,
      jobTitle: row.person.jobTitle,
      department: row.person.department ?? "",
      count: row.activities.length,
      minutes: row.minutes,
      status: row.status === "missing" ? (scheduled ? "missing" : "off") : none ? "off" : row.status,
      statusLabel: label(row),
      overtime: none ? 0 : row.overtime,
      work: first ? { title: first.title, programme: first.programme, colour: colours[first.programmeId] } : null,
      more: Math.max(row.activities.length - 1, 0),
      blocked: row.activities.filter((a) => a.status === "blocked").length,
      href: withQuery("/overview", query, { staff: row.person.id }),
    };
  });
  const sorting = Object.fromEntries(
    SORTS.map((key) => {
      const chosen = sort === key;
      // Numbers are most useful largest first; names run from A.
      const next = chosen ? !descending : key === "activities" || key === "hours";
      return [key, { href: withQuery("/overview", query, { sort: key, dir: next ? "desc" : "asc", staff: null }), direction: chosen ? (descending ? "descending" : "ascending") : null }];
    })
  ) as React.ComponentProps<typeof OverviewTable>["sorting"];

  const person = staffId ? staff.find((p) => p.id === staffId) : undefined;
  const personActivities = person ? await withAttachments(records.filter((a) => a.userId === person.id)) : [];
  const figures = dayFigures(personActivities.reduce((sum, a) => sum + a.durationMinutes, 0), date, schedule);
  const filters = [department, programme, status, search].filter(Boolean).length;

  return (
    <div className="page page-wide">
      <PageHeader
        title="Daily overview"
        context={<><strong>{longDate(date)}</strong>. What staff have reported{isToday ? " today" : ""}.{scheduled ? "" : " This is not a scheduled working day."}</>}
        actions={<OverviewDate date={date} today={today} query={query} />}
      />

      <Metrics columns={5}>
        <MetricCard label="Active staff" value={summary.staff} note={department || programme ? "In the view chosen" : "Across the organisation"} />
        <MetricCard tone="accent" label={programme ? "Reported for programme" : "Staff reporting"} value={summary.reporting} meter={summary.staff ? summary.reporting / summary.staff : null} note={`${percent(summary.reporting, summary.staff)} of staff`} />
        <MetricCard tone={scheduled && summary.missing ? "warn" : undefined} label={isToday ? "Not yet reported" : "Not reported"} value={scheduled ? summary.missing : "N/A"} note={scheduled ? "No record for the day. Not proof of absence." : "Not a scheduled working day"} />
        <MetricCard label="Recorded hours" value={hoursValue(summary.minutes)} unit="h" note={summary.reporting ? `${hours(Math.round(summary.minutes / summary.reporting))} for each person reporting` : "Nothing recorded"} />
        <MetricCard label="Activities" value={summary.activities} note={summary.blocked ? <span className="text-blocked">{plural(summary.blocked, "blocked activity", "blocked activities")}</span> : "None reported blocked"} />
      </Metrics>

      <Panel className="overview-panel">
        <FilterBar
          path="/overview"
          values={queryValues(query, ["date", "q", "department", "programme", "status", "sort", "dir"])}
          active={filters}
          clear={["q", "department", "programme", "status"]}
          summary={`${plural(shown.length, "person", "people")}${programmeName ? `, ${programmeName}` : ""}${sort ? "" : ". Blocked work first, then those who have reported."}`}
        >
          <FilterSearch name="q" label="Search" placeholder="Search staff by name" />
          <FilterSelect name="department" label="Department" all="All departments" options={departments.map((d) => ({ value: d.id, label: d.name }))} />
          <FilterSelect name="programme" label="Programme" all="All programmes" searchable options={programmes.map((p) => ({ value: p.id, label: p.shortName, keywords: p.name, colour: colours[p.id] }))} />
          <FilterSelect name="status" label="Reporting" all="Any reporting status" options={statusFilters.map(([v, text]) => ({ value: v, label: text }))} />
        </FilterBar>
        {tableRows.length ? (
          <OverviewTable rows={tableRows} sorting={sorting} />
        ) : (
          <EmptyState title="No staff match these filters" icon={<SearchX size={22} />} action={<Link className="btn" href={withQuery("/overview", { date: one(query, "date") })}>Reset filters</Link>} />
        )}
      </Panel>

      {person ? (
        <PersonDrawer
          key={person.id}
          name={person.fullName}
          role={[person.jobTitle, person.department].filter(Boolean).join(", ")}
          leading={<Avatar name={person.fullName} url={person.avatarUrl} size={44} />}
          date={date}
          today={today}
          query={query}
          footer={
            <>
              <Link className="btn" href={`/analytics?view=records&staff=${person.id}&range=custom&from=${date.slice(0, 7)}-01&to=${date}`}>Work history</Link>
              <Link className="btn btn-primary" href={`/timesheets?staff=${person.id}&month=${date.slice(0, 7)}`}>Monthly timesheet</Link>
            </>
          }
        >
          <Metrics columns={4} className="metrics-compact">
            <MetricCard label="Recorded" value={hoursValue(figures.actual)} unit="h" />
            <MetricCard label="Regular" value={hoursValue(figures.regular)} unit="h" />
            <MetricCard label="Overtime" value={hoursValue(figures.overtime)} unit="h" />
            <MetricCard label="Activities" value={personActivities.length} />
          </Metrics>
          <div className="drawer-section">
            <h3>{longDate(date)}</h3>
            {personActivities.length && figures.unreported ? <p>{hours(figures.unreported)} of the standard day is not reported.</p> : null}
          </div>
          {personActivities.length ? (
            <Panel><ActivityList expanded activities={personActivities} colours={colours} /></Panel>
          ) : (
            <Panel>
              <EmptyState icon={<NotebookPen size={22} />} title={scheduled ? (isToday ? "Nothing reported yet today" : "Nothing reported for this date") : "No record on this non-working day"}>
                A missing report does not show whether the person was at work.
              </EmptyState>
            </Panel>
          )}
        </PersonDrawer>
      ) : null}
    </div>
  );
}
