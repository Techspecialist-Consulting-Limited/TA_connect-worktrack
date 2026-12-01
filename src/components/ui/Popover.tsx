"use client";

import { useCallback, useId, useLayoutEffect, useRef, useState } from "react";

const GAP = 6;
const EDGE = 8;

/**
 * A panel anchored to the button that opens it. The browser's own popover puts it above
 * everything (windows included), closes it on Escape or an outside click and returns focus.
 * Placing it inside the screen is all that is left to do here.
 */
export function usePopover({ align = "start", matchWidth = false }: { align?: "start" | "end"; matchWidth?: boolean } = {}) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  const place = useCallback(() => {
    const box = panel.current;
    const anchor = trigger.current?.getBoundingClientRect();
    if (!box || !anchor) return;
    const screen = { width: document.documentElement.clientWidth, height: window.innerHeight };
    box.style.minWidth = matchWidth ? `${Math.min(anchor.width, screen.width - 2 * EDGE)}px` : "";
    box.style.maxHeight = "";
    const width = box.offsetWidth;
    const height = box.offsetHeight;
    const below = screen.height - anchor.bottom - GAP - EDGE;
    const above = anchor.top - GAP - EDGE;
    const upwards = height > below && above > below;
    const room = Math.max(upwards ? above : below, 160);
    const shown = Math.min(height, room);
    const left = align === "end" ? anchor.right - width : anchor.left;
    box.style.maxHeight = `${room}px`;
    box.style.left = `${Math.max(EDGE, Math.min(left, screen.width - width - EDGE))}px`;
    box.style.top = `${Math.max(EDGE, Math.min(upwards ? anchor.top - GAP - shown : anchor.bottom + GAP, screen.height - shown - EDGE))}px`;
    box.dataset.placed = upwards ? "above" : "below";
  }, [align, matchWidth]);

  useLayoutEffect(() => {
    if (!open) return;
    place();
    const watch = new ResizeObserver(place);
    if (panel.current?.firstElementChild) watch.observe(panel.current.firstElementChild);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      watch.disconnect();
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, place]);

  return {
    open,
    show: () => panel.current?.showPopover(),
    close: () => panel.current?.hidePopover(),
    trigger: { ref: trigger, popoverTarget: id, "aria-expanded": open },
    panel: {
      ref: panel,
      id,
      popover: "auto" as const,
      onToggle: (event: React.ToggleEvent<HTMLDivElement>) => {
        if (event.target !== event.currentTarget) return;
        const next = event.newState === "open";
        if (!next) delete event.currentTarget.dataset.placed;
        setOpen(next);
      },
    },
  };
}
