"use client";

import { CalendarOff } from "lucide-react";
import Link from "next/link";
import { longDate } from "@/lib/dates";
import { hoursValue } from "@/lib/format";
import type { SheetDay } from "@/lib/reporting/timesheet";
import type { Activity } from "@/lib/work-log";
import { Modal } from "../ui/Modal";
import { EmptyState, MetricCard, Metrics, Panel } from "../ui/Page";
import { ActivityList } from "../work/ActivityList";

/** One day of a timesheet at a glance, in a card at the centre of the screen. */
export function DayCard({ day, person, activities, colours, editable, onClose }: {
  day: SheetDay;
  person: string;
  activities: Activity[];
  colours: Record<string, string>;
  editable?: boolean;
  onClose: () => void;
}) {
  return (
    <Modal
      size="card"
      title={longDate(day.date)}
      subtitle={person}
      onClose={onClose}
      footer={editable ? <Link className="btn btn-primary" href={`/?date=${day.date}`}>{activities.length ? "Edit this day" : "Log work for this day"}</Link> : undefined}
    >
      <Metrics columns={3} className="metrics-compact">
        <MetricCard label="Recorded" value={hoursValue(day.actual)} unit="h" />
        <MetricCard label="Regular" value={hoursValue(day.regular)} unit="h" />
        <MetricCard label="Overtime" value={hoursValue(day.overtime)} unit="h" />
      </Metrics>
      <Panel>
        {activities.length ? (
          <ActivityList activities={activities} colours={colours} />
        ) : (
          <EmptyState icon={<CalendarOff size={22} />} title={day.state === "off" ? "No work recorded. Not a working day." : "No work recorded for this date"} />
        )}
      </Panel>
    </Modal>
  );
}
