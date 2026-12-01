"use client";

import { NotebookPen, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import type { DayFigures } from "@/lib/calc";
import { longDate } from "@/lib/dates";
import { hours, hoursValue, plural } from "@/lib/format";
import type { Activity, Programme } from "@/lib/work-log";
import { DayStepper } from "../ui/DatePicker";
import { EmptyState, MetricCard, Metrics, PageHeader, Panel } from "../ui/Page";
import { ActivityList } from "./ActivityList";
import { useWorkActions } from "./useWorkActions";

export function StaffDay({ greeting, date, today, figures, activities, programmes, colours, titles }: {
  greeting: string;
  date: string;
  today: string;
  figures: DayFigures;
  activities: Activity[];
  programmes: Programme[];
  colours: Record<string, string>;
  titles: string[];
}) {
  const router = useRouter();
  const go = (next: string) => router.push(next === today ? "/" : `/?date=${next}`);
  const actions = useWorkActions({ date, today, programmes, colours, titles, onViewDate: go });
  const isToday = date === today;
  const logButton = (
    <button type="button" className="btn btn-primary" onClick={actions.log}>
      <Plus size={17} aria-hidden="true" /> Log work
    </button>
  );
  return (
    <div className="page">
      <PageHeader
        title={greeting}
        context={<><strong>{longDate(date)}</strong>{isToday ? ". Today." : ""}</>}
        actions={<><DayStepper date={date} today={today} onChange={go} />{logButton}</>}
      />

      <Metrics columns={3} className="metrics-day">
        <MetricCard
          tone="accent"
          label={isToday ? "Recorded today" : "Recorded this day"}
          value={hoursValue(figures.actual)}
          unit="h"
          meter={figures.expected ? figures.actual / figures.expected : null}
          note={figures.expected ? `${hours(figures.regular)} of the ${hours(figures.expected)} standard day` : plural(activities.length, "activity", "activities")}
        />
        <MetricCard
          label="Standard hours"
          value={hoursValue(figures.expected)}
          unit="h"
          note={figures.expected ? `${longDate(date).split(/[ ,]/)[0]} working day` : "Not a scheduled working day"}
        />
        <MetricCard
          tone={figures.overtime ? "warn" : undefined}
          label="Overtime"
          value={hoursValue(figures.overtime)}
          unit="h"
          note="Time above the day’s standard hours"
        />
      </Metrics>

      <Panel
        title={isToday ? "Today’s work" : "Work on this day"}
        note={activities.length ? `${plural(activities.length, "activity", "activities")}. Select one to read it in full.` : undefined}
      >
        {activities.length ? (
          <>
            <ActivityList headings activities={activities} colours={colours} onEdit={actions.edit} onDelete={actions.remove} />
            <div className="panel-foot">
              <button type="button" className="add-row" onClick={actions.log}>
                <Plus size={16} aria-hidden="true" /> Add another activity
              </button>
            </div>
          </>
        ) : (
          <EmptyState title="No work recorded for this day" icon={<NotebookPen size={22} />} action={logButton} />
        )}
      </Panel>
      {actions.windows}
    </div>
  );
}
