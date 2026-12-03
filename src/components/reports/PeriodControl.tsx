"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { addDays } from "@/lib/dates";
import { withQuery } from "@/lib/params";
import { mondayOf, PERIOD_LABELS, type Period, type Range } from "@/lib/reporting/period";
import { DatePicker, DayStepper, MonthStepper } from "../ui/DatePicker";

const short = (key: string, year = false) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "short", ...(year ? { year: "numeric" } : {}) }).format(new Date(`${key}T00:00:00Z`));

/**
 * The reporting period: Daily, Weekly or Monthly (and, where offered, Custom dates), with the
 * control that suits it. It lives in the address, so every figure on the page follows it and a
 * window opened from the page keeps it. Changing it closes the windows named in `reset`.
 */
export function PeriodControl({ period, anchor, today, range, periods = ["day", "week", "month"], reset = [] }: {
  period: Period;
  anchor: string;
  today: string;
  range: Range;
  periods?: Period[];
  reset?: string[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const query = Object.fromEntries(params.entries());
  const cleared = Object.fromEntries(reset.map((key) => [key, null]));
  const href = (changes: Record<string, string | null>) => withQuery(pathname, query, { ...cleared, ...changes });
  const go = (changes: Record<string, string | null>) => router.replace(href(changes), { scroll: false });
  const date = (next: string) => go({ date: next });

  return (
    <div className="period-control">
      <nav className="toggle period-tabs" aria-label="Reporting Period">
        {periods.map((p) => (
          <Link key={p} href={href({ period: p, from: null, to: null })} scroll={false} replace aria-current={p === period ? "true" : undefined}>{PERIOD_LABELS[p]}</Link>
        ))}
      </nav>
      {period === "day" ? <DayStepper date={anchor} today={today} onChange={date} /> : null}
      {period === "week" ? (
        <div className="stepper">
          <button type="button" className="btn btn-icon" aria-label="Previous week" onClick={() => date(addDays(range.from, -7))}><ChevronLeft size={17} aria-hidden="true" /></button>
          <DatePicker label="Week" value={anchor} today={today} max={today} onChange={(next) => date(mondayOf(next) > today ? today : next)} display={`${short(range.from)} to ${short(range.to, true)}`} align="end" />
          <button type="button" className="btn btn-icon" aria-label="Next week" disabled={addDays(range.from, 7) > today} onClick={() => date(addDays(range.from, 7))}><ChevronRight size={17} aria-hidden="true" /></button>
        </div>
      ) : null}
      {period === "month" ? <MonthStepper month={anchor.slice(0, 7)} thisMonth={today.slice(0, 7)} onChange={(month) => date(`${month}-01`)} /> : null}
      {period === "custom" ? (
        <div className="period-range">
          <DatePicker label="From" value={range.from} today={today} max={range.to} onChange={(from) => go({ from })} format="short" />
          <span className="muted small">to</span>
          <DatePicker label="To" value={range.to} today={today} min={range.from} max={today} onChange={(to) => go({ to })} format="short" align="end" />
        </div>
      ) : null}
    </div>
  );
}
