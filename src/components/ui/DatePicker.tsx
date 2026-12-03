"use client";

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { addDays, longDate } from "@/lib/dates";
import { mediumDate, monthName, shortDate } from "@/lib/format";
import { shiftMonth } from "@/lib/reporting/timesheet";
import { Calendar, MonthGrid } from "./Calendar";
import { usePopover } from "./Popover";

/** A button showing a date, opening the calendar. */
export function DatePicker({ value, today, min, max, onChange, label, labelId, placeholder = "Choose a date", invalid, format = "medium", className, align, display }: {
  value: string;
  today: string;
  min?: string;
  max?: string;
  onChange: (date: string) => void;
  label: string;
  labelId?: string;
  placeholder?: string;
  invalid?: boolean;
  format?: "medium" | "long" | "short";
  className?: string;
  align?: "start" | "end";
  /** Shown on the button in place of the date, such as the week it falls in. */
  display?: string;
}) {
  const pop = usePopover({ align });
  const shown = display && value ? display : !value ? placeholder : format === "long" ? longDate(value) : format === "short" ? `${shortDate(value)} ${value.slice(0, 4)}` : mediumDate(value);
  return (
    <>
      <button
        type="button"
        {...pop.trigger}
        className={["select", "date-trigger", className].filter(Boolean).join(" ")}
        aria-haspopup="dialog"
        aria-label={labelId ? undefined : `${label}: ${value ? longDate(value) : "not set"}`}
        aria-labelledby={labelId ? `${labelId} ${pop.panel.id}-value` : undefined}
        data-invalid={invalid || undefined}
      >
        <CalendarDays size={16} aria-hidden="true" />
        <span id={`${pop.panel.id}-value`} className={value ? "select-value num" : "select-value is-placeholder"}>{shown}</span>
      </button>
      <div {...pop.panel} className="popover calendar-panel" role="dialog" aria-label={`${label}: calendar`}>
        {pop.open ? (
          <div>
            <Calendar value={value} today={today} min={min} max={max} onPick={(date) => { pop.close(); if (date !== value) onChange(date); }} />
          </div>
        ) : null}
      </div>
    </>
  );
}

/** One day back, the calendar, one day forward. */
export function DayStepper({ date, today, onChange }: { date: string; today: string; onChange: (date: string) => void }) {
  return (
    <div className="stepper">
      <button type="button" className="btn btn-icon" aria-label="Previous day" onClick={() => onChange(addDays(date, -1))}><ChevronLeft size={17} aria-hidden="true" /></button>
      <DatePicker label="Date" value={date} today={today} max={today} onChange={onChange} format="short" align="end" />
      <button type="button" className="btn btn-icon" aria-label="Next day" disabled={date >= today} onClick={() => onChange(addDays(date, 1))}><ChevronRight size={17} aria-hidden="true" /></button>
    </div>
  );
}

/** One month back, the month and year picker, one month forward. */
export function MonthStepper({ month, thisMonth, onChange }: { month: string; thisMonth: string; onChange: (month: string) => void }) {
  const pop = usePopover({ align: "end" });
  return (
    <div className="stepper">
      <button type="button" className="btn btn-icon" aria-label="Previous month" onClick={() => onChange(shiftMonth(month, -1))}><ChevronLeft size={17} aria-hidden="true" /></button>
      <button type="button" {...pop.trigger} className="select date-trigger month-trigger" aria-haspopup="dialog" aria-label={`Month: ${monthName(month)}`}>
        <CalendarDays size={16} aria-hidden="true" />
        <span className="select-value num">{monthName(month)}</span>
      </button>
      <div {...pop.panel} className="popover calendar-panel" role="dialog" aria-label="Choose a month">
        {pop.open ? (
          <div>
            <MonthGrid autoFocus month={month} max={thisMonth} onPick={(next) => { pop.close(); if (next !== month) onChange(next); }} />
          </div>
        ) : null}
      </div>
      <button type="button" className="btn btn-icon" aria-label="Next month" disabled={month >= thisMonth} onClick={() => onChange(shiftMonth(month, 1))}><ChevronRight size={17} aria-hidden="true" /></button>
    </div>
  );
}
