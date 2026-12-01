import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

export function Pager({ page, pageSize, total, href }: { page: number; pageSize: number; total: number; href: (page: number) => string }) {
  if (total <= pageSize) return null;
  const last = Math.ceil(total / pageSize);
  const previous = (<><ChevronLeft size={15} aria-hidden="true" /> Previous</>);
  const next = (<>Next <ChevronRight size={15} aria-hidden="true" /></>);
  return (
    <nav className="pager" aria-label="Pages">
      <span className="num">
        {((page - 1) * pageSize + 1).toLocaleString("en-GB")} to {Math.min(page * pageSize, total).toLocaleString("en-GB")} of {total.toLocaleString("en-GB")}, page {page} of {last}
      </span>
      {page > 1 ? <Link className="btn" href={href(page - 1)}>{previous}</Link> : <button type="button" className="btn" disabled>{previous}</button>}
      {page < last ? <Link className="btn" href={href(page + 1)}>{next}</Link> : <button type="button" className="btn" disabled>{next}</button>}
    </nav>
  );
}
