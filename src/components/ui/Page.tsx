/** The pieces every page is built from: its heading, summary figures, panels and empty states. */

import Link from "next/link";
import { InfoTip } from "./InfoTip";

export function PageHeader({ title, context, actions }: { title: React.ReactNode; context?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <header className="page-head">
      <div className="page-heading">
        <h1>{title}</h1>
        {context ? <p>{context}</p> : null}
      </div>
      {actions ? <div className="actions no-print">{actions}</div> : null}
    </header>
  );
}

/**
 * A row of summary cards. `columns` is for a fixed set; without it the cards take the room they
 * need and reflow, so a hidden card leaves no gap and a lone card is not stretched.
 */
export function Metrics({ children, columns, className }: { children: React.ReactNode; columns?: 3 | 4 | 5 | 6; className?: string }) {
  return <dl className={["metrics", columns ? `metrics-${columns}` : "metrics-fit", className].filter(Boolean).join(" ")}>{children}</dl>;
}

export function MetricCard({ label, value, unit, note, meter, tone, trend, hint, href, onSelect }: {
  label: string;
  /** In a client component: opens the breakdown without changing the address. */
  onSelect?: () => void;
  /** Where the figure's breakdown opens. The whole card is the link. */
  href?: string;
  /** How the figure is worked out, shown in a tooltip beside the label. */
  hint?: React.ReactNode;
  value: React.ReactNode;
  unit?: string;
  /** A short line under the figure: what it counts, or how it compares. */
  note?: React.ReactNode;
  /** A share from 0 to 1 drawn as a thin bar. The figure beside it already says it. */
  meter?: number | null;
  tone?: "accent" | "warn";
  /** A small line of the last few days, under the figure. */
  trend?: React.ReactNode;
}) {
  return (
    <div className={[tone ? `metric metric-${tone}` : "metric", href || onSelect ? "metric-has-link" : ""].join(" ").trim()}>
      <dt>{href ? <Link className="metric-link" href={href} scroll={false}>{label}</Link> : onSelect ? <button type="button" className="metric-link" aria-haspopup="dialog" onClick={onSelect}>{label}</button> : label}{hint ? <InfoTip label={label}>{hint}</InfoTip> : null}</dt>
      <dd className="metric-value">
        {value}
        {unit && value !== "N/A" ? <>{unit.length > 1 ? " " : null}<small className={unit.length > 1 ? "unit-word" : undefined}>{unit}</small></> : null}
      </dd>
      {meter !== undefined && meter !== null ? (
        <dd className="meter" aria-hidden="true"><i style={{ width: `${Math.min(100, Math.max(0, meter * 100))}%` }} /></dd>
      ) : null}
      {trend ? <dd className="metric-trend">{trend}</dd> : null}
      {note ? <dd className="metric-note">{note}</dd> : null}
    </div>
  );
}

export function Panel({ title, note, actions, children, className }: {
  title?: React.ReactNode;
  note?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={className ? `panel ${className}` : "panel"}>
      {title ? (
        <div className="panel-head">
          <div>
            <h2>{title}</h2>
            {note ? <p>{note}</p> : null}
          </div>
          {actions}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function EmptyState({ title, children, action, icon }: { title: string; children?: React.ReactNode; action?: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="empty">
      {icon ? <span className="empty-icon" aria-hidden="true">{icon}</span> : null}
      <strong>{title}</strong>
      {children ? <p>{children}</p> : null}
      {action}
    </div>
  );
}

/** Shapes shown while a page is being read. */
export function PageSkeleton({ cards = 3, rows = 6 }: { cards?: number; rows?: number }) {
  return (
    <div className="page" role="status" aria-label="Loading">
      <span className="skeleton skeleton-title" />
      <div className={`metrics metrics-${cards}`}>
        {Array.from({ length: cards }, (_, i) => <span key={i} className="skeleton skeleton-card" />)}
      </div>
      <div className="panel">
        {Array.from({ length: rows }, (_, i) => <span key={i} className="skeleton skeleton-row" />)}
      </div>
    </div>
  );
}
