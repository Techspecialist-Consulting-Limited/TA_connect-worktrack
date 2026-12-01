"use client";

import { ArrowUpRight, Plus, SearchX } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { longDate } from "@/lib/dates";
import { hours, plural } from "@/lib/format";
import type { Activity, Programme } from "@/lib/work-log";
import { EmptyState, Panel } from "../ui/Page";
import { ActivityList } from "./ActivityList";
import { useWorkActions } from "./useWorkActions";

/** A person's history, one block for each date. */
export function RecordsList({ days, today, programmes, colours, titles, filtered }: {
  days: { date: string; minutes: number; activities: Activity[] }[];
  today: string;
  programmes: Programme[];
  colours: Record<string, string>;
  titles: string[];
  filtered: boolean;
}) {
  const router = useRouter();
  const actions = useWorkActions({ date: today, today, programmes, colours, titles, onViewDate: (date) => router.push(`/?date=${date}`) });
  return (
    <>
      {days.length ? (
        days.map((day) => (
          <Panel
            key={day.date}
            className="day-group"
            title={longDate(day.date)}
            note={`${plural(day.activities.length, "activity", "activities")}${filtered ? " shown" : ""}, ${hours(day.minutes)} recorded that day`}
            actions={
              <Link className="btn btn-quiet btn-small" href={day.date === today ? "/" : `/?date=${day.date}`} aria-label={`Open ${longDate(day.date)}`}>
                Open day <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            }
          >
            <ActivityList activities={day.activities} colours={colours} onEdit={actions.edit} onDelete={actions.remove} />
          </Panel>
        ))
      ) : (
        <Panel>
          {filtered ? (
            <EmptyState title="No records match these filters" icon={<SearchX size={22} />} action={<Link className="btn" href="/records">Reset filters</Link>}>
              Try other words or a wider range of dates.
            </EmptyState>
          ) : (
            <EmptyState title="No work recorded yet" action={<button type="button" className="btn btn-primary" onClick={actions.log}><Plus size={17} aria-hidden="true" /> Log work</button>} />
          )}
        </Panel>
      )}
      {actions.windows}
    </>
  );
}
