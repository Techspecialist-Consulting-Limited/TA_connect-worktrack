"use client";

import { useCallback, useState, useTransition } from "react";
import { deleteWorkLogAction } from "@/app/(app)/actions";
import { hours, shortDate } from "@/lib/format";
import type { Activity } from "@/lib/work-log";
import { Modal } from "../ui/Modal";
import { Toast, type ToastMessage } from "../ui/Toast";

/** Deleting an activity (with its confirmation) and the short message that follows any change. */
export function useWorkActions() {
  const [removing, setRemoving] = useState<Activity | null>(null);
  const [message, setMessage] = useState<ToastMessage | null>(null);
  const [failure, setFailure] = useState("");
  const [busy, startRemoving] = useTransition();
  const dismiss = useCallback(() => setMessage(null), []);
  const notify = useCallback((text: string) => setMessage({ text }), []);

  const remove = () =>
    startRemoving(async () => {
      if (!removing) return;
      try {
        const result = await deleteWorkLogAction(removing.id, removing.version);
        if (!result.ok) return setFailure(result.message);
        setRemoving(null);
        setMessage({ text: "Work entry deleted." });
      } catch {
        setFailure("Connection failed. Nothing was deleted.");
      }
    });

  const windows = (
    <>
      <Toast message={message} onDone={dismiss} />
      {removing ? (
        <Modal
          title="Delete Work Entry?"
          onClose={() => setRemoving(null)}
          footer={
            <>
              <span className="modal-note error" role="alert">{failure}</span>
              <button type="button" className="btn" onClick={() => setRemoving(null)}>Cancel</button>
              <button type="button" className="btn btn-danger" disabled={busy} onClick={remove}>{busy ? "Deleting…" : "Delete Work Entry"}</button>
            </>
          }
        >
          <p><strong>{removing.title}</strong></p>
          <p className="muted">{shortDate(removing.workDate)}, {hours(removing.durationMinutes)}. It will be removed from Hours Worked and the timesheet.</p>
        </Modal>
      ) : null}
    </>
  );

  return {
    windows,
    notify,
    remove: (record: Activity) => {
      setFailure("");
      setRemoving(record);
    },
  };
}
