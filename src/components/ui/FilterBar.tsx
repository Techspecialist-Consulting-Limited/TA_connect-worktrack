"use client";

import { LoaderCircle, RotateCcw, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState, useTransition } from "react";
import { withQuery } from "@/lib/params";
import { DatePicker } from "./DatePicker";
import { Select, type Option } from "./Select";

type Values = Record<string, string>;
const Filters = createContext<{ values: Values; apply: (changes: Values) => void } | null>(null);

function useFilters() {
  const found = useContext(Filters);
  if (!found) throw new Error("A filter control belongs inside a FilterBar.");
  return found;
}

/**
 * Filters kept in the page's address, so a view can be reloaded and shared. Choosing applies
 * at once and typing after a pause; the page stays in place while it updates.
 */
export function FilterBar({ path, values, children, summary, active = 0, clear = [] }: {
  path: string;
  values: Values;
  children: React.ReactNode;
  /** What the filters have found, such as "36 people". */
  summary?: React.ReactNode;
  /** How many filters are narrowing the view, and which address entries "Reset" removes. */
  active?: number;
  clear?: string[];
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const latest = useRef(values);
  const signature = JSON.stringify(values);
  useEffect(() => {
    latest.current = JSON.parse(signature) as Values;
  }, [signature]);

  const apply = (changes: Values) => {
    const next: Values = { ...latest.current, ...changes };
    delete next.page;
    for (const key of Object.keys(next)) if (!next[key]) delete next[key];
    latest.current = next;
    start(() => router.replace(withQuery(path, next), { scroll: false }));
  };

  const reset = active ? (
    <button type="button" className="btn btn-quiet btn-small filter-reset" onClick={() => apply(Object.fromEntries(clear.map((key) => [key, ""])))}>
      <RotateCcw size={13} aria-hidden="true" /> Reset {active === 1 ? "filter" : `${active} filters`}
    </button>
  ) : null;

  return (
    <Filters value={{ values, apply }}>
      <div className="filterbar" role="search" aria-busy={pending}>
        <div className="filterbar-controls">
          {children}
          {summary ? null : reset}
          {pending && !summary ? <LoaderCircle size={16} className="spin filter-pending" aria-label="Updating" /> : null}
        </div>
        {summary ? (
          <div className="filterbar-summary">
            <span aria-live="polite">
              {pending ? <LoaderCircle size={14} className="spin" aria-hidden="true" /> : null}
              {summary}
            </span>
            {reset}
          </div>
        ) : null}
      </div>
    </Filters>
  );
}

export function FilterSelect({ name, label, all, options, searchable, fallback, grow }: {
  name: string;
  label: string;
  /** The first option, meaning no filter. Omit where one option must always be chosen. */
  all?: string;
  options: Option[];
  searchable?: boolean;
  /** What is in force while the address says nothing. */
  fallback?: string;
  grow?: boolean;
}) {
  const { values, apply } = useFilters();
  return (
    <div className={grow ? "filter filter-wide" : "filter"}>
      <span className="filter-label" aria-hidden="true">{label}</span>
      <Select
        label={label}
        searchable={searchable}
        value={values[name] ?? fallback ?? ""}
        options={all ? [{ value: "", label: all }, ...options] : options}
        onChange={(next) => apply({ [name]: next })}
      />
    </div>
  );
}

export function FilterSearch({ name, label, placeholder }: { name: string; label: string; placeholder: string }) {
  const { values, apply } = useFilters();
  const stored = values[name] ?? "";
  const [text, setText] = useState(stored);
  const [seen, setSeen] = useState(stored);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // An address changed from elsewhere (Reset, Back) replaces what is typed.
  if (stored !== seen) {
    setSeen(stored);
    if (stored !== text.trim()) setText(stored);
  }
  useEffect(() => () => clearTimeout(timer.current), []);
  const send = (value: string, wait: number) => {
    setText(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => apply({ [name]: value.trim() }), wait);
  };
  return (
    <div className="filter filter-search">
      <span className="filter-label" aria-hidden="true">{label}</span>
      <span className="search">
        <Search size={16} aria-hidden="true" />
        <input type="text" role="searchbox" aria-label={label} placeholder={placeholder} value={text} autoComplete="off" maxLength={200}
          onChange={(event) => send(event.target.value, 350)}
          onKeyDown={(event) => event.key === "Enter" && send(text, 0)} />
        {text ? (
          <button type="button" aria-label="Clear search" onClick={() => send("", 0)}><X size={14} aria-hidden="true" /></button>
        ) : null}
      </span>
    </div>
  );
}

export function FilterDate({ name, label, today, min, max, fallback, placeholder = "Any date" }: {
  name: string;
  label: string;
  today: string;
  min?: string;
  max?: string;
  fallback?: string;
  placeholder?: string;
}) {
  const { values, apply } = useFilters();
  return (
    <div className="filter filter-date">
      <span className="filter-label" aria-hidden="true">{label}</span>
      <DatePicker label={label} placeholder={placeholder} value={values[name] ?? fallback ?? ""} today={today} min={min} max={max ?? today} onChange={(next) => apply({ [name]: next })} />
    </div>
  );
}
