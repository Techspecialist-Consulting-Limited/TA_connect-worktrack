/** The pieces every page is built from: its heading, summary figures, panels and empty states. */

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

export function Metrics({ children, columns, className }: { children: React.ReactNode; columns: 3 | 4 | 5; className?: string }) {
  return <dl className={["metrics", `metrics-${columns}`, className].filter(Boolean).join(" ")}>{children}</dl>;
}

export function MetricCard({ label, value, unit, note, meter, tone }: {
  label: string;
  value: React.ReactNode;
  unit?: string;
  /** A short line under the figure: what it counts, or how it compares. */
  note?: React.ReactNode;
  /** A share from 0 to 1 drawn as a thin bar. The figure beside it already says it. */
  meter?: number | null;
  tone?: "accent" | "warn";
}) {
  return (
    <div className={tone ? `metric metric-${tone}` : "metric"}>
      <dt>{label}</dt>
      <dd className="metric-value">
        {value}
        {unit && value !== "N/A" ? <small>{unit}</small> : null}
      </dd>
      {meter !== undefined && meter !== null ? (
        <dd className="meter" aria-hidden="true"><i style={{ width: `${Math.min(100, Math.max(0, meter * 100))}%` }} /></dd>
      ) : null}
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
