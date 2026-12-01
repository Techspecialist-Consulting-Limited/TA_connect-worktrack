import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import Link from "next/link";

export interface Sorting {
  /** The address that sorts by this column, or reverses it when already chosen. */
  href: string;
  direction: "ascending" | "descending" | null;
}

export function SortHeading({ href, direction, right, children }: Sorting & { right?: boolean; children: React.ReactNode }) {
  const Icon = direction === "ascending" ? ArrowUp : direction === "descending" ? ArrowDown : ChevronsUpDown;
  return (
    <th scope="col" className={right ? "right" : undefined} aria-sort={direction ?? undefined}>
      <Link href={href} scroll={false} className="sort">
        {children}
        <Icon size={13} aria-hidden="true" />
      </Link>
    </th>
  );
}
