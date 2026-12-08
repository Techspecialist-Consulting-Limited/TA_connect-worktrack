"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { hoursValue, monthName, shortDate } from "@/lib/format";
import { periodOn, type LeavePeriod } from "@/lib/leave";
import { ORGANISATION } from "@/lib/organisation";
import type { SheetDay, Timesheet } from "@/lib/reporting/timesheet";
import type { Schedule } from "@/lib/schedule";
import { LeaveDetails } from "../work/Leave";
import "./timesheet.css";

const STATE_TEXT: Record<SheetDay["state"], string> = {
  recorded: "",
  missing: "not reported",
  off: "not a working day",
  open: "today, not yet reported",
  future: "upcoming day",
  leave: "on leave",
};

const cellClass = (day: SheetDay) => `${day.weekend ? "is-weekend " : ""}is-${day.state}`;

/**
 * The month laid out like the organisation's timesheet: one column for each day. Selecting a day opens
 * its details, by adding the day to the address (`dayAddress` is the address so far).
 * `compact` leaves out the title, the employee block and the signature lines, for use in a card.
 */
export function TimesheetSheet({ sheet, person, dayAddress, compact, leave }: {
  sheet: Timesheet;
  person: { fullName: string; jobTitle: string; staffCode: string };
  dayAddress: string;
  compact?: boolean;
  /** The person's leave, for the Leave row and its details. */
  leave?: { periods: Pick<LeavePeriod, "startDate" | "endDate">[]; schedule: Schedule; today: string };
}) {
  const router = useRouter();
  const [leaveOpen, setLeaveOpen] = useState<string | null>(null);
  const openLeave = leaveOpen && leave ? periodOn(leave.periods, leaveOpen) : undefined;
  const open = (date: string) => router.push(`${dayAddress}${dayAddress.includes("?") ? "&" : "?"}day=${date}&tab=day`, { scroll: false });
  const rows: [string, (day: SheetDay) => number, number][] = [
    ["Regular Hours", (d) => d.regular, sheet.totals.regular],
    ["Overtime", (d) => d.overtime, sheet.totals.overtime],
    ["Hours Worked", (d) => d.actual, sheet.totals.actual],
  ];
  return (
    <article className={compact ? "sheet panel sheet-compact" : "sheet panel"}>
      {compact ? null : (
        <>
          <h2 className="sheet-title">{ORGANISATION.timesheetTitle}</h2>
          <dl className="sheet-details">
            <div><dt>Employee Name</dt><dd>{person.fullName}</dd></div>
            <div><dt>Staff Position</dt><dd>{person.jobTitle}</dd></div>
            <div><dt>Staff ID</dt><dd>{person.staffCode}</dd></div>
            <div><dt>Reporting Month</dt><dd>{monthName(sheet.month)}</dd></div>
          </dl>
        </>
      )}
      <div className="table-wrap sheet-scroll" tabIndex={0} role="region" aria-label="Hours Worked by Day. Select a day to open its work details.">
        <table className="sheet-grid num">
          <thead>
            <tr>
              <th scope="col" className="sheet-label">Date</th>
              {sheet.days.map((day) => (
                <th key={day.date} scope="col" className={cellClass(day)}>
                  <button
                    type="button"
                    className="sheet-date"
                    disabled={day.upcoming}
                    aria-haspopup="dialog"
                    aria-label={`${shortDate(day.date)}${STATE_TEXT[day.state] ? `, ${STATE_TEXT[day.state]}` : ""}`}
                    onClick={() => open(day.date)}
                  >
                    <span>{day.day}</span>
                    <small>{day.weekday}</small>
                  </button>
                </th>
              ))}
              <th scope="col" className="sheet-total">Monthly Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, value, total]) => (
              <tr key={label} className={label === "Hours Worked" ? "is-sum" : undefined}>
                <th scope="row" className="sheet-label">{label}</th>
                {sheet.days.map((day) => {
                  const text = day.actual ? (value(day) ? hoursValue(value(day)) : "0") : day.state === "missing" && label === "Hours Worked" ? "–" : "";
                  return (
                    <td key={day.date} className={cellClass(day)}>
                      {day.upcoming ? null : (
                        // Keyboard users open the same card from the date above.
                        <button type="button" className="sheet-cell" tabIndex={-1} title={`Open ${shortDate(day.date)}`} onClick={() => open(day.date)}>
                          {text === "–" ? <span aria-label="not reported">–</span> : text}
                        </button>
                      )}
                    </td>
                  );
                })}
                <td className="sheet-total">{hoursValue(total)}</td>
              </tr>
            ))}
            {sheet.totals.daysOnLeave ? (
              <tr className="is-leave-row">
                <th scope="row" className="sheet-label">Leave</th>
                {sheet.days.map((day) => (
                  <td key={day.date} className={day.leave ? `${cellClass(day)} is-leave` : cellClass(day)}>
                    {day.leave ? (
                      <button type="button" className="sheet-cell sheet-leave" aria-haspopup="dialog" aria-label={`${shortDate(day.date)}, on leave. Open Leave Details`} onClick={() => setLeaveOpen(day.date)}>L</button>
                    ) : null}
                  </td>
                ))}
                <td className="sheet-total" title="Scheduled hours covered by leave. Not counted as hours worked.">{hoursValue(sheet.totals.leave)}</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      <ul className="sheet-key small muted">
        <li><i className="key is-weekend" /> Weekend</li>
        <li title="A scheduled day without a work report. It reflects reporting only, not attendance."><i className="key is-missing" /> Not Reported</li>
        {sheet.totals.daysOnLeave ? <li title="Scheduled working days covered by recorded leave. Not counted as hours worked."><i className="key is-leave">L</i> On Leave</li> : null}
        {sheet.complete ? null : <li><i className="key is-future" /> Upcoming Days</li>}
      </ul>
      {compact ? null : (
        <div className="sheet-sign">
          <span>Employee Signature</span><span>Date</span><span />
          <strong>Supervisor Approval</strong><span /><span />
          <span>Supervisor Name</span><span>Supervisor Signature</span><span>Date</span>
        </div>
      )}
      {openLeave && leave ? <LeaveDetails periods={[openLeave]} person={person} schedule={leave.schedule} today={leave.today} onClose={() => setLeaveOpen(null)} /> : null}
    </article>
  );
}
