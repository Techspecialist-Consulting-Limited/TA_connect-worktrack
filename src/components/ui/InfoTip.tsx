"use client";

import { Info } from "lucide-react";
import { useId, useState } from "react";

/**
 * A metric's definition, shown on hover or keyboard focus and dismissed with Escape.
 * The text is also the button's description, so screen readers hear it without opening it.
 */
export function InfoTip({ label, children }: { label: string; children: React.ReactNode }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <span className="infotip" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        className="infotip-button"
        aria-label={`About ${label}`}
        aria-describedby={id}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => { if (e.key === "Escape" && open) { e.stopPropagation(); setOpen(false); } }}
      >
        <Info size={13} aria-hidden="true" />
      </button>
      <span role="tooltip" id={id} className="infotip-text" data-open={open ? "true" : undefined}>{children}</span>
    </span>
  );
}
