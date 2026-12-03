"use client";

import { ChevronRight, Paperclip, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { hours, plural } from "@/lib/format";
import { LOCATION_LABELS, type Activity } from "@/lib/work-log";
import { AttachmentList } from "../ui/AttachmentList";
import { Menu } from "../ui/Menu";
import { ProgrammeChip } from "../ui/ProgrammeChip";
import { StatusPill } from "../ui/StatusPill";
import "./work.css";

export function ActivityDetail({ activity }: { activity: Activity }) {
  return (
    <div className="activity-detail">
      <p>{activity.description}</p>
      {activity.blocker ? (
        <div className="activity-blocker">
          <h4>Blocker Details</h4>
          <p>{activity.blocker}</p>
        </div>
      ) : null}
      {activity.outcome || activity.location ? (
        <dl>
          {activity.outcome ? (<div><dt>Outcome or Next Steps</dt><dd>{activity.outcome}</dd></div>) : null}
          {activity.location ? (<div><dt>Work Location</dt><dd>{LOCATION_LABELS[activity.location]}</dd></div>) : null}
        </dl>
      ) : null}
      {activity.attachments.length ? <AttachmentList files={activity.attachments} /> : null}
    </div>
  );
}

function ActivityRow({ activity, colour, onEdit, onDelete, startOpen, editing, context }: {
  editing?: boolean;
  context?: string;
  activity: Activity;
  colour?: string;
  onEdit?: (a: Activity) => void;
  onDelete?: (a: Activity) => void;
  startOpen?: boolean;
}) {
  const [open, setOpen] = useState(Boolean(startOpen));
  const count = activity.attachments.length;
  return (
    <li className="activity" data-open={open} data-editing={editing || undefined}>
      <div className="activity-row">
        {/* The button stretches over the whole row; the menu sits above it. */}
        <button type="button" className="activity-main" aria-expanded={open} onClick={() => setOpen(!open)}>
          <ChevronRight size={16} className="activity-caret" aria-hidden="true" />
          <span className="activity-text">
            {context ? <span className="activity-context">{context}</span> : null}
            <strong>{activity.title}</strong>
            <ProgrammeChip name={activity.programme} colour={colour} />
            {open ? null : <span className="activity-excerpt">{activity.description}</span>}
          </span>
        </button>
        <span className="activity-status"><StatusPill status={activity.status} /></span>
        <span className="activity-hours num">{hours(activity.durationMinutes)}</span>
        <span className="activity-files">
          {count ? (<><Paperclip size={14} aria-hidden="true" /> {plural(count, "file")}</>) : <span className="sr-only">No files</span>}
        </span>
        {onEdit && onDelete ? (
          <span className="activity-menu">
            <Menu
              label={`Actions for ${activity.title}`}
              items={[
                { label: "Edit", icon: <Pencil size={15} aria-hidden="true" />, onSelect: () => onEdit(activity) },
                { label: "Delete", icon: <Trash2 size={15} aria-hidden="true" />, danger: true, onSelect: () => onDelete(activity) },
              ]}
            />
          </span>
        ) : null}
      </div>
      {open ? <ActivityDetail activity={activity} /> : null}
    </li>
  );
}

/** Work as a table of rows that open to show everything about them. It reflows to fit its box. */
export function ActivityList({ activities, colours, onEdit, onDelete, expanded, headings, editingId, editor, context }: {
  activities: Activity[];
  colours?: Record<string, string>;
  onEdit?: (a: Activity) => void;
  onDelete?: (a: Activity) => void;
  expanded?: boolean;
  headings?: boolean;
  /** The activity being edited in place, and what to show in its row. */
  editingId?: string | null;
  editor?: (activity: Activity) => React.ReactNode;
  /** A line above each title, such as the date and who reported it, where the list holds several people's work. */
  context?: Record<string, string>;
}) {
  return (
    <div className={onEdit ? "activities has-menu" : "activities"}>
      {headings ? (
        <div className="activity-headings" aria-hidden="true">
          <span>Work Entry</span>
          <span>Status</span>
          <span className="activity-hours">Hours</span>
          <span>Files</span>
          {onEdit ? <span /> : null}
        </div>
      ) : null}
      <ul>
        {activities.map((activity) => activity.id === editingId && editor ? (
          <li key={activity.id} className="activity activity-editing">{editor(activity)}</li>
        ) : (
          <ActivityRow key={activity.id} activity={activity} colour={colours?.[activity.programmeId]} onEdit={onEdit} onDelete={onDelete} startOpen={expanded} editing={activity.id === editingId} context={context?.[activity.id]} />
        ))}
      </ul>
    </div>
  );
}
