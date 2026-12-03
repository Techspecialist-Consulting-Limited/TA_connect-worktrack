"use client";

import { ListFilter, RotateCcw } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { withQuery } from "@/lib/params";
import { usePopover } from "../ui/Popover";
import { Select, type Option } from "../ui/Select";

/**
 * The analytics filters, kept in a small panel so the page opens on its figures rather than on
 * a row of controls. Each choice applies at once and closes any window open over the page.
 */
export function ReportFilters({ teams, staff, programmes, values, reset }: {
  /** Offered to executives only: a supervisor's team is fixed. */
  teams?: Option[];
  staff: Option[];
  programmes: Option[];
  values: { team: string; staff: string; programme: string };
  reset: string[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const pop = usePopover({ align: "end" });
  const active = [values.team, values.staff, values.programme].filter(Boolean).length;
  const apply = (changes: Record<string, string | null>) => {
    const cleared = Object.fromEntries(reset.map((key) => [key, null]));
    start(() => router.replace(withQuery(pathname, Object.fromEntries(params.entries()), { ...cleared, ...changes }), { scroll: false }));
  };
  return (
    <>
      <button type="button" {...pop.trigger} className="btn" aria-haspopup="dialog" aria-busy={pending}>
        <ListFilter size={16} aria-hidden="true" /> Filters{active ? <span className="count-badge">{active}</span> : null}
      </button>
      <div {...pop.panel} className="popover filter-popover" role="dialog" aria-label="Filters">
        <div className="filter-popover-body">
          {teams ? (
            <label className="field">
              <span className="label">Team</span>
              {/* Changing team clears the staff member, who may not be in it. */}
              <Select label="Team" searchable value={values.team} options={[{ value: "", label: "All Teams" }, ...teams]} onChange={(team) => apply({ team, staff: null })} />
            </label>
          ) : null}
          <label className="field">
            <span className="label">Staff Member</span>
            <Select label="Staff Member" searchable value={values.staff} options={[{ value: "", label: "All Staff" }, ...staff]} onChange={(next) => apply({ staff: next })} />
          </label>
          <label className="field">
            <span className="label">Programme</span>
            <Select label="Programme" searchable value={values.programme} options={[{ value: "", label: "All Programmes" }, ...programmes]} onChange={(next) => apply({ programme: next })} />
          </label>
          {active ? (
            <button type="button" className="btn btn-quiet btn-small" onClick={() => apply({ team: null, staff: null, programme: null })}>
              <RotateCcw size={13} aria-hidden="true" /> Clear Filters
            </button>
          ) : null}
        </div>
      </div>
    </>
  );
}
