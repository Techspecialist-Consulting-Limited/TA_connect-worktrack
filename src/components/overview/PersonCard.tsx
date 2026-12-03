import { Download } from "lucide-react";
import { mediumDate, plural } from "@/lib/format";
import { leaveDays, leaveSpan, type LeavePeriod } from "@/lib/leave";
import { withQuery, type Query } from "@/lib/params";
import { drillFor } from "@/lib/reporting/person";
import { buildTimesheet } from "@/lib/reporting/timesheet";
import type { Schedule } from "@/lib/schedule";
import type { Activity } from "@/lib/work-log";
import { Avatar } from "../Avatar";
import { TimesheetSheet } from "../timesheet/TimesheetSheet";
import { TimesheetTiles } from "../timesheet/TimesheetTiles";
import { Layer } from "../ui/Layer";
import { Headlines } from "./Headlines";
import { MonthSwitch } from "./MonthSwitch";
import "./overview.css";

/**
 * The first layer: one person's month as their timesheet, laid out exactly as on the staff
 * member's own Timesheet page, with what stands out above it. Each day opens in detail.
 */
export function PersonCard({ person, month, thisMonth, activities, schedule, today, path, query, close, leave, leaveNow, back, closeAll }: {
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
  /** The leave covering the day open on the overview, if any. */
  leaveNow?: LeavePeriod;
}) {
  const leaveSet = leaveDays(leave).get(person.id);
  const inMonth = activities.filter((a) => a.workDate.startsWith(month));
  const sheet = buildTimesheet(inMonth, month, schedule, today, leaveSet);
  const drill = drillFor(inMonth, "month", `${month}-01`, schedule, today, leaveSet);
  return (
    <Layer
      close={close}
      back={back}
      closeAll={closeAll}
      size="person"
      title={person.fullName}
      subtitle={[person.jobTitle, person.department].filter(Boolean).join(", ")}
      leading={<Avatar name={person.fullName} url={person.avatarUrl} size={44} />}
      footer={
        <>
          <span className="modal-note muted small">Select a day to view its work details.</span>
          <a className="btn" href={`/api/timesheet?staff=${person.id}&month=${month}`}><Download size={16} aria-hidden="true" /> Export Timesheet</a>
        </>
      }
    >
      <div className="person-top">
        <MonthSwitch month={month} thisMonth={thisMonth} />
      </div>
      {leaveNow ? (
        <p className="leave-strip"><span className="pill pill-leave">On Leave</span> {mediumDate(leaveNow.startDate)} to {mediumDate(leaveNow.endDate)}, {plural(leaveSpan(leaveNow.startDate, leaveNow.endDate, schedule).workingDays, "working day")}</p>
      ) : null}
      <TimesheetTiles sheet={sheet} />
      <Headlines
        items={drill.headlines}
        href={(to) => to.day
          ? withQuery(path, query, { day: to.day, tab: "day" })
          : withQuery(path, query, { day: `${month}-01`, tab: "month", ...(to.programme ? { fp: to.programme } : {}), ...(to.status ? { fs: to.status } : {}) })}
      />
      <TimesheetSheet sheet={sheet} person={person} leave={{ periods: leave, schedule, today }} dayAddress={withQuery(path, query, { day: null, tab: null })} />
    </Layer>
  );
}
