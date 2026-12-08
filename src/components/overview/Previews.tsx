import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { hours, hoursValue, percent, shortDate } from "@/lib/format";
import type { SheetDay } from "@/lib/reporting/timesheet";
import type { Slice } from "../ui/visuals";

/** A small picture of a breakdown. Choosing the card opens it in full over this one. */
export function ViewCard({ href, title, summary, children }: { href: string; title: string; summary: string; children: React.ReactNode }) {
  return (
    <Link className="view-card" href={href} scroll={false} aria-label={`${title}. ${summary}. View Details`}>
      <span className="view-card-head">
        <strong>{title}</strong>
        <ChevronRight size={16} aria-hidden="true" />
      </span>
      <span className="view-card-body" aria-hidden="true">{children}</span>
    </Link>
  );
}

const STATE_WORDS: Record<SheetDay["state"], string> = { recorded: "", missing: "Not reported", off: "Non-working day", open: "Not yet reported", future: "Upcoming", leave: "On leave" };

/** A week's hours, one column a day. A day without hours says why: not reported, leave, not working or still to come. */
export function WeekColumns({ days }: { days: SheetDay[] }) {
  const top = Math.max(...days.map((d) => d.actual), ...days.map((d) => d.expected), 1);
  return (
    <span className="week-columns">
      {days.map((day) => (
        <span key={day.date} className={`is-${day.state}`} title={`${shortDate(day.date)}: ${day.actual ? hours(day.actual) : STATE_WORDS[day.state]}`}>
          <em className="num">{day.actual ? hoursValue(day.actual) : day.state === "leave" ? "L" : day.state === "missing" ? "–" : ""}</em>
          <i><b style={{ height: `${(day.actual / top) * 100}%` }} /></i>
          <span>{day.weekday}</span>
        </span>
      ))}
    </span>
  );
}

/** Hours by programme: one bar, then the largest shares in words. */
export function ProgrammeShares({ slices, limit = 4 }: { slices: Slice[]; limit?: number }) {
  const parts = slices.filter((s) => s.minutes > 0);
  const total = parts.reduce((sum, s) => sum + s.minutes, 0);
  if (!total) return <span className="muted small">No hours reported</span>;
  return (
    <span className="shares">
      <span className="mini-split">{parts.map((s) => <i key={s.label} style={{ flexGrow: s.minutes, background: s.colour }} />)}</span>
      {parts.slice(0, limit).map((s) => (
        <span key={s.label} className="shares-row">
          <i style={{ background: s.colour }} />
          <span>{s.label}</span>
          <span className="num">{hours(s.minutes)}</span>
          <span className="num muted">{percent(s.minutes, total)}</span>
        </span>
      ))}
      {parts.length > limit ? <span className="muted small">+{parts.length - limit} more</span> : null}
    </span>
  );
}
