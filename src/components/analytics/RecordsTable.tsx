import { ArrowUpRight, ChevronRight, Paperclip, SearchX } from "lucide-react";
import Link from "next/link";
import { Pager } from "@/components/Pager";
import { ActivityDetail } from "@/components/work/ActivityList";
import { hours, plural, shortDate } from "@/lib/format";
import type { Activity } from "@/lib/work-log";
import { EmptyState, Panel } from "../ui/Page";
import { ProgrammeChip } from "../ui/ProgrammeChip";
import { StatusPill } from "../ui/StatusPill";

/** The records behind a figure, each opening to the full description and its files. */
export function RecordsTable({ records, names, colours, page, pageSize, total, minutes, pageHref }: {
  records: Activity[];
  names: Map<string, string>;
  colours: Record<string, string>;
  page: number;
  pageSize: number;
  total: number;
  minutes: number;
  pageHref: (page: number) => string;
}) {
  return (
    <>
      <Panel title="Records" note={`${plural(total, "activity", "activities")}, ${hours(minutes)}`}>
        {records.length ? (
          <div className="records">
            <div className="records-head" aria-hidden="true">
              <span /><span>Date</span><span>Staff</span><span>Activity</span><span>Status</span><span className="right">Time</span>
            </div>
            <ul>
              {records.map((record) => (
                <li key={record.id}>
                  <details>
                    <summary>
                      <ChevronRight size={15} className="records-caret" aria-hidden="true" />
                      <span className="records-date num">{shortDate(record.workDate)}</span>
                      <span className="records-who">{names.get(record.userId)}</span>
                      <span className="records-what">
                        <strong>{record.title}</strong>
                        <span>
                          <ProgrammeChip name={record.programme} colour={colours[record.programmeId]} />
                          {record.attachments.length ? <span className="records-files"><Paperclip size={13} aria-hidden="true" />{plural(record.attachments.length, "file")}</span> : null}
                        </span>
                      </span>
                      <span className="records-status"><StatusPill status={record.status} /></span>
                      <span className="records-hours num">{hours(record.durationMinutes)}</span>
                    </summary>
                    <ActivityDetail activity={record} />
                    <p className="records-open"><Link className="btn btn-small" href={`/overview?date=${record.workDate}&staff=${record.userId}`}>Open this day <ArrowUpRight size={14} aria-hidden="true" /></Link></p>
                  </details>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <EmptyState title="No records match" icon={<SearchX size={22} />}>Widen the dates or clear a filter.</EmptyState>
        )}
      </Panel>
      <Pager page={page} pageSize={pageSize} total={total} href={pageHref} />
    </>
  );
}
