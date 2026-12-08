"use client";

import { useState } from "react";
import type { LeavePeriod } from "@/lib/leave";
import type { Schedule } from "@/lib/schedule";
import { LeaveDetails } from "../work/Leave";

/** What a staff list needs to say who is on leave, and to open the details. */
export interface LeaveNote {
  label: string;
  periods: Pick<LeavePeriod, "startDate" | "endDate">[];
  schedule: Schedule;
  today: string;
}

/** A small tag beside a name. It opens the leave itself, never the row it sits in. */
export function LeaveTag({ note, person }: { note: LeaveNote; person: { fullName: string; jobTitle: string } }) {
  const [open, setOpen] = useState(false);
  return (
    // The window's clicks must not reach the row either.
    <span className="leave-tag-box" onClick={(event) => event.stopPropagation()}>
      <button type="button" className="leave-tag" aria-haspopup="dialog" aria-label={`${person.fullName}, ${note.label}. View leave details`} onClick={() => setOpen(true)}>{note.label}</button>
      {open ? <LeaveDetails periods={note.periods} person={person} schedule={note.schedule} today={note.today} onClose={() => setOpen(false)} /> : null}
    </span>
  );
}
