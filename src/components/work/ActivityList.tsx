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
          <h4>Blocker</h4>
          <p>{activity.blocker}</p>
        </div>
      ) : null}
      {activity.outcome || activity.location ? (
        <dl>
          {activity.outcome ? (<div><dt>Outcome or next steps</dt><dd>{activity.outcome}</dd></div>) : null}
          {activity.location ? (<div><dt>Location</dt><dd>{LOCATION_LABELS[activity.location]}</dd></div>) : null}
        </dl>
      ) : null}
      {activity.attachments.length ? <AttachmentList files={activity.attachments} /> : null}
    </div>
  );
}

function ActivityRow({ activity, colour, onEdit, onDelete, startOpen }: {
  activity: Activity;
  colour?: string;
  onEdit?: (a: Activity) => void;
  onDelete?: (a: Activity) => void;
  startOpen?: boolean;
}) {
  const [open, setOpen] = useState(Boolean(startOpen));
  const count = activity.attachments.length;
  return (
    <li className="activity" data-open={open}>
      <div className="activity-row">
        {/* The button stretches over the whole row; the menu sits above it. */}
        <button type="button" className="activity-main" aria-expanded={open} onClick={() => setOpen(!open)}>
          <ChevronRight size={16} className="activity-caret" aria-hidden="true" />
          <span className="activity-text">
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
export function ActivityList({ activities, colours, onEdit, onDelete, expanded, headings }: {
  activities: Activity[];
  colours?: Record<string, string>;
  onEdit?: (a: Activity) => void;
  onDelete?: (a: Activity) => void;
  expanded?: boolean;
  headings?: boolean;
}) {
  return (
    <div className={onEdit ? "activities has-menu" : "activities"}>
      {headings ? (
        <div className="activity-headings" aria-hidden="true">
          <span>Activity</span>
          <span>Status</span>
          <span className="activity-hours">Time</span>
          <span>Files</span>
          {onEdit ? <span /> : null}
        </div>
      ) : null}
      <ul>
        {activities.map((activity) => (
          <ActivityRow key={activity.id} activity={activity} colour={colours?.[activity.programmeId]} onEdit={onEdit} onDelete={onDelete} startOpen={expanded} />
        ))}
      </ul>
    </div>
  );
}
