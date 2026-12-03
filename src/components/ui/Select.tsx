"use client";

import { Check, ChevronDown, ChevronRight, Search } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { usePopover } from "./Popover";

export interface Option {
  value: string;
  label: string;
  /** Other words the search should find it by. */
  keywords?: string;
  /** A colour dot, for a programme. */
  colour?: string;
  /** A line above the option, setting it apart from those before it. */
  divider?: boolean;
  /** A small tag beside the label. */
  tag?: string;
  /** The option opens something further, shown with a chevron. */
  opens?: boolean;
}

/**
 * The application's one dropdown: a button that opens a list, with a search box when the list
 * is long. Arrows, Home, End, Enter, Escape and typing a first letter all work.
 */
export function Select({ value, options, onChange, label, labelId, placeholder = "Choose", searchable, invalid, icon, className, align }: {
  value: string;
  options: Option[];
  onChange: (value: string) => void;
  /** The accessible name where no visible label points at it. */
  label?: string;
  labelId?: string;
  placeholder?: string;
  searchable?: boolean;
  invalid?: boolean;
  icon?: React.ReactNode;
  className?: string;
  align?: "start" | "end";
}) {
  const pop = usePopover({ matchWidth: true, align });
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const id = useId();
  const selected = options.find((o) => o.value === value);
  const term = query.trim().toLowerCase();
  const matches = term ? options.filter((o) => `${o.label} ${o.keywords ?? ""}`.toLowerCase().includes(term)) : options;
  const current = Math.min(active, matches.length - 1);

  // Each opening starts at the chosen option with an empty search.
  const [wasOpen, setWasOpen] = useState(false);
  if (pop.open !== wasOpen) {
    setWasOpen(pop.open);
    if (pop.open) {
      setQuery("");
      setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    }
  }
  useEffect(() => {
    if (pop.open) (searchable ? search.current : list.current)?.focus({ preventScroll: true });
  }, [pop.open, searchable]);
  useEffect(() => {
    if (pop.open) list.current?.querySelector(".is-active")?.scrollIntoView({ block: "nearest" });
  }, [pop.open, current]);

  const choose = (next: string) => {
    pop.close();
    if (next !== value) onChange(next);
  };

  function keys(event: React.KeyboardEvent) {
    const move = (index: number) => {
      event.preventDefault();
      setActive(Math.max(0, Math.min(index, matches.length - 1)));
    };
    if (event.key === "ArrowDown") move(current + 1);
    else if (event.key === "ArrowUp") move(current - 1);
    else if (event.key === "Home") move(0);
    else if (event.key === "End") move(matches.length - 1);
    else if (event.key === "Enter" || (event.key === " " && !searchable)) {
      event.preventDefault();
      if (matches[current]) choose(matches[current].value);
    } else if (event.key === "Tab") pop.close();
    else if (!searchable && event.key.length === 1) {
      const letter = event.key.toLowerCase();
      const after = matches.findIndex((o, i) => i > current && o.label.toLowerCase().startsWith(letter));
      const found = after >= 0 ? after : matches.findIndex((o) => o.label.toLowerCase().startsWith(letter));
      if (found >= 0) move(found);
    }
  }

  const activeId = matches[current] ? `${id}-${current}` : undefined;
  return (
    <>
      <button
        type="button"
        {...pop.trigger}
        className={["select", className].filter(Boolean).join(" ")}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={pop.open}
        aria-controls={`${id}-list`}
        aria-label={labelId ? undefined : label}
        aria-labelledby={labelId}
        aria-invalid={invalid || undefined}
        onKeyDown={(event) => {
          if (!pop.open && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
            event.preventDefault();
            pop.show();
          }
        }}
      >
        {icon}
        {selected?.colour ? <i className="dot" style={{ background: selected.colour }} /> : null}
        <span className={selected ? "select-value" : "select-value is-placeholder"}>{selected?.label ?? placeholder}</span>
        <ChevronDown size={16} className="select-caret" aria-hidden="true" />
      </button>
      <div {...pop.panel} className="popover select-panel">
        {pop.open ? (
          <div className="select-body">
            {searchable ? (
              <label className="select-search">
                <Search size={15} aria-hidden="true" />
                <input
                  ref={search}
                  type="text"
                  value={query}
                  autoComplete="off"
                  placeholder="Search"
                  role="combobox"
                  aria-label={`Search ${label ?? "options"}`}
                  aria-expanded="true"
                  aria-controls={`${id}-list`}
                  aria-activedescendant={activeId}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setActive(0);
                  }}
                  onKeyDown={keys}
                />
              </label>
            ) : null}
            <ul
              ref={list}
              id={`${id}-list`}
              role="listbox"
              aria-label={label}
              aria-labelledby={labelId}
              tabIndex={searchable ? -1 : 0}
              aria-activedescendant={searchable ? undefined : activeId}
              onKeyDown={searchable ? undefined : keys}
            >
              {matches.map((option, index) => (
                <li
                  key={option.value}
                  id={`${id}-${index}`}
                  role="option"
                  aria-selected={option.value === value}
                  className={[index === current ? "is-active" : "", option.divider && index > 0 ? "has-divider" : ""].filter(Boolean).join(" ") || undefined}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseMove={() => setActive(index)}
                  onClick={() => choose(option.value)}
                >
                  {option.colour ? <i className="dot" style={{ background: option.colour }} /> : null}
                  <span>{option.label}</span>
                  {option.tag ? <span className="option-tag">{option.tag}</span> : null}
                  {option.opens ? <ChevronRight size={15} className="option-opens" aria-hidden="true" /> : option.value === value ? <Check size={15} aria-hidden="true" /> : null}
                </li>
              ))}
            </ul>
            {matches.length ? null : <p className="select-empty">Nothing matches “{query}”</p>}
          </div>
        ) : null}
      </div>
    </>
  );
}
