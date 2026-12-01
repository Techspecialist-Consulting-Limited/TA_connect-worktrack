import type { Metadata } from "next";
import { TimesheetControls } from "@/components/timesheet/TimesheetControls";
import { TimesheetSheet } from "@/components/timesheet/TimesheetSheet";
import { TimesheetTiles } from "@/components/timesheet/TimesheetTiles";
import { PageHeader } from "@/components/ui/Page";
import "@/components/work/work.css";
import { requirePage } from "@/lib/auth/session";
import { getActivities, getProgrammes, getSchedule, withAttachments } from "@/lib/data/records";
import { lagosToday } from "@/lib/dates";
import { monthName } from "@/lib/format";
import { one, type Query } from "@/lib/params";
import { programmeColours } from "@/lib/programme-colours";
import { buildTimesheet, isMonth, monthDates } from "@/lib/reporting/timesheet";

export const metadata: Metadata = { title: "Timesheet" };

export default async function MyTimesheetPage({ searchParams }: { searchParams: Promise<Query> }) {
  const viewer = await requirePage("staff");
  const today = lagosToday();
  const thisMonth = today.slice(0, 7);
  const asked = one(await searchParams, "month");
  const month = isMonth(asked) && asked <= thisMonth ? asked : thisMonth;
  const dates = monthDates(month);
  const [records, schedule, programmes] = await Promise.all([getActivities({ userIds: [viewer.id], from: dates[0], to: dates.at(-1) }), getSchedule(), getProgrammes()]);
  const sheet = buildTimesheet(records, month, schedule, today);
  const activities = await withAttachments(records);
  return (
    <div className="page page-wide">
      <PageHeader
        title="Timesheet"
        context={<><strong>{monthName(month)}</strong>. Built from your work records. Select a day to see its work.</>}
        actions={<TimesheetControls path="/timesheet" month={month} thisMonth={thisMonth} download={`/api/timesheet?month=${month}`} />}
      />
      <TimesheetTiles sheet={sheet} />
      <TimesheetSheet key={month} sheet={sheet} person={{ fullName: viewer.fullName, jobTitle: viewer.jobTitle, staffCode: viewer.staffCode }} activities={activities} colours={programmeColours(programmes)} editable />
    </div>
  );
}
