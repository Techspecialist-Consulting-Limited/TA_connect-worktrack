import Link from "next/link";
import { hours } from "@/lib/format";
import "./daybar.css";

export interface DaySegment {
  label: string;
  minutes: number;
  colour: string;
  /** Where choosing this programme leads, and whether it is the one chosen. */
  href?: string;
  active?: boolean;
}

/**
 * A day at a glance: each activity as a coloured block, set against the standard day. Time past
 * the standard line is overtime. Programme names are always shown, so colour is only an aid.
 */
export function DayBar({ segments, standard, legend = true }: { segments: DaySegment[]; standard: number; legend?: boolean }) {
  const parts = segments.filter((s) => s.minutes > 0);
  const total = parts.reduce((sum, s) => sum + s.minutes, 0);
  const scale = Math.max(total, standard, 1);
  const summary = `Hours Worked: ${hours(total)}${standard ? `, Scheduled: ${hours(standard)}` : ", not a working day"}${parts.length ? `: ${parts.map((s) => `${s.label} ${hours(s.minutes)}`).join(", ")}` : ""}`;
  return (
    <div className="daybar">
      <div className="daybar-track" role="img" aria-label={summary}>
        {parts.map((s) => s.href ? (
          <Link key={s.label} href={s.href} scroll={false} className="daybar-part" aria-current={s.active ? "true" : undefined} aria-label={`${s.label}: ${hours(s.minutes)}`} style={{ flexGrow: s.minutes, background: s.colour }} title={`${s.label}: ${hours(s.minutes)}`} />
        ) : (
          <i key={s.label} style={{ flexGrow: s.minutes, background: s.colour }} title={`${s.label}: ${hours(s.minutes)}`} />
        ))}
        {total < scale ? <span className="daybar-rest" style={{ flexGrow: scale - total }} /> : null}
        {standard && total ? <b className="daybar-mark" style={{ left: `${(standard / scale) * 100}%` }} title={`Scheduled Hours: ${hours(standard)}`} /> : null}
      </div>
      {legend && parts.length ? (
        <ul className="daybar-legend">
          {parts.map((s) => (
            <li key={s.label}>
              <i style={{ background: s.colour }} aria-hidden="true" />
              {s.href ? <Link href={s.href} scroll={false} aria-current={s.active ? "true" : undefined}>{s.label}</Link> : s.label}
              <span className="num">{hours(s.minutes)}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/** One programme's time for a list of activities, in the order they were recorded. */
export function daySegments(activities: { programme: string; programmeId: string; durationMinutes: number }[], colours: Record<string, string>): DaySegment[] {
  const byProgramme = new Map<string, DaySegment>();
  for (const a of activities) {
    const found = byProgramme.get(a.programmeId);
    if (found) found.minutes += a.durationMinutes;
    else byProgramme.set(a.programmeId, { label: a.programme, minutes: a.durationMinutes, colour: colours[a.programmeId] ?? "#7c8091" });
  }
  return [...byProgramme.values()];
}
