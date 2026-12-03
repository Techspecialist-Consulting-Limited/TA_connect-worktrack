import { CalendarOff, CircleCheck, CircleDashed, CircleMinus, Clock, OctagonAlert, TimerReset } from "lucide-react";
import { STATUS_LABELS, type Status } from "@/lib/work-log";

export type Tone = "done" | "progress" | "blocked" | "warn" | "neutral" | "leave";

/** A status in a pale tint, always with an icon and words so colour is never the only sign. */
export function Pill({ tone, icon, children }: { tone: Tone; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <span className={`pill pill-${tone}`}>
      {icon}
      {children}
    </span>
  );
}

const ACTIVITY = {
  completed: { tone: "done", Icon: CircleCheck },
  in_progress: { tone: "progress", Icon: CircleDashed },
  blocked: { tone: "blocked", Icon: OctagonAlert },
} as const;

export function StatusPill({ status }: { status: Status }) {
  const { tone, Icon } = ACTIVITY[status];
  return <Pill tone={tone} icon={<Icon size={14} aria-hidden="true" />}>{STATUS_LABELS[status]}</Pill>;
}

const REPORTING = {
  reported: { tone: "done", Icon: CircleCheck },
  partial: { tone: "warn", Icon: Clock },
  missing: { tone: "neutral", Icon: CircleMinus },
  off: { tone: "neutral", Icon: CircleMinus },
  leave: { tone: "leave", Icon: CalendarOff },
} as const;

/** Whether a person's day is recorded. The words come from the caller: they depend on the date. */
export function ReportingPill({ state, label }: { state: keyof typeof REPORTING; label: string }) {
  const { tone, Icon } = REPORTING[state];
  return <Pill tone={tone} icon={<Icon size={14} aria-hidden="true" />}>{label}</Pill>;
}

export function OvertimeNote({ children }: { children: React.ReactNode }) {
  return (
    <span className="overtime-note">
      <TimerReset size={13} aria-hidden="true" />
      {children}
    </span>
  );
}
