import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import Link from "next/link";

export interface Sorting {
  /** The address that sorts by this column, or reverses it when already chosen. */
  href?: string;
  /** In a client component: sorts in place instead. */
  onSelect?: () => void;
  direction: "ascending" | "descending" | null;
}

export function SortControl({ href, onSelect, direction, children }: Sorting & { children: React.ReactNode }) {
  const Icon = direction === "ascending" ? ArrowUp : direction === "descending" ? ArrowDown : ChevronsUpDown;
  const body = <>{children}<Icon size={13} aria-hidden="true" /></>;
  return href ? <Link href={href} scroll={false} className="sort">{body}</Link> : <button type="button" className="sort" onClick={onSelect}>{body}</button>;
}

export function SortHeading({ right, children, ...sorting }: Sorting & { right?: boolean; children: React.ReactNode }) {
  return (
    <th scope="col" className={right ? "right" : undefined} aria-sort={sorting.direction ?? undefined}>
      <SortControl {...sorting}>{children}</SortControl>
    </th>
  );
}
