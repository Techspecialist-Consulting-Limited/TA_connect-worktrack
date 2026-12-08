"use client";

import { ChevronDown, Ellipsis } from "lucide-react";
import { useEffect } from "react";
import { usePopover } from "./Popover";

export interface MenuItem {
  label: string;
  icon: React.ReactNode;
  danger?: boolean;
  onSelect: () => void;
}

/** The "…" button of a row, or a button with words, and the actions behind it. */
export function Menu({ label, items, text }: { label: string; items: MenuItem[]; text?: React.ReactNode }) {
  const pop = usePopover({ align: "end" });
  const panel = pop.panel.ref;
  const buttons = () => Array.from(panel.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? []);
  useEffect(() => {
    if (pop.open) panel.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus({ preventScroll: true });
  }, [pop.open, panel]);
  return (
    <>
      <button type="button" {...pop.trigger} className={text ? "btn" : "btn btn-quiet btn-icon"} aria-haspopup="menu" aria-label={text ? undefined : label}>
        {text ? <>{text}<ChevronDown size={15} aria-hidden="true" /></> : <Ellipsis size={18} aria-hidden="true" />}
      </button>
      <div {...pop.panel} className="popover menu">
        {pop.open ? (
          <div
            role="menu"
            aria-label={label}
            onKeyDown={(event) => {
              const all = buttons();
              const index = all.indexOf(document.activeElement as HTMLButtonElement);
              const next = event.key === "ArrowDown" ? index + 1 : event.key === "ArrowUp" ? index - 1 : event.key === "Home" ? 0 : event.key === "End" ? all.length - 1 : null;
              if (event.key === "Tab") pop.close();
              if (next === null) return;
              event.preventDefault();
              all[(next + all.length) % all.length]?.focus();
            }}
          >
            {items.map((item) => (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                className={item.danger ? "is-danger" : undefined}
                onClick={() => {
                  // Focus returns to the row's button first, so a window opened next hands it back there.
                  pop.close();
                  item.onSelect();
                }}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </>
  );
}
