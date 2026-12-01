import { ArrowLeft, ChevronRight, SearchX } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import "@/components/executive/executive.css";
import { TimesheetControls } from "@/components/timesheet/TimesheetControls";
import { TimesheetSheet } from "@/components/timesheet/TimesheetSheet";
import { TimesheetTiles } from "@/components/timesheet/TimesheetTiles";
import "@/components/timesheet/timesheet.css";
import { ClickRow } from "@/components/ui/ClickRow";
import { FilterBar, FilterSearch, FilterSelect } from "@/components/ui/FilterBar";
import { EmptyState, MetricCard, Metrics, PageHeader, Panel } from "@/components/ui/Page";
import "@/components/work/work.css";
import { requirePage } from "@/lib/auth/session";
import { getActivities, getDepartments, getProgrammes, getSchedule, getStaff, withAttachments } from "@/lib/data/records";
import { lagosToday } from "@/lib/dates";
import { hours, hoursValue, monthName, plural } from "@/lib/format";
import { isUuid, one, queryValues, withQuery, type Query } from "@/lib/params";
import { programmeColours } from "@/lib/programme-colours";
import { buildTimesheet, isMonth, monthDates } from "@/lib/reporting/timesheet";

export const metadata: Metadata = { title: "Timesheets" };

export default async function TimesheetsPage({ searchParams }: { searchParams: Promise<Query> }) {
  await requirePage("executive");
  const query = await searchParams;
  const today = lagosToday();
  const thisMonth = today.slice(0, 7);
  const asked = one(query, "month");
  const month = isMonth(asked) && asked <= thisMonth ? asked : thisMonth;
  const staffId = isUuid(one(query, "staff")) ? one(query, "staff") : "";
  const search = one(query, "q").trim().toLowerCase().slice(0, 80);
  const department = isUuid(one(query, "department")) ? one(query, "department") : "";
  const [staff, schedule] = await Promise.all([getStaff(), getSchedule()]);
  const person = staff.find((p) => p.id === staffId);
  const dates = monthDates(month);
  const records = await getActivities({ from: dates[0], to: dates.at(-1), userIds: person ? [person.id] : undefined });

  if (person) {
    const sheet = buildTimesheet(records, month, schedule, today);
    const [activities, programmes] = await Promise.all([withAttachments(records), getProgrammes()]);
    return (
      <div className="page page-wide">
        <Link className="back-link no-print" href={`/timesheets?month=${month}`}><ArrowLeft size={15} aria-hidden="true" /> All timesheets</Link>
        <PageHeader
          title={person.fullName}
          context={<><strong>{monthName(month)}</strong>. {[person.jobTitle, person.department].filter(Boolean).join(", ")}</>}
          actions={<TimesheetControls path="/timesheets" month={month} thisMonth={thisMonth} staffId={person.id} people={staff} download={`/api/timesheet?staff=${person.id}&month=${month}`} />}
        />
        <TimesheetTiles sheet={sheet} />
        <TimesheetSheet key={`${person.id} ${month}`} sheet={sheet} person={{ fullName: person.fullName, jobTitle: person.jobTitle, staffCode: person.staffCode }} activities={activities} colours={programmeColours(programmes)} />
      </div>
    );
  }

  const departments = await getDepartments();
  const rows = staff
    .filter((p) => (p.isActive || records.some((r) => r.userId === p.id)) && (!department || p.departmentId === department) && (!search || p.fullName.toLowerCase().includes(search)))
    .map((p) => ({ person: p, totals: buildTimesheet(records.filter((r) => r.userId === p.id), month, schedule, today).totals }));
  const sum = (key: "actual" | "regular" | "overtime" | "daysMissing") => rows.reduce((total, row) => total + row.totals[key], 0);
  const filters = [search, department].filter(Boolean).length;

  return (
    <div className="page page-wide">
      <PageHeader
        title="Timesheets"
        context={<><strong>{monthName(month)}</strong>. Select a person to see and export their month.</>}
        actions={<TimesheetControls path="/timesheets" month={month} thisMonth={thisMonth} />}
      />
      <Metrics columns={4}>
        <MetricCard tone="accent" label="Total recorded" value={hoursValue(sum("actual"))} unit="h" note={plural(rows.length, "timesheet")} />
        <MetricCard label="Regular hours" value={hoursValue(sum("regular"))} unit="h" note="Within each day’s standard hours" />
        <MetricCard label="Overtime" value={hoursValue(sum("overtime"))} unit="h" note="Above the day’s standard hours" />
        <MetricCard tone={sum("daysMissing") ? "warn" : undefined} label="Days without a record" value={sum("daysMissing").toLocaleString("en-GB")} note="Scheduled staff days. Not proof of absence." />
      </Metrics>
      <Panel>
        <FilterBar path="/timesheets" values={queryValues(query, ["month", "q", "department"])} active={filters} clear={["q", "department"]} summary={plural(rows.length, "person", "people")}>
          <FilterSearch name="q" label="Search" placeholder="Search staff by name" />
          <FilterSelect name="department" label="Department" all="All departments" options={departments.map((d) => ({ value: d.id, label: d.name }))} />
        </FilterBar>
        {rows.length ? (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th scope="col">Staff member</th>
                  <th scope="col" className="right">Days recorded</th>
                  <th scope="col" className="right">Days without a record</th>
                  <th scope="col" className="right">Regular</th>
                  <th scope="col" className="right">Overtime</th>
                  <th scope="col" className="right">Total</th>
                  <th scope="col"><span className="sr-only">Open</span></th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ person: p, totals }) => {
                  const href = withQuery("/timesheets", { month, staff: p.id });
                  return (
                    <ClickRow key={p.id} href={href}>
                      <th scope="row">
                        <span className="person">
                          <Avatar name={p.fullName} url={p.avatarUrl} size={36} />
                          <span>
                            <Link className="person-name" href={href}>{p.fullName}</Link>
                            <span className="person-role">{[p.jobTitle, p.department].filter(Boolean).join(", ")}</span>
                          </span>
                        </span>
                      </th>
                      <td className="right">{totals.daysRecorded}</td>
                      <td className="right">{totals.daysMissing}</td>
                      <td className="right">{hours(totals.regular)}</td>
                      <td className="right">{hours(totals.overtime)}</td>
                      <td className="right"><strong>{hours(totals.actual)}</strong></td>
                      <td className="right open-cell"><ChevronRight size={17} aria-hidden="true" /></td>
                    </ClickRow>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="No staff match these filters" icon={<SearchX size={22} />} action={<Link className="btn" href={`/timesheets?month=${month}`}>Reset filters</Link>} />
        )}
      </Panel>
    </div>
  );
}
