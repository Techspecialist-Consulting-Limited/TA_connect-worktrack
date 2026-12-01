"use client";

import { useId, useState } from "react";

const SHOWN = 5;

/**
 * A free-text title with the person's earlier titles offered underneath. The list waits for a
 * click, typing or the down arrow, so moving through the form never covers the next field.
 */
export function TitleField({ value, titles, onChange, invalid, labelId, maxLength }: {
  value: string;
  titles: string[];
  onChange: (title: string) => void;
  invalid?: boolean;
  labelId: string;
  maxLength: number;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const list = useId();
  const term = value.trim().toLowerCase();
  // A title already chosen in full needs no suggestions about itself.
  const exact = titles.some((t) => t.toLowerCase() === term);
  const matches = titles.filter((t) => exact || t.toLowerCase().includes(term)).filter((t) => t.toLowerCase() !== term).slice(0, SHOWN);
  const showing = open && matches.length > 0;

  const choose = (title: string) => {
    onChange(title);
    setOpen(false);
    setActive(-1);
  };

  return (
    <div className="combo">
      <input
        className="input"
        role="combobox"
        aria-labelledby={labelId}
        aria-expanded={showing}
        aria-controls={list}
        aria-autocomplete="list"
        aria-invalid={invalid || undefined}
        aria-activedescendant={showing && active >= 0 ? `${list}-${active}` : undefined}
        autoComplete="off"
        placeholder="For example, Training readiness review"
        value={value}
        maxLength={maxLength}
        onClick={() => setOpen(true)}
        onBlur={() => {
          setOpen(false);
          setActive(-1);
        }}
        onChange={(event) => {
          onChange(event.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            setOpen(true);
            setActive((i) => Math.min(Math.max(i + (event.key === "ArrowDown" ? 1 : -1), 0), matches.length - 1));
          } else if (event.key === "Enter" && showing && active >= 0) {
            event.preventDefault();
            choose(matches[active]);
          } else if (event.key === "Escape" && showing) {
            // Closes the list only; the form stays open.
            event.preventDefault();
            event.stopPropagation();
            setOpen(false);
          }
        }}
      />
      {showing ? (
        <div className="combo-list suggestions">
          <p aria-hidden="true">Used recently</p>
          <ul id={list} role="listbox" aria-label="Titles used recently">
            {matches.map((title, index) => (
              <li
                key={title}
                id={`${list}-${index}`}
                role="option"
                aria-selected={index === active}
                className={index === active ? "is-active" : undefined}
                // Keeps the input focused while the option is pressed.
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActive(index)}
                onClick={() => choose(title)}
              >
                {title}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
