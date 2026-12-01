"use client";

import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { addMonths, calendarWeeks, clampDate, dateForKey } from "@/lib/calendar";
import { longDate } from "@/lib/dates";
import { monthName } from "@/lib/format";
import { monthDates } from "@/lib/reporting/timesheet";

const WEEKDAYS = [["Mo", "Monday"], ["Tu", "Tuesday"], ["We", "Wednesday"], ["Th", "Thursday"], ["Fr", "Friday"], ["Sa", "Saturday"], ["Su", "Sunday"]];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Twelve months of a year, with arrows for the years either side. Also the month picker. */
export function MonthGrid({ month, max, min, onPick, autoFocus }: { month: string; max?: string; min?: string; onPick: (month: string) => void; autoFocus?: boolean }) {
  const [year, setYear] = useState(Number(month.slice(0, 4)));
  const grid = useRef<HTMLDivElement>(null);
  const allowed = (key: string) => (!max || key <= max) && (!min || key >= min);
  useEffect(() => {
    if (autoFocus) grid.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus({ preventScroll: true });
  }, [autoFocus]);
  return (
    <div className="calendar">
      <div className="calendar-head">
        <button type="button" className="btn btn-quiet btn-icon" aria-label="Previous year" disabled={Boolean(min) && `${year - 1}-12` < min!} onClick={() => setYear(year - 1)}><ChevronLeft size={16} aria-hidden="true" /></button>
        <strong className="calendar-title num" aria-live="polite">{year}</strong>
        <button type="button" className="btn btn-quiet btn-icon" aria-label="Next year" disabled={Boolean(max) && `${year + 1}-01` > max!} onClick={() => setYear(year + 1)}><ChevronRight size={16} aria-hidden="true" /></button>
      </div>
      <div className="month-grid" ref={grid}>
        {MONTHS.map((name, index) => {
          const key = `${year}-${String(index + 1).padStart(2, "0")}`;
          return (
            <button key={key} type="button" disabled={!allowed(key)} aria-pressed={key === month} aria-label={monthName(key)} onClick={() => onPick(key)}>
              {name}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * A month of dates, Monday first. Dates are plain Lagos calendar strings, so no timezone can
 * move a choice to the day before. Arrows move by day and week, Page keys by month.
 */
export function Calendar({ value, today, min, max, onPick }: { value: string; today: string; min?: string; max?: string; onPick: (date: string) => void }) {
  const [focus, setFocus] = useState(() => clampDate(value || today, min, max));
  const [months, setMonths] = useState(false);
  const wanted = useRef(true);
  const grid = useRef<HTMLTableElement>(null);
  const month = focus.slice(0, 7);

  // The focused date takes the keyboard when the calendar opens and as keys move it.
  useEffect(() => {
    if (!wanted.current || months) return;
    wanted.current = false;
    grid.current?.querySelector<HTMLButtonElement>(`[data-date="${focus}"]`)?.focus({ preventScroll: true });
  }, [focus, months]);

  const move = (date: string, keep = false) => {
    wanted.current = keep;
    setFocus(clampDate(date, min, max));
  };

  if (months) {
    return (
      <MonthGrid
        autoFocus
        month={month}
        min={min?.slice(0, 7)}
        max={max?.slice(0, 7)}
        onPick={(next) => {
          wanted.current = true;
          const dates = monthDates(next);
          setFocus(clampDate(dates[Math.min(Number(focus.slice(8)), dates.length) - 1], min, max));
          setMonths(false);
        }}
      />
    );
  }

  return (
    <div className="calendar">
      <div className="calendar-head">
        <button type="button" className="btn btn-quiet btn-icon" aria-label="Previous month" disabled={Boolean(min) && `${month}-01` <= min!} onClick={() => move(addMonths(focus, -1))}><ChevronLeft size={16} aria-hidden="true" /></button>
        <button type="button" className="calendar-title" aria-label={`${monthName(month)}. Choose month and year`} onClick={() => setMonths(true)}>
          <span aria-live="polite">{monthName(month)}</span> <ChevronDown size={14} aria-hidden="true" />
        </button>
        <button type="button" className="btn btn-quiet btn-icon" aria-label="Next month" disabled={Boolean(max) && monthDates(month).at(-1)! >= max!} onClick={() => move(addMonths(focus, 1))}><ChevronRight size={16} aria-hidden="true" /></button>
      </div>
      <table
        ref={grid}
        role="grid"
        aria-label={monthName(month)}
        onKeyDown={(event) => {
          const next = dateForKey(focus, event.key, event.shiftKey);
          if (!next) return;
          event.preventDefault();
          move(next, true);
        }}
      >
        <thead>
          <tr>{WEEKDAYS.map(([short, full]) => <th key={short} scope="col" abbr={full}>{short}</th>)}</tr>
        </thead>
        <tbody>
          {calendarWeeks(month).map((week) => (
            <tr key={week[0]}>
              {week.map((date) => {
                const off = (min !== undefined && date < min) || (max !== undefined && date > max);
                return (
                  <td key={date} role="gridcell" aria-selected={date === value}>
                    <button
                      type="button"
                      data-date={date}
                      className={[date.slice(0, 7) !== month && "is-outside", date === today && "is-today", date === value && "is-selected"].filter(Boolean).join(" ") || undefined}
                      tabIndex={date === focus ? 0 : -1}
                      disabled={off}
                      aria-current={date === today ? "date" : undefined}
                      aria-label={longDate(date)}
                      onClick={() => onPick(date)}
                    >
                      {Number(date.slice(8))}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="calendar-foot">
        <button type="button" className="btn btn-quiet btn-small" disabled={(max !== undefined && today > max) || (min !== undefined && today < min)} onClick={() => onPick(today)}>Today</button>
      </div>
    </div>
  );
}
