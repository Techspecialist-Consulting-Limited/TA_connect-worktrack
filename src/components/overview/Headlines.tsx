import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { Headline } from "@/lib/reporting/person";

/** The few plain facts a card opens with. Each one that has evidence behind it leads to it. */
export function Headlines({ items, href }: { items: Headline[]; href: (to: NonNullable<Headline["to"]>) => string }) {
  if (!items.length) return null;
  return (
    <ul className="headlines" aria-label="Key Metrics">
      {items.map((line) => (
        <li key={`${line.label}${line.text}`}>
          {line.to ? (
            <Link href={href(line.to)} scroll={false}>
              <span><span className="ticker-label">{line.label}:</span> {line.text}</span>
              <ChevronRight size={16} aria-hidden="true" />
            </Link>
          ) : (
            <span><span className="ticker-label">{line.label}:</span> {line.text}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
