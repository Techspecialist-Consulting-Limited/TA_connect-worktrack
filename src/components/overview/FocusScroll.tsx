"use client";

import { useEffect, useRef } from "react";

/** Brings the narrowed activities into view when a choice is made, so the effect of a click is seen. */
export function FocusScroll({ children, on }: { children: React.ReactNode; on: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!on) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    box.current?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "nearest" });
  }, [on]);
  return <div ref={box} className="drill-activities-box">{children}</div>;
}
