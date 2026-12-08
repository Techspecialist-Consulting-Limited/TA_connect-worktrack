"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { hours, monthName, plural, shortDate } from "@/lib/format";
import { TIMESHEET_ORDER, visibleMetrics, type MetricKey } from "@/lib/reporting/metrics";
import type { SheetDay, Timesheet } from "@/lib/reporting/timesheet";
import { Modal } from "../ui/Modal";
import { MetricCard, Metrics } from "../ui/Page";

const HINTS: Partial<Record<MetricKey, string>> = {
  worked: "All hours in the month’s work reports, including overtime.",
  outstanding: "Scheduled hours on days already over that no work report covers. Leave is excluded. This reflects reporting only, not attendance.",
  leave: "Working days of leave already taken. Not counted as hours worked.",
  overtime: "Reported hours above each day’s standard working hours.",
};

/** The figure each card's dates add up to. */
const PER_DAY: Partial<Record<MetricKey, (day: SheetDay) => number>> = {
  outstanding: (d) => d.unreported,
  leave: (d) => d.leave,
  overtime: (d) => d.overtime,
};

/**
 * The month's figures above a timesheet. Only those with something to say show. Each opens what
 * it is made of: the month for hours worked, and the dates for the others.
 */
export function TimesheetTiles({ sheet, dayAddress }: { sheet: Timesheet; dayAddress: string }) {
  const router = useRouter();
  const [open, setOpen] = useState<MetricKey | null>(null);
  const { totals } = sheet;
  const metrics = visibleMetrics({ worked: totals.actual, outstanding: totals.unreported, leave: totals.leaveTaken.length, overtime: totals.overtime }, TIMESHEET_ORDER, "worked");
  const visit = (date: string, tab: "day" | "month") => router.push(`${dayAddress}${dayAddress.includes("?") ? "&" : "?"}day=${date}&tab=${tab}`, { scroll: false });
  const value = open ? PER_DAY[open] : undefined;
  const days = value ? sheet.days.filter((d) => value(d) > 0 && (open !== "leave" || totals.leaveTaken.includes(d.date))) : [];
  // Leave is counted in days: its dates need no figure beside them.
  const figure = (day: SheetDay) => (open === "leave" ? null : <strong className="num">{hours(value!(day))}</strong>);
  const title = metrics.find((m) => m.key === open)?.label ?? "";

  return (
    <>
      <Metrics className="no-print">
        {metrics.map((m) => (
          <MetricCard
            key={m.key}
            tone={m.key === "worked" ? "accent" : m.key === "outstanding" ? "warn" : undefined}
            label={m.label}
            value={m.value}
            unit={m.unit}
            hint={HINTS[m.key]}
            onSelect={m.key === "worked" ? (totals.actual ? () => visit(`${sheet.month}-01`, "month") : undefined) : () => setOpen(m.key)}
          />
        ))}
      </Metrics>
      {value ? (
        <Modal
          title={title}
          subtitle={`${monthName(sheet.month)}${open === "outstanding" && !sheet.complete ? ", up to yesterday" : ""}`}
          onClose={() => setOpen(null)}
          footer={<button type="button" className="btn" autoFocus onClick={() => setOpen(null)}>Close</button>}
        >
          <ul className="date-hours">
            {days.map((day) => (
              <li key={day.date}>
                {day.upcoming ? (
                  <span><span>{shortDate(day.date)}</span>{figure(day)}</span>
                ) : (
                  <button type="button" onClick={() => { setOpen(null); visit(day.date, "day"); }}><span>{shortDate(day.date)}</span>{figure(day)}</button>
                )}
              </li>
            ))}
            <li className="date-hours-total"><span><span>Total</span><strong className="num">{open === "leave" ? plural(days.length, "day") : hours(days.reduce((sum, d) => sum + value(d), 0))}</strong></span></li>
          </ul>
        </Modal>
      ) : null}
    </>
  );
}
