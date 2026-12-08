/**
 * Charts drawn with the page. Each mark is a link or can be focused to read its value, a
 * legend names every series where there is more than one, and the same figures are offered
 * as a table. "No value" is drawn differently from zero.
 */
import Link from "next/link";
import { hours } from "@/lib/format";

export interface Series {
  name: string;
  colour: string;
}

export interface Column {
  key: string;
  /** Under the column. */
  tick: string;
  /** The whole name of the column, for the tooltip and the table. */
  title: string;
  /** One value for each series, or null where there is nothing to measure. */
  values: number[] | null;
  /** The expected amount for this column, in the same units as the values: drawn behind them. */
  standard?: number;
  /** Days still to come: neither reported nor missing. */
  upcoming?: boolean;
  /** A further line for the tooltip, such as what is outstanding. */
  note?: string;
  /** Said instead of figures where there is no value. */
  empty?: string;
  href?: string;
}

/** A round number at or above the largest value, so the gridlines read cleanly. */
export function niceCeiling(value: number): number {
  if (value <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 2.5, 4, 5, 8, 10].map((step) => step * power).find((step) => step >= value)!;
}

export function Legend({ series, children }: { series?: Series[]; children?: React.ReactNode }) {
  return (
    <ul className="legend">
      {series?.map((s) => (<li key={s.name}><i style={{ background: s.colour }} aria-hidden="true" />{s.name}</li>))}
      {children}
    </ul>
  );
}

export function ColumnChart({ columns, series, format, max, label, axis = format, unit = 1 }: {
  columns: Column[];
  series: Series[];
  format: (value: number) => string;
  /** A fixed top for the scale, such as 100 for a percentage. */
  max?: number;
  label: string;
  axis?: (value: number) => string;
  /** What one step of the scale counts in: 60 where values are minutes shown as hours. */
  unit?: number;
}) {
  const total = (values: number[] | null) => values?.reduce((sum, v) => sum + v, 0) ?? 0;
  const top = max ?? niceCeiling(Math.max(...columns.map((c) => Math.max(total(c.values), c.standard ?? 0)), 0) / unit) * unit;
  const every = Math.max(1, Math.ceil(columns.length / 12));
  const describe = (column: Column) =>
    column.upcoming ? "Upcoming" : column.values === null
      ? (column.empty ?? "No value")
      : series.length > 1
        ? series.map((s, i) => `${s.name} ${format(column.values![i])}`).join(", ")
        : format(column.values[0]);
  const missing = columns.some((c) => c.values === null && !c.upcoming);
  const upcoming = columns.some((c) => c.upcoming);
  const hasStandard = columns.some((c) => c.standard);
  return (
    <figure className="chart" aria-label={label}>
      <div className="chart-plot">
        <div className="chart-axis num" aria-hidden="true">
          {[1, 0.75, 0.5, 0.25, 0].map((step) => <span key={step}>{axis(top * step)}</span>)}
        </div>
        <div className="chart-area">
          <div className="chart-grid" aria-hidden="true"><i /><i /><i /><i /><i /></div>
          <ul className="columns">
            {columns.map((column, index) => {
              const text = [`${column.title}: ${describe(column)}`, !column.upcoming && column.standard ? `Expected ${format(column.standard)}` : "", column.note ?? ""].filter(Boolean).join(". ");
              const side = index < columns.length * 0.2 ? "start" : index > columns.length * 0.8 ? "end" : "middle";
              const bar = (
                <>
                  {column.standard ? <i className={column.upcoming ? "column-expected is-upcoming" : "column-expected"} style={{ height: `${Math.min((column.standard / top) * 100, 100)}%` }} aria-hidden="true" /> : null}
                  <span className="column">
                    {column.upcoming ? null : column.values === null ? (
                      <i className="column-none" />
                    ) : (
                      [...column.values.entries()].reverse().map(([i, value]) =>
                        value > 0 ? <i key={series[i].name} className="column-part" style={{ height: `${(value / top) * 100}%`, background: series[i].colour }} /> : null
                      )
                    )}
                  </span>
                  <span className={`tooltip tooltip-${side}`} aria-hidden="true">
                    <strong>{describe(column)}</strong>
                    <span>{column.title}</span>
                    {!column.upcoming && column.standard ? <span>Expected {format(column.standard)}</span> : null}
                    {column.note ? <span>{column.note}</span> : null}
                  </span>
                </>
              );
              return (
                <li key={column.key}>
                  {column.href ? (
                    <Link href={column.href} scroll={false} aria-label={`${text}. Show records.`}>{bar}</Link>
                  ) : (
                    <span tabIndex={0} role="img" aria-label={text}>{bar}</span>
                  )}
                  <span className="column-tick num" aria-hidden="true">{index % every === 0 ? column.tick : ""}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <figcaption>
        {series.length > 1 || missing || upcoming || hasStandard ? (
          <Legend series={series.length > 1 ? series : undefined}>
            {hasStandard ? <li><i className="key-expected" aria-hidden="true" />Expected Hours</li> : null}
            {upcoming ? <li><i className="key-upcoming" aria-hidden="true" />Upcoming</li> : null}
            {missing ? <li><i className="key-none" aria-hidden="true" />Not Reported</li> : null}
          </Legend>
        ) : null}
        <details className="chart-table">
          <summary>View as Table</summary>
          <div className="table-wrap">
            <table className="data data-compact">
              <thead><tr><th scope="col">Date</th>{series.map((s) => <th key={s.name} scope="col" className="right">{s.name}</th>)}{hasStandard ? <th scope="col" className="right">Expected Hours</th> : null}</tr></thead>
              <tbody>
                {columns.map((column) => (
                  <tr key={column.key}>
                    <th scope="row">{column.title}</th>
                    {column.upcoming || column.values === null ? <td colSpan={series.length} className="right muted">{column.upcoming ? "Upcoming" : (column.empty ?? "No value")}</td> : column.values.map((v, i) => <td key={series[i].name} className="right">{format(v)}</td>)}
                    {hasStandard ? <td className="right muted">{column.standard ? format(column.standard) : "None"}</td> : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </figcaption>
    </figure>
  );
}

export interface BarRow {
  key: string;
  label: string;
  colour?: string;
  /** The bar's length from 0 to 1. */
  share: number | null;
  value: React.ReactNode;
  note?: React.ReactNode;
  /** Where the bar ended in the earlier period, from 0 to 1. */
  before?: number | null;
  href?: string;
}

/** Horizontal bars with their names and figures beside them. */
export function BarList({ rows, empty = "No hours reported in this period", wide }: { rows: BarRow[]; empty?: string; /** Two columns where there is room. */ wide?: boolean }) {
  if (!rows.length) return <p className="bars-empty">{empty}</p>;
  return (
    <ul className={wide ? "bars bars-wide" : "bars"}>
      {rows.map((row) => (
        <li key={row.key}>
          <span className="bars-label">
            {row.colour ? <i className="dot" style={{ background: row.colour }} aria-hidden="true" /> : null}
            {row.href ? <Link href={row.href} scroll={false}>{row.label}</Link> : row.label}
          </span>
          <span className="bars-value num">{row.value}</span>
          <span className="bars-track" aria-hidden="true">
            <i style={{ width: `${Math.min(100, Math.max(0, (row.share ?? 0) * 100))}%`, background: row.colour }} />
            {row.before !== undefined && row.before !== null ? <b style={{ left: `${Math.min(100, row.before * 100)}%` }} /> : null}
          </span>
          {row.note ? <span className="bars-note">{row.note}</span> : null}
        </li>
      ))}
    </ul>
  );
}

const STATUS_PARTS = [
  { key: "completed", label: "Completed", colour: "var(--done)" },
  { key: "inProgress", label: "Ongoing", colour: "var(--progress)" },
  { key: "blocked", label: "Blocked", colour: "var(--blocked)" },
] as const;

type Counts = { completed: number; inProgress: number; blocked: number };

/** One bar split into the three activity statuses. */
export function StatusBar({ counts, label }: { counts: Counts; label: string }) {
  const total = counts.completed + counts.inProgress + counts.blocked;
  const text = STATUS_PARTS.map((p) => `${p.label} ${counts[p.key]}`).join(", ");
  return (
    <span className="status-bar" role="img" aria-label={`${label}: ${text}`} title={text}>
      {total ? STATUS_PARTS.map((p) => (counts[p.key] ? <i key={p.key} style={{ flexGrow: counts[p.key], background: p.colour }} /> : null)) : null}
    </span>
  );
}

export const STATUS_SERIES: Series[] = STATUS_PARTS.map(({ label, colour }) => ({ name: label, colour }));

/** A person's recent weeks as a small line; the figures themselves are in the row beside it. */
export function Sparkline({ values, label }: { values: number[]; label: string }) {
  if (values.length < 2) return <span className="muted">N/A</span>;
  const top = Math.max(...values, 1);
  const points = values.map((v, i) => `${(i / (values.length - 1)) * 96 + 2},${26 - (v / top) * 22}`).join(" ");
  const summary = `${label}: ${values.map((v) => hours(v)).join(", ")}`;
  return (
    <svg className="sparkline" viewBox="0 0 100 30" width="100" height="30" role="img" aria-label={summary}>
      <title>{summary}</title>
      <polyline points={points} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** The month's running total: recorded as a solid line, the projection dashed from today. */
export function ProjectionChart({ days }: { days: { date: string; observed: number | null; projected: number | null }[] }) {
  const top = niceCeiling(Math.max(...days.map((d) => Math.max(d.observed ?? 0, d.projected ?? 0)), 0) / 60) * 60;
  const x = (index: number) => (index / (days.length - 1)) * 1000;
  const y = (value: number) => 240 - (value / top) * 240;
  const line = (pick: "observed" | "projected") => days.map((d, i) => (d[pick] === null ? null : `${x(i)},${y(d[pick]!)}`)).filter(Boolean).join(" ");
  const observed = [...days].reverse().find((d) => d.observed !== null);
  const end = days.at(-1)!;
  return (
    <figure className="chart" aria-label={`Hours Worked to date ${hours(observed?.observed ?? 0)}; projected month end ${hours(Math.round(end.projected ?? 0))}.`}>
      <div className="chart-plot">
        <div className="chart-axis num" aria-hidden="true">
          {[1, 0.75, 0.5, 0.25, 0].map((step) => <span key={step}>{hours(top * step)}</span>)}
        </div>
        <div className="chart-area">
          <div className="chart-grid" aria-hidden="true"><i /><i /><i /><i /><i /></div>
          <svg className="projection" viewBox="0 0 1000 240" preserveAspectRatio="none" aria-hidden="true">
            <polyline points={line("observed")} fill="none" stroke="var(--accent)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
            <polyline points={line("projected")} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeDasharray="6 6" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
          </svg>
          <div className="projection-days num" aria-hidden="true">
            {days.filter((_, i) => i % 5 === 0).map((d) => <span key={d.date} style={{ left: `${(days.indexOf(d) / (days.length - 1)) * 100}%` }}>{Number(d.date.slice(8))}</span>)}
          </div>
        </div>
      </div>
      <figcaption>
        <ul className="legend">
          <li><i className="key-line" aria-hidden="true" />Hours Worked (Running Total)</li>
          <li><i className="key-line key-dashed" aria-hidden="true" />Projected</li>
        </ul>
      </figcaption>
    </figure>
  );
}
