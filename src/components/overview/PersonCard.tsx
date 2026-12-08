import { Download } from "lucide-react";
import { leaveDays, type LeavePeriod } from "@/lib/leave";
import { withQuery, type Query } from "@/lib/params";
import { buildTimesheet } from "@/lib/reporting/timesheet";
import type { Schedule } from "@/lib/schedule";
import type { Activity } from "@/lib/work-log";
import { Avatar } from "../Avatar";
import { TimesheetSheet } from "../timesheet/TimesheetSheet";
import { TimesheetTiles } from "../timesheet/TimesheetTiles";
import { Layer } from "../ui/Layer";
import { MonthSwitch } from "./MonthSwitch";
import "./overview.css";

/**
 * The first layer: one person's month as their timesheet, exactly as on the staff member's own
 * Timesheet page. Each day opens in detail.
 */
export function PersonCard({ person, month, thisMonth, activities, schedule, today, path, query, close, leave, back, closeAll }: {
  back?: string;
  closeAll?: string[];
  person: { id: string; fullName: string; jobTitle: string; department: string | null; staffCode: string; avatarUrl: string | null };
  month: string;
  thisMonth: string;
  /** The person's records covering at least this month. */
  activities: Activity[];
  schedule: Schedule;
  today: string;
  path: string;
  query: Query;
  close: string[];
  /** The person's recorded leave (read only here). */
  leave: LeavePeriod[];
}) {
  const sheet = buildTimesheet(activities.filter((a) => a.workDate.startsWith(month)), month, schedule, today, leaveDays(leave).get(person.id));
  const dayAddress = withQuery(path, query, { day: null, tab: null });
  return (
    <Layer
      close={close}
      back={back}
      closeAll={closeAll}
      size="person"
      title={person.fullName}
      subtitle={[person.jobTitle, person.department].filter(Boolean).join(", ")}
      leading={<Avatar name={person.fullName} url={person.avatarUrl} size={44} />}
      footer={<a className="btn" href={`/api/timesheet?staff=${person.id}&month=${month}`}><Download size={16} aria-hidden="true" /> Export Excel</a>}
    >
      <div className="person-top">
        <MonthSwitch month={month} thisMonth={thisMonth} />
      </div>
      <TimesheetTiles sheet={sheet} dayAddress={dayAddress} />
      <TimesheetSheet sheet={sheet} person={person} leave={{ periods: leave, schedule, today }} dayAddress={dayAddress} />
    </Layer>
  );
}
