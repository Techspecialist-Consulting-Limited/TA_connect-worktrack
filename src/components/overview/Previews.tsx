import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { SheetDay } from "@/lib/reporting/timesheet";
import type { Slice } from "../ui/visuals";

/**
 * A chart's small picture and one line about what it holds, so a person knows what they are
 * about to open. Choosing the card opens the chart itself over this one.
 */
export function ViewCard({ href, title, lines, children }: { href: string; title: string; lines: string[]; children: React.ReactNode }) {
  return (
    <Link className="view-card" href={href} scroll={false} aria-label={`${title}. ${lines.join(". ")}. Open`}>
      <span className="view-card-head">
        <strong>{title}</strong>
        <ChevronRight size={16} aria-hidden="true" />
      </span>
      <span className="view-card-mini" aria-hidden="true">{children}</span>
      <span className="view-card-lines">{lines.map((line) => <span key={line}>{line}</span>)}</span>
    </Link>
  );
}

/** The hours of each day as tiny columns. */
export function MiniColumns({ values, standard }: { values: number[]; standard?: number }) {
  const top = Math.max(...values, standard ?? 0, 1);
  const width = values.length * 10;
  return (
    <svg className="mini mini-columns" viewBox={`0 0 ${width} 30`} preserveAspectRatio="none" width="100%" height="30">
      {values.map((v, i) => {
        const h = v ? Math.max(3, (v / top) * 28) : 1.5;
        return <rect key={i} x={i * 10 + 1.5} y={30 - h} width={7} height={h} rx={1.5} fill={v ? "var(--accent)" : "var(--border-strong)"} />;
      })}
    </svg>
  );
}

function dayKind(day: SheetDay): string {
  if (day.state !== "recorded") return day.state === "open" ? "future" : day.state;
  if (day.overtime > 0) return "over";
  return day.expected && day.actual < day.expected ? "short" : "ok";
}

/** The month as a row of small squares, coloured as in the calendar. */
export function MiniDots({ days }: { days: SheetDay[] }) {
  return (
    <span className="mini-dots">
      {days.map((day) => <i key={day.date} className={`heat-${dayKind(day)}`} />)}
    </span>
  );
}

/** The programmes' shares as one bar. */
export function MiniSplit({ slices }: { slices: Slice[] }) {
  const parts = slices.filter((s) => s.minutes > 0);
  return (
    <span className="mini-split">
      {parts.map((s) => <i key={s.label} style={{ flexGrow: s.minutes, background: s.colour }} />)}
    </span>
  );
}
