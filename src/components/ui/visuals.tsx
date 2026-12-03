/**
 * The small pictures the drill-down is built from. Each says one thing, carries its numbers in text
 * as well, and uses the shared state colours (green reported, amber short, indigo overtime).
 */
import { CircleCheck, TimerReset, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { hours, hoursValue, percent } from "@/lib/format";
import type { SheetDay } from "@/lib/reporting/timesheet";
import { Pill } from "./StatusPill";
import "./visuals.css";

/** The figure a drill-down opens with: the hours for the day, week or month, against the standard. */
export function TotalHours({ label, minutes, expected, overtime, unreported }: { label: string; minutes: number; expected: number; overtime: number; unreported: number }) {
  const scale = Math.max(minutes, expected, 1);
  return (
    <section className="total" aria-label={label}>
      <div className="total-main">
        <span className="total-label">{label}</span>
        <strong className="num">{hoursValue(minutes)}<small>h</small></strong>
      </div>
      <div className="total-side">
        {expected ? <span className="total-of">Scheduled: <b className="num">{hours(expected)}</b></span> : <span className="total-of">Not a working day</span>}
        {overtime > 0 ? (
          <Pill tone="warn" icon={<TimerReset size={14} aria-hidden="true" />}>Overtime: {hours(overtime)}</Pill>
        ) : unreported > 0 ? (
          <Pill tone="neutral" icon={<TriangleAlert size={14} aria-hidden="true" />}>Outstanding: {hours(unreported)}</Pill>
        ) : expected ? (
          <Pill tone="done" icon={<CircleCheck size={14} aria-hidden="true" />}>Fully Reported</Pill>
        ) : null}
      </div>
      {expected ? (
        <div className="total-meter" aria-hidden="true">
          <i style={{ width: `${(Math.min(minutes, expected) / scale) * 100}%` }} />
          {minutes > expected ? <i className="is-over" style={{ width: `${((minutes - expected) / scale) * 100}%` }} /> : null}
        </div>
      ) : null}
    </section>
  );
}

/** A share of days as a ring, with the figure in its middle. */
export function Ring({ value, label, sub, size = 84 }: { value: number | null; label: string; sub: string; size?: number }) {
  const radius = 34;
  const length = 2 * Math.PI * radius;
  const share = value === null ? 0 : Math.min(Math.max(value, 0), 1);
  return (
    <figure className="ring" role="img" aria-label={`${label}, ${sub}`}>
      <svg viewBox="0 0 84 84" width={size} height={size} aria-hidden="true">
        <circle cx="42" cy="42" r={radius} fill="none" stroke="var(--subtle)" strokeWidth="9" />
        {share > 0 ? <circle cx="42" cy="42" r={radius} fill="none" stroke="var(--accent)" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${share * length} ${length}`} transform="rotate(-90 42 42)" /> : null}
      </svg>
      <figcaption>
        <strong className="num">{label}</strong>
        <span>{sub}</span>
      </figcaption>
    </figure>
  );
}

export interface Slice {
  label: string;
  minutes: number;
  colour: string;
  /** Where choosing this share leads, and whether it is the one chosen. */
  href?: string;
  active?: boolean;
}

/** Where the time went: one bar split by programme, with each share written out. */
export function SplitBar({ slices }: { slices: Slice[] }) {
  const parts = slices.filter((s) => s.minutes > 0);
  const total = parts.reduce((sum, s) => sum + s.minutes, 0);
  if (!total) return <p className="split-empty">No hours reported</p>;
  return (
    <div className="split">
      <div className="split-bar" role="img" aria-label={parts.map((s) => `${s.label} ${percent(s.minutes, total)}`).join(", ")}>
        {parts.map((s) => s.href ? (
          <Link key={s.label} href={s.href} scroll={false} className="split-part" aria-label={`${s.label}: ${hours(s.minutes)}`} aria-current={s.active ? "true" : undefined} style={{ flexGrow: s.minutes, background: s.colour }} title={`${s.label}: ${hours(s.minutes)}`} />
        ) : (
          <i key={s.label} style={{ flexGrow: s.minutes, background: s.colour }} title={`${s.label}: ${hours(s.minutes)}`} />
        ))}
      </div>
      <ul className="split-legend">
        {parts.map((s) => (
          <li key={s.label}>
            <i style={{ background: s.colour }} aria-hidden="true" />
            <span className="split-name">{s.href ? <Link href={s.href} scroll={false} aria-current={s.active ? "true" : undefined}>{s.label}</Link> : s.label}</span>
            <span className="num">{hours(s.minutes)}</span>
            <span className="num split-share">{percent(s.minutes, total)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The last few days as a small line, with today's point marked. Every value is in the label too. */
export function Trend({ values, label }: { values: number[]; label: string }) {
  if (values.length < 2) return null;
  const top = Math.max(...values, 1);
  const x = (i: number) => 3 + (i / (values.length - 1)) * 94;
  const y = (v: number) => 25 - (v / top) * 21;
  const points = values.map((v, i) => `${x(i)},${y(v)}`).join(" ");
  return (
    <svg className="trend" viewBox="0 0 100 28" width="100" height="28" role="img" aria-label={label}>
      <title>{label}</title>
      <polygon points={`3,26 ${points} 97,26`} fill="var(--accent)" opacity="0.1" />
      <polyline points={points} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={x(values.length - 1)} cy={y(values.at(-1)!)} r="3" fill="var(--accent)" stroke="#fff" strokeWidth="1.5" />
    </svg>
  );
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const NAMES: Record<SheetDay["state"], string> = { recorded: "", missing: "no work report", off: "not a working day", open: "today, not yet reported", future: "upcoming day", leave: "on leave" };

function kind(day: SheetDay): string {
  if (day.state !== "recorded") return day.state;
  if (day.overtime > 0) return "over";
  return day.expected && day.actual < day.expected ? "short" : "ok";
}

/** The month at a glance: each day coloured by what happened on it. A day opens its details. */
export function MonthHeat({ days, blocked, href }: { days: SheetDay[]; blocked: Set<string>; href: (date: string) => string }) {
  const lead = (new Date(`${days[0].date}T00:00:00Z`).getUTCDay() + 6) % 7;
  return (
    <div className="heat-month">
      <div className="heat-grid" role="group" aria-label="Reporting Calendar">
        {WEEKDAYS.map((d) => <span key={d} className="heat-head">{d}</span>)}
        {Array.from({ length: lead }, (_, i) => <span key={`b${i}`} />)}
        {days.map((day) => {
          const k = kind(day);
          const label = `${day.date}: ${day.actual ? hours(day.actual) : NAMES[day.state]}${day.overtime ? `, ${hours(day.overtime)} overtime` : ""}${blocked.has(day.date) ? ", blocked work entries" : ""}`;
          const body = (
            <>
              <b>{day.day}</b>
              <span className="num">{day.actual ? hoursValue(day.actual) : day.state === "missing" ? "–" : day.state === "leave" ? "L" : ""}</span>
              {blocked.has(day.date) ? <i className="heat-blocked" aria-hidden="true" /> : null}
            </>
          );
          return day.upcoming ? (
            <span key={day.date} className={`heat-cell heat-${k}`} aria-label={label}>{body}</span>
          ) : (
            <Link key={day.date} href={href(day.date)} scroll={false} className={`heat-cell heat-${k}`} aria-label={label} title={label}>{body}</Link>
          );
        })}
      </div>
      <ul className="heat-key" aria-label="Key">
        <li><i className="heat-ok" /> Reported</li>
        <li><i className="heat-short" /> Below Scheduled Hours</li>
        <li><i className="heat-over" /> Overtime Hours</li>
        <li><i className="heat-missing" /> No Work Report</li>
        <li><i className="heat-leave" /> On Leave</li>
        <li><i className="heat-blocked-key" /> Blocked Work Entries</li>
      </ul>
    </div>
  );
}
