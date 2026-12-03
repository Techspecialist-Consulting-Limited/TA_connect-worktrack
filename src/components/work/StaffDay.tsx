"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import type { DayFigures } from "@/lib/calc";
import { periodOn, type LeavePeriod } from "@/lib/leave";
import type { Schedule } from "@/lib/schedule";
import { longDate } from "@/lib/dates";
import { hoursValue, plural } from "@/lib/format";
import type { Activity, Programme } from "@/lib/work-log";
import { DayBar, daySegments } from "../ui/DayBar";
import { DayStepper } from "../ui/DatePicker";
import { Modal } from "../ui/Modal";
import { Panel } from "../ui/Page";
import { ActivityList } from "./ActivityList";
import { LeaveCard, LeaveForm, OtherEntries } from "./Leave";
import { useWorkActions } from "./useWorkActions";
import { WorkEntry } from "./WorkEntry";

/** The day's page: the form to add work sits open above the day's activities. */
export function StaffDay({ greeting, date, today, figures, activities, programmes, colours, titles, leave, schedule }: {
  greeting: string;
  date: string;
  today: string;
  figures: DayFigures;
  activities: Activity[];
  programmes: Programme[];
  colours: Record<string, string>;
  titles: string[];
  /** The person's own recorded leave. */
  leave: LeavePeriod[];
  schedule: Schedule;
}) {
  const router = useRouter();
  const actions = useWorkActions();
  const [editing, setEditing] = useState<Activity | null>(null);
  const [unsaved, setUnsaved] = useState(false);
  const [leaving, setLeaving] = useState<(() => void) | null>(null);
  const markUnsaved = useCallback((dirty: boolean) => setUnsaved(dirty), []);
  const isToday = date === today;
  const covering = periodOn(leave, date);
  // Leave windows: the Others list, then the form (new, or changing a period).
  const [leaveWindow, setLeaveWindow] = useState<null | "others" | "new" | LeavePeriod>(null);
  const leaveSaved = (text: string) => { setLeaveWindow(null); actions.notify(text); router.refresh(); };

  const visit = (next: string) => router.push(next === today ? "/" : `/?date=${next}`);
  // Anything typed would be lost, so it is asked first.
  const guard = (then: () => void) => (unsaved ? setLeaving(() => then) : then());
  const total = figures.actual;

  return (
    <div className="page page-day">
      <header className="day-head">
        <div className="page-heading">
          <h1>{greeting}</h1>
          <p><strong>{longDate(date)}</strong>{isToday ? ". Today." : ""}</p>
        </div>
        <section className="day-strip" aria-label="Daily Work Summary">
          <div className="day-strip-main">
            <span className="day-strip-label">Hours Worked</span>
            <strong className="num">{hoursValue(total)}<small>h</small></strong>
            <span className="muted small">{figures.leave ? "On Leave" : figures.expected ? `Scheduled: ${hoursValue(figures.expected)}h` : "Not a working day"}</span>
          </div>
          <DayBar segments={daySegments(activities, colours)} standard={figures.expected} legend={false} />
          <div className={figures.overtime ? "day-strip-over is-over" : "day-strip-over"}>
            <span className="day-strip-label">Overtime Hours</span>
            <strong className="num">{hoursValue(figures.overtime)}<small>h</small></strong>
          </div>
        </section>
        <div className="actions no-print"><DayStepper date={date} today={today} onChange={(next) => guard(() => visit(next))} /></div>
      </header>

      <div className="day-grid">
        <section className="day-form" aria-label={covering ? "Leave" : editing ? "Edit Work Entry" : "Add Work Entry"}>
          {covering ? (
            <LeaveCard key={`${covering.id}-${covering.version}`} period={covering} date={date} today={today} schedule={schedule} onEdit={() => setLeaveWindow(covering)} onSaved={leaveSaved} />
          ) : (
          <WorkEntry
            key={editing?.id ?? "new"}
            record={editing ?? undefined}
            date={date}
            programmes={programmes}
            colours={colours}
            titles={titles}
            onSaved={(text) => { setEditing(null); actions.notify(text); }}
            onCancel={editing ? () => setEditing(null) : undefined}
            onDirtyChange={markUnsaved}
            onOthers={() => setLeaveWindow("others")}
          />
          )}
        </section>

        <Panel className="day-list" title="Daily Work Summary" note={activities.length ? plural(activities.length, "work entry", "work entries") : undefined}>
          {activities.length ? (
            <div className="day-list-scroll">
              <ActivityList
                headings
                activities={activities}
                colours={colours}
                onEdit={(activity) => guard(() => setEditing(activity))}
                onDelete={actions.remove}
                editingId={editing?.id}
              />
            </div>
          ) : (
            <p className="entry-empty">No work entries recorded for this date.</p>
          )}
        </Panel>
      </div>

      {actions.windows}
      {leaveWindow === "others" ? (
        <OtherEntries onClose={() => setLeaveWindow(null)} onLeave={() => guard(() => setLeaveWindow("new"))} />
      ) : leaveWindow ? (
        <LeaveForm period={leaveWindow === "new" ? undefined : leaveWindow} date={date} today={today} schedule={schedule} onClose={() => setLeaveWindow(null)} onSaved={leaveSaved} />
      ) : null}
      {leaving ? (
        <Modal
          title="Discard Unsaved Work Entry?"
          onClose={() => setLeaving(null)}
          footer={
            <>
              <button type="button" className="btn" autoFocus onClick={() => setLeaving(null)}>Keep Editing</button>
              <button type="button" className="btn btn-danger" onClick={() => { const next = leaving; setLeaving(null); setUnsaved(false); next(); }}>Discard</button>
            </>
          }
        >
          <p>The work entry you started has not been saved.</p>
        </Modal>
      ) : null}
    </div>
  );
}
