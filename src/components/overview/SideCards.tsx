import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { withQuery, type Query } from "@/lib/params";
import type { Insight } from "@/lib/reporting/insights";
import { Layer } from "../ui/Layer";
import { Panel } from "../ui/Page";

/** The evidence behind one line of "Needs attention": the facts, the people and what to ask. */
export function AttentionCard({ insight, path, query, visibleIds, action, back, closeAll }: {
  insight: Insight;
  path: string;
  query: Query;
  visibleIds: Set<string>;
  /** Where the records behind the insight are listed. */
  action?: { label: string; href: string };
  back?: string;
  closeAll?: string[];
}) {
  return (
    <Layer
      close={["attention"]}
      back={back}
      closeAll={closeAll}
      size="card"
      title={insight.title}
      subtitle={insight.period}
      footer={action ? <Link className="btn btn-primary" href={action.href} scroll={false}>{action.label}</Link> : undefined}
    >
      <p className="attention-evidence">{insight.evidence}</p>
      {insight.details.length ? (
        <Panel title="Supporting Evidence">
          <ul className="evidence">
            {insight.details.map((line, i) => {
              const id = insight.staffIds?.[i];
              return (
                <li key={i}>
                  {id && visibleIds.has(id) ? (
                    <Link href={withQuery(path, query, { person: id, month: null })} scroll={false}>
                      <span>{line}</span>
                      <ChevronRight size={16} aria-hidden="true" />
                    </Link>
                  ) : (
                    <span>{line}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </Panel>
      ) : null}
      <p className="attention-follow"><strong>Suggested Action:</strong> {insight.followUp}</p>
    </Layer>
  );
}
