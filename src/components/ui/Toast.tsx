"use client";

import { CircleCheck } from "lucide-react";
import { useEffect } from "react";

export interface ToastMessage {
  text: string;
  action?: { label: string; onClick: () => void };
}

/** A short confirmation, shown only after something has been stored. */
export function Toast({ message, onDone }: { message: ToastMessage | null; onDone: () => void }) {
  useEffect(() => {
    if (!message) return;
    // One offering an action stays long enough to be used.
    const timer = setTimeout(onDone, message.action ? 8000 : 4000);
    return () => clearTimeout(timer);
  }, [message, onDone]);
  return (
    <div className="toast" role="status" aria-live="polite">
      {message ? (
        <div>
          <CircleCheck size={17} aria-hidden="true" />
          <span>{message.text}</span>
          {message.action ? (
            <button type="button" onClick={() => { message.action!.onClick(); onDone(); }}>{message.action.label}</button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
