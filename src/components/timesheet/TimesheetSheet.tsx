"use client";

import { useState } from "react";
import { hoursValue, monthName, shortDate } from "@/lib/format";
import type { SheetDay, Timesheet } from "@/lib/reporting/timesheet";
import type { Activity } from "@/lib/work-log";
import { DayCard } from "./DayCard";
import "./timesheet.css";

const STATE_TEXT: Record<SheetDay["state"], string> = {
  recorded: "",
  missing: "no work record",
  off: "not a working day",
  open: "today, nothing recorded yet",
  future: "not yet reached",
};

const cellClass = (day: SheetDay) => `${day.weekend ? "is-weekend " : ""}is-${day.state}`;

/** The month laid out like TA Connect's timesheet: one column for each day. Selecting a day shows its work. */
export function TimesheetSheet({ sheet, person, activities, colours, editable }: {
  sheet: Timesheet;
  person: { fullName: string; jobTitle: string; staffCode: string };
  /** The person's records in this month. */
  activities: Activity[];
  colours: Record<string, string>;
  /** Whether the viewer may go on to change the day: only the person whose timesheet it is. */
  editable?: boolean;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const day = sheet.days.find((d) => d.date === selected);
  const rows: [string, (day: SheetDay) => number, number][] = [
    ["Regular hours", (d) => d.regular, sheet.totals.regular],
    ["Overtime", (d) => d.overtime, sheet.totals.overtime],
    ["Total recorded", (d) => d.actual, sheet.totals.actual],
  ];
  return (
    <article className="sheet panel">
      <h2 className="sheet-title">TAConnect Staff Monthly Timesheet</h2>
      <dl className="sheet-details">
        <div><dt>Employee name</dt><dd>{person.fullName}</dd></div>
        <div><dt>Staff position</dt><dd>{person.jobTitle}</dd></div>
        <div><dt>Staff ID</dt><dd>{person.staffCode}</dd></div>
        <div><dt>Pay month</dt><dd>{monthName(sheet.month)}</dd></div>
      </dl>
      <div className="table-wrap sheet-scroll" tabIndex={0} role="region" aria-label="Hours by day. Scroll sideways to see every date.">
        <table className="sheet-grid num">
          <thead>
            <tr>
              <th scope="col" className="sheet-label">Workday</th>
              {sheet.days.map((day) => (
                <th key={day.date} scope="col" className={cellClass(day)}>
                  <button
                    type="button"
                    className="sheet-date"
                    disabled={day.state === "future"}
                    aria-haspopup="dialog"
                    aria-label={`${shortDate(day.date)}${STATE_TEXT[day.state] ? `, ${STATE_TEXT[day.state]}` : ""}`}
                    onClick={() => setSelected(day.date)}
                  >
                    <span>{day.day}</span>
                    <small>{day.weekday}</small>
                  </button>
                </th>
              ))}
              <th scope="col" className="sheet-total">Total hours</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, value, total]) => (
              <tr key={label} className={label === "Total recorded" ? "is-sum" : undefined}>
                <th scope="row" className="sheet-label">{label}</th>
                {sheet.days.map((day) => {
                  const text = day.actual ? (value(day) ? hoursValue(value(day)) : "0") : day.state === "missing" && label === "Total recorded" ? "–" : "";
                  return (
                    <td key={day.date} className={cellClass(day)}>
                      {day.state === "future" ? null : (
                        // Keyboard users open the same card from the date above.
                        <button type="button" className="sheet-cell" tabIndex={-1} title={`Show ${shortDate(day.date)}`} onClick={() => setSelected(day.date)}>
                          {text === "–" ? <span aria-label="no work record">–</span> : text}
                        </button>
                      )}
                    </td>
                  );
                })}
                <td className="sheet-total">{hoursValue(total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="sheet-key small muted">
        <li><i className="key is-weekend" /> Weekend</li>
        <li><i className="key is-missing" /> – Scheduled day with no work record (a reporting gap, not proof of absence)</li>
        {sheet.complete ? null : <li><i className="key is-future" /> Not yet reached</li>}
      </ul>
      <div className="sheet-sign">
        <span>Employee signature</span><span>Date</span><span />
        <strong>Supervisor approval</strong><span /><span />
        <span>Supervisor’s name</span><span>Supervisor signature</span><span>Date</span>
      </div>
      {day ? <DayCard day={day} person={person.fullName} activities={activities.filter((a) => a.workDate === day.date)} colours={colours} editable={editable} onClose={() => setSelected(null)} /> : null}
    </article>
  );
}
