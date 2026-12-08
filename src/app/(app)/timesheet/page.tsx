import type { Metadata } from "next";
import { DrillCard } from "@/components/overview/DrillCard";
import "@/components/overview/overview.css";
import { TimesheetControls } from "@/components/timesheet/TimesheetControls";
import { TimesheetTiles } from "@/components/timesheet/TimesheetTiles";
import { TimesheetSheet } from "@/components/timesheet/TimesheetSheet";
import { PageHeader } from "@/components/ui/Page";
import "@/components/analytics/analytics.css";
import "@/components/work/work.css";
import { requirePage } from "@/lib/auth/session";
import { getProgrammes, getSchedule } from "@/lib/data/records";
import { getLeavePeriods } from "@/lib/data/leave";
import { personRecords } from "@/lib/data/person";
import { leaveDays } from "@/lib/leave";
import { isDateKey, lagosToday } from "@/lib/dates";
import { monthName } from "@/lib/format";
import { one, withQuery, type Query } from "@/lib/params";
import { programmeColours } from "@/lib/programme-colours";
import { TABS, type Tab } from "@/lib/reporting/person";
import { buildTimesheet, isMonth } from "@/lib/reporting/timesheet";

export const metadata: Metadata = { title: "Timesheet" };

export default async function MyTimesheetPage({ searchParams }: { searchParams: Promise<Query> }) {
  const viewer = await requirePage("staff");
  const query = await searchParams;
  const today = lagosToday();
  const thisMonth = today.slice(0, 7);
  const asked = one(query, "month");
  const month = isMonth(asked) && asked <= thisMonth ? asked : thisMonth;
  const dayAsked = one(query, "day");
  const day = isDateKey(dayAsked) && dayAsked <= today ? dayAsked : "";
  const tab: Tab = TABS.find((t) => t === one(query, "tab")) ?? "day";
  const [activities, schedule, programmes, leave] = await Promise.all([personRecords(viewer.id, month, day || undefined), getSchedule(), getProgrammes(), getLeavePeriods([viewer.id])]);
  const inMonth = activities.filter((a) => a.workDate.startsWith(month));
  const sheet = buildTimesheet(inMonth, month, schedule, today, leaveDays(leave).get(viewer.id));
  const person = { id: viewer.id, fullName: viewer.fullName, jobTitle: viewer.jobTitle, department: viewer.department, avatarUrl: viewer.avatarUrl, staffCode: viewer.staffCode };
  return (
    <div className="page page-wide">
      <PageHeader
        title="Timesheet"
        context={<><strong>{monthName(month)}</strong>{!sheet.complete && sheet.totals.unreported ? ". Outstanding Hours up to yesterday" : ""}</>}
        actions={<TimesheetControls path="/timesheet" month={month} thisMonth={thisMonth} download={`/api/timesheet?month=${month}`} />}
      />
      <TimesheetTiles sheet={sheet} dayAddress={withQuery("/timesheet", { month: one(query, "month") }, {})} />
      <TimesheetSheet sheet={sheet} person={person} leave={{ periods: leave, schedule, today }} dayAddress={withQuery("/timesheet", { month: one(query, "month") }, {})} />
      {day ? (
        <DrillCard leave={leave} person={person} date={day} tab={tab} activities={activities} schedule={schedule} today={today} programmes={programmes} colours={programmeColours(programmes)} path="/timesheet" query={query} close={["day", "tab"]} editHref={day === today ? "/" : `/?date=${day}`} />
      ) : null}
    </div>
  );
}
