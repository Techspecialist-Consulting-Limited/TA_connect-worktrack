"use client";

import { useCallback, useState, useTransition } from "react";
import { deleteWorkLogAction } from "@/app/(app)/actions";
import { hours, shortDate } from "@/lib/format";
import type { Activity, Programme } from "@/lib/work-log";
import { Modal } from "../ui/Modal";
import { Toast, type ToastMessage } from "../ui/Toast";
import { WorkForm } from "./WorkForm";

/** Logging, editing and deleting, with their windows and the short confirmation afterwards. */
export function useWorkActions({ date, today, programmes, colours, titles, onViewDate }: {
  date: string;
  today: string;
  programmes: Programme[];
  colours: Record<string, string>;
  titles: string[];
  /** Offered after work is saved to a date other than the one on screen. */
  onViewDate?: (date: string) => void;
}) {
  const [form, setForm] = useState<{ record?: Activity } | null>(null);
  const [removing, setRemoving] = useState<Activity | null>(null);
  const [message, setMessage] = useState<ToastMessage | null>(null);
  const [failure, setFailure] = useState("");
  const [busy, startRemoving] = useTransition();
  const dismiss = useCallback(() => setMessage(null), []);

  const remove = () =>
    startRemoving(async () => {
      if (!removing) return;
      try {
        const result = await deleteWorkLogAction(removing.id, removing.version);
        if (!result.ok) return setFailure(result.message);
        setRemoving(null);
        setMessage({ text: "Activity deleted." });
      } catch {
        setFailure("The connection failed, so nothing was deleted.");
      }
    });

  const windows = (
    <>
      <Toast message={message} onDone={dismiss} />
      {form ? (
        <WorkForm
          record={form.record}
          date={date}
          today={today}
          programmes={programmes}
          colours={colours}
          titles={titles}
          onClose={() => setForm(null)}
          onSaved={(savedDate) => {
            const text = form.record ? "Changes saved" : "Work saved";
            setForm(null);
            // The screen stays on the date being looked at.
            setMessage(
              savedDate !== date && onViewDate
                ? { text: `${text} to ${shortDate(savedDate)}.`, action: { label: "View that day", onClick: () => onViewDate(savedDate) } }
                : { text: `${text}.` }
            );
          }}
        />
      ) : null}
      {removing ? (
        <Modal
          title="Delete this activity?"
          onClose={() => setRemoving(null)}
          footer={
            <>
              <span className="modal-note error" role="alert">{failure}</span>
              <button type="button" className="btn" onClick={() => setRemoving(null)}>Keep it</button>
              <button type="button" className="btn btn-danger" disabled={busy} onClick={remove}>{busy ? "Deleting…" : "Delete activity"}</button>
            </>
          }
        >
          <p><strong>{removing.title}</strong></p>
          <p className="muted">{shortDate(removing.workDate)}, {hours(removing.durationMinutes)}. It will no longer count in totals, timesheets or analytics.</p>
        </Modal>
      ) : null}
    </>
  );

  return {
    windows,
    log: () => setForm({}),
    edit: (record: Activity) => setForm({ record }),
    remove: (record: Activity) => {
      setFailure("");
      setRemoving(record);
    },
  };
}
