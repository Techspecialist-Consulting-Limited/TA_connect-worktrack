"use client";

import { useRouter } from "next/navigation";

/** A table row that opens when clicked anywhere. The link inside it serves the keyboard. */
export function ClickRow({ href, children }: { href: string; children: React.ReactNode }) {
  const router = useRouter();
  return (
    <tr
      className="row-link"
      onClick={(event) => {
        if (!(event.target as Element).closest("a, button")) router.push(href);
      }}
    >
      {children}
    </tr>
  );
}
