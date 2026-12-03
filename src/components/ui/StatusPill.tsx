import { CalendarOff, CircleCheck, CircleDashed, CircleMinus, Clock, Hourglass, Moon, OctagonAlert, TimerReset } from "lucide-react";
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

// Green complete, indigo still to come today, amber owed from an earlier day, grey nothing
// expected or nothing yet, soft red on leave.
const REPORTING = {
  full: { tone: "done", Icon: CircleCheck },
  remaining: { tone: "progress", Icon: Hourglass },
  outstanding: { tone: "warn", Icon: Clock },
  awaiting: { tone: "neutral", Icon: CircleDashed },
  not_reported: { tone: "neutral", Icon: CircleMinus },
  off: { tone: "neutral", Icon: Moon },
  leave: { tone: "leave", Icon: CalendarOff },
} as const;

/** How far a person's day is reported. The words come from the caller: they carry the hours. */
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
