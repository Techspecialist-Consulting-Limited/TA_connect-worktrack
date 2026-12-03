"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export interface TickerItem {
  label?: string;
  text: string;
  href?: string;
}

function Content({ item }: { item: TickerItem }) {
  return item.label ? <><span className="ticker-label">{item.label}:</span> {item.text}</> : <>{item.text}</>;
}

function Items({ items, hidden }: { items: TickerItem[]; hidden?: boolean }) {
  return (
    <ul className="ticker-list" aria-hidden={hidden || undefined}>
      {items.map((item) => (
        <li key={`${item.label}${item.text}`}>
          {item.href ? <Link href={item.href} scroll={false} tabIndex={hidden ? -1 : undefined}><Content item={item} /></Link> : <Content item={item} />}
        </li>
      ))}
    </ul>
  );
}

/**
 * The few facts worth reading first, as one line. When they do not fit they slide past,
 * slowly, and stop while pointed at or focused. With reduced motion they simply wrap.
 */
export function Ticker({ items }: { items: TickerItem[] }) {
  const box = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLDivElement>(null);
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    const check = () => {
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const fits = (first.current?.scrollWidth ?? 0) <= (box.current?.clientWidth ?? 0);
      setMoving(!calm && !fits);
    };
    check();
    const observer = new ResizeObserver(check);
    if (box.current) observer.observe(box.current);
    return () => observer.disconnect();
  }, [items]);

  if (!items.length) return null;
  const length = items.reduce((sum, item) => sum + (item.label?.length ?? 0) + item.text.length, 0);
  return (
    <div ref={box} className="ticker" data-moving={moving || undefined} role="region" aria-label="Key Metrics">
      <div className="ticker-track" style={{ ["--ticker-time" as string]: `${Math.max(14, Math.round(length * 0.35))}s` }}>
        <div ref={first} className="ticker-first"><Items items={items} /></div>
        {moving ? <Items items={items} hidden /> : null}
      </div>
    </div>
  );
}
