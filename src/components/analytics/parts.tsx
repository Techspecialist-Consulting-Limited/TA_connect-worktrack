/** Pieces the analytics views share. */
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import Link from "next/link";
import { hours, mediumDate, monthName, shortDate } from "@/lib/format";
import type { Bucket, Grain } from "@/lib/reporting/analytics";
import type { Column } from "./Charts";
import type { LinkTo } from "./links";

/** How a figure compares with the earlier period. Direction is stated, not judged. */
export function Comparison({ now, before, kind = "change", unit = "" }: {
  now: number | null;
  before: number | null;
  /** "change" is a percentage, "points" a difference between two percentages, "count" a difference. */
  kind?: "change" | "points" | "count";
  unit?: string;
}) {
  if (now === null || before === null || (kind === "change" && !before)) return <span className="delta">No earlier figure to compare</span>;
  const difference = now - before;
  const value = kind === "change" ? (difference / before) * 100 : kind === "points" ? difference * 100 : difference;
  const rounded = Number(value.toFixed(kind === "count" ? 0 : 1));
  const Icon = rounded === 0 ? Minus : rounded > 0 ? ArrowUpRight : ArrowDownRight;
  const text = `${rounded > 0 ? "+" : ""}${rounded.toLocaleString("en-GB")}${kind === "change" ? "%" : kind === "points" ? " points" : unit}`;
  return (
    <span className="delta num">
      <Icon size={14} aria-hidden="true" />
      {rounded === 0 ? "No change" : text} on the earlier period
    </span>
  );
}

export const share = (value: number | null, digits = 0) => (value === null ? "N/A" : `${(value * 100).toFixed(digits)}%`);

export const bucketTitle = (bucket: Bucket, grain: Grain) =>
  grain === "month" ? monthName(bucket.key) : grain === "week" ? `${mediumDate(bucket.from)} to ${mediumDate(bucket.to)}` : shortDate(bucket.key);

const bucketTick = (bucket: Bucket, grain: Grain) =>
  grain === "month" ? monthName(bucket.key).slice(0, 3) : grain === "week" ? shortDate(bucket.from).replace(/^\w+ /, "") : String(Number(bucket.key.slice(8)));

/** Chart columns of recorded time, each opening the records behind it. */
export const timeColumns = (buckets: Bucket[], grain: Grain, link: LinkTo, values: (bucket: Bucket) => number[] = (b) => [b.minutes]): Column[] =>
  buckets.map((bucket) => ({
    key: bucket.key,
    tick: bucketTick(bucket, grain),
    title: bucketTitle(bucket, grain),
    values: values(bucket),
    href: link({ view: "records", range: "custom", from: bucket.from, to: bucket.to, by: null }),
  }));

export const coverageColumns = (buckets: (Bucket & { coverage: number | null })[], grain: Grain, programme: boolean): Column[] =>
  buckets.map((bucket) => ({
    key: bucket.key,
    tick: bucketTick(bucket, grain),
    title: bucketTitle(bucket, grain),
    values: bucket.coverage === null ? null : [Math.round(bucket.coverage * 1000) / 10],
    empty: programme ? "Not shown for one programme" : "No completed working day",
  }));

export const hourAxis = (minutes: number) => hours(Math.round(minutes));

export function GrainToggle({ by, link }: { by: Grain; link: LinkTo }) {
  return (
    <nav className="toggle" aria-label="Group charts by">
      {(["day", "week", "month"] as const).map((value) => (
        <Link key={value} href={link({ by: value })} scroll={false} aria-current={by === value ? "true" : undefined}>{value[0].toUpperCase() + value.slice(1)}</Link>
      ))}
    </nav>
  );
}
