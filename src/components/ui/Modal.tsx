"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef } from "react";

export type ModalSize = "dialog" | "card" | "form" | "drawer";

/**
 * A window built on the browser's own dialog, which traps focus and returns it to the control
 * that opened it. Escape and a click outside ask to close; the caller decides.
 */
export function Modal({ title, subtitle, leading, size = "dialog", onClose, children, footer }: {
  title: string;
  subtitle?: React.ReactNode;
  /** Shown before the title, such as a person's initials. */
  leading?: React.ReactNode;
  size?: ModalSize;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const pressedOutside = useRef(false);
  const heading = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={`modal modal-${size}`}
      aria-labelledby={heading}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={(event) => {
        // Handled here so a second Escape cannot force the window shut past an unsaved-changes question.
        // An open dropdown or calendar takes Escape first, wherever the focus is.
        if (event.key !== "Escape" || event.defaultPrevented || ref.current?.querySelector("[popover]:popover-open")) return;
        event.preventDefault();
        onClose();
      }}
      // Closes only when the press both starts and ends outside, so selecting text cannot lose a form.
      onMouseDown={(event) => {
        pressedOutside.current = event.target === ref.current;
      }}
      onClick={(event) => {
        if (pressedOutside.current && event.target === ref.current) onClose();
      }}
    >
      <div className="modal-frame">
        <header className="modal-head">
          {leading}
          <div className="modal-heading">
            <h2 id={heading}>{title}</h2>
            {subtitle ? <div className="modal-sub">{subtitle}</div> : null}
          </div>
          <button type="button" className="btn btn-quiet btn-icon" onClick={onClose} aria-label="Close">
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <div className="modal-body">{children}</div>
        {footer ? <footer className="modal-foot">{footer}</footer> : null}
      </div>
    </dialog>
  );
}
