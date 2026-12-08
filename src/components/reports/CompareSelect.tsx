"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { withQuery } from "@/lib/params";
import { COMPARISONS, type Comparison } from "@/lib/reporting/teams";
import { Select } from "../ui/Select";

/** The measure the teams are compared by. Changing it redraws the same chart. */
export function CompareSelect({ value, options }: { value: Comparison; options: Comparison[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  return (
    <Select
      label="Compare Teams By"
      className="compare-select"
      value={value}
      options={options.map((key) => ({ value: key, label: COMPARISONS[key].label }))}
      onChange={(next) => router.replace(withQuery(pathname, Object.fromEntries(params.entries()), { compare: next }), { scroll: false })}
    />
  );
}
