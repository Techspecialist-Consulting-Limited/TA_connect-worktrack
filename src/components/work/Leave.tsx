"use client";

import { CalendarOff, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { cancelLeaveAction, saveLeaveAction } from "@/app/(app)/actions";
import { addDays } from "@/lib/dates";
import { hours, mediumDate, plural } from "@/lib/format";
import { leaveSpan, leaveTense, validateLeave, type LeaveErrors, type LeavePeriod } from "@/lib/leave";
import type { Schedule } from "@/lib/schedule";
import { DatePicker } from "../ui/DatePicker";
import { Modal } from "../ui/Modal";
import "./leave.css";

const duration = (period: Pick<LeavePeriod, "startDate" | "endDate">, schedule: Schedule) => {
  const span = leaveSpan(period.startDate, period.endDate, schedule);
  return { days: plural(span.workingDays, "working day"), hours: hours(span.minutes) };
};

/** What "Others" in the programme list offers: for now, leave only. */
export function OtherEntries({ onClose, onLeave }: { onClose: () => void; onLeave: () => void }) {
  return (
    <Modal title="Other Entries" onClose={onClose} footer={<button type="button" className="btn" onClick={onClose}>Cancel</button>}>
      <ul className="other-entries">
        <li>
          <button type="button" className="other-entry" autoFocus onClick={onLeave}>
            <span className="other-entry-icon" aria-hidden="true"><CalendarOff size={17} /></span>
            <span className="other-entry-text"><strong>Leave</strong><span>Full scheduled working days</span></span>
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </li>
      </ul>
    </Modal>
  );
}

/** Records new leave, or changes a period already recorded. */
export function LeaveForm({ period, date, today, schedule, onClose, onSaved }: {
  period?: LeavePeriod;
  /** The date open on the Daily Log, used for both dates of new leave. */
  date: string;
  today: string;
  schedule: Schedule;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const ids = useId();
  const [start, setStart] = useState(period?.startDate ?? date);
  const [end, setEnd] = useState(period?.endDate ?? date);
  const [errors, setErrors] = useState<LeaveErrors>({});
  const [message, setMessage] = useState("");
  const [saving, startSaving] = useTransition();
  const span = end >= start ? leaveSpan(start, end, schedule) : null;

  const submit = () => {
    const found = validateLeave(start, end, schedule);
    setErrors(found);
    setMessage("");
    if (Object.keys(found).length) return;
    startSaving(async () => {
      try {
        const result = await saveLeaveAction({ id: period?.id, version: period?.version, startDate: start, endDate: end });
        if (!result.ok) {
          setErrors(result.fields ?? {});
          setMessage(result.message);
          return;
        }
        onSaved(period ? "Leave updated." : "Leave recorded.");
      } catch {
        setMessage("Connection failed. Nothing was saved. Try again.");
      }
    });
  };

  return (
    <Modal
      title={period ? "Edit Leave" : "Record Leave"}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="button" className="btn btn-primary" disabled={saving} onClick={submit}>{saving ? "Saving…" : period ? "Save Changes" : "Record Leave"}</button>
        </>
      }
    >
      <div className="leave-form">
        <div className="leave-dates">
          <div className="field">
            <span className="label" id={`${ids}-start`}>Start Date<i className="required" aria-hidden="true">*</i></span>
            <DatePicker label="Start Date" labelId={`${ids}-start`} value={start} today={today} max={addDays(today, 365)} invalid={Boolean(errors.startDate)}
              onChange={(next) => { setStart(next); if (end < next) setEnd(next); setErrors({}); }} />
            {errors.startDate ? <span className="error" role="alert">{errors.startDate}</span> : null}
          </div>
          <div className="field">
            <span className="label" id={`${ids}-end`}>End Date<i className="required" aria-hidden="true">*</i></span>
            <DatePicker label="End Date" labelId={`${ids}-end`} value={end} today={today} min={start} max={addDays(today, 365)} invalid={Boolean(errors.endDate)}
              onChange={(next) => { setEnd(next); setErrors({}); }} />
            {errors.endDate ? <span className="error" role="alert">{errors.endDate}</span> : null}
          </div>
        </div>
        <dl className="leave-span" aria-live="polite">
          <div><dt>Leave Duration</dt><dd>{span ? plural(span.workingDays, "working day") : "N/A"}</dd></div>
          <div><dt>Scheduled Hours Covered</dt><dd>{span ? hours(span.minutes) : "N/A"}</dd></div>
        </dl>
        <p className="muted small">Weekends and other non-working days are not counted.</p>
        {message ? <p className="error" role="alert">{message}</p> : null}
      </div>
    </Modal>
  );
}

/** In place of the work form, on a date covered by leave. */
export function LeaveCard({ period, date, today, schedule, onEdit, onSaved }: {
  period: LeavePeriod;
  date: string;
  today: string;
  schedule: Schedule;
  onEdit: () => void;
  onSaved: (message: string) => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [failure, setFailure] = useState("");
  const [busy, startCancel] = useTransition();
  const span = duration(period, schedule);
  const title = date === today ? "You are on leave" : date < today ? "Leave Recorded" : "Scheduled Leave";

  const cancel = () =>
    startCancel(async () => {
      try {
        const result = await cancelLeaveAction(period.id, period.version);
        if (!result.ok) return setFailure(result.message);
        setConfirming(false);
        onSaved("Leave cancelled.");
      } catch {
        setFailure("Connection failed. Nothing was changed.");
      }
    });

  return (
    <section className="leave-card" aria-labelledby="leave-card-title">
      <header>
        <span className="leave-mark" aria-hidden="true"><CalendarOff size={18} /></span>
        <h2 id="leave-card-title">{title}</h2>
      </header>
      <dl className="leave-span">
        <div><dt>Start Date</dt><dd>{mediumDate(period.startDate)}</dd></div>
        <div><dt>End Date</dt><dd>{mediumDate(period.endDate)}</dd></div>
        <div><dt>Leave Duration</dt><dd>{span.days}</dd></div>
        <div><dt>Scheduled Hours Covered</dt><dd>{span.hours}</dd></div>
      </dl>
      <div className="leave-actions">
        <button type="button" className="btn btn-primary" onClick={onEdit}>Edit Leave</button>
        <button type="button" className="btn" onClick={() => { setFailure(""); setConfirming(true); }}>Cancel Leave</button>
        <Link className="btn btn-quiet" href={`/timesheet?month=${date.slice(0, 7)}`}>View Timesheet</Link>
      </div>
      {confirming ? (
        <Modal
          title="Cancel Leave?"
          onClose={() => setConfirming(false)}
          footer={
            <>
              <span className="modal-note error" role="alert">{failure}</span>
              <button type="button" className="btn" autoFocus onClick={() => setConfirming(false)}>Keep Leave</button>
              <button type="button" className="btn btn-danger" disabled={busy} onClick={cancel}>{busy ? "Cancelling…" : "Cancel Leave"}</button>
            </>
          }
        >
          <p><strong>{mediumDate(period.startDate)} to {mediumDate(period.endDate)}</strong></p>
          <p className="muted">{span.days} ({span.hours}) will be removed from your leave. Work can then be reported on these dates.</p>
        </Modal>
      ) : null}
    </section>
  );
}

/** Read-only details of leave: one period from a timesheet cell, or each period behind a staff list's tag. */
export function LeaveDetails({ periods, person, schedule, today, onClose }: {
  periods: Pick<LeavePeriod, "startDate" | "endDate">[];
  person: { fullName: string; jobTitle: string; staffCode?: string };
  schedule: Schedule;
  today: string;
  onClose: () => void;
}) {
  return (
    <Modal title="Leave Details" subtitle={`${person.fullName}, ${person.jobTitle}`} onClose={onClose} footer={<button type="button" className="btn" autoFocus onClick={onClose}>Close</button>}>
      {periods.map((period) => {
        const span = duration(period, schedule);
        const tense = leaveTense(period, today);
        return (
          <dl key={period.startDate} className="leave-span leave-details">
            {person.staffCode ? <div><dt>Staff ID</dt><dd>{person.staffCode}</dd></div> : null}
            <div><dt>Status</dt><dd><span className="pill pill-leave">{tense === "scheduled" ? "Scheduled Leave" : tense === "current" ? "On Leave" : "Leave Recorded"}</span></dd></div>
            <div><dt>Start Date</dt><dd>{mediumDate(period.startDate)}</dd></div>
            <div><dt>End Date</dt><dd>{mediumDate(period.endDate)}</dd></div>
            <div><dt>Leave Duration</dt><dd>{span.days}</dd></div>
            <div><dt>Scheduled Hours Covered</dt><dd>{span.hours}</dd></div>
          </dl>
        );
      })}
    </Modal>
  );
}
