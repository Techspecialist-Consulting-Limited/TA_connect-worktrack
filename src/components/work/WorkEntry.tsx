"use client";

import { CircleCheck, CircleDashed, OctagonAlert, Plus } from "lucide-react";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { saveWorkLogAction } from "@/app/(app)/actions";
import { longDate } from "@/lib/dates";
import { hoursValue } from "@/lib/format";
import { LIMITS, LOCATION_LABELS, LOCATIONS, STATUS_LABELS, STATUSES, type Activity, type Attachment, type FieldErrors, type Location, type Programme, type Status } from "@/lib/work-log";
import { Select, type Option } from "../ui/Select";
import { FileField } from "./FileField";
import { TitleField } from "./TitleField";

const QUICK = [60, 120, 180, 240, 510];
const STATUS_ICONS = { in_progress: CircleDashed, completed: CircleCheck, blocked: OctagonAlert };

function Label({ id, children, optional }: { id?: string; children: React.ReactNode; optional?: boolean }) {
  return (
    <span id={id} className="label">
      {children}
      {optional ? <em>Optional</em> : <i className="required" aria-hidden="true">*</i>}
    </span>
  );
}

/**
 * The form for one day's work. It sits open in the list of activities, so recording something
 * takes no extra click. With a record it edits that record in its place; without one it adds a
 * new activity and empties itself, ready for the next.
 */
export const OTHERS = "__others";

export function WorkEntry({ record, date, programmes, colours, titles, onSaved, onCancel, onDirtyChange, onOthers }: {
  record?: Activity;
  date: string;
  programmes: Programme[];
  colours: Record<string, string>;
  titles: string[];
  onSaved: (message: string) => void;
  /** Present when editing: leaves the form without saving. */
  onCancel?: () => void;
  onDirtyChange?: (dirty: boolean) => void;
  /** "Others" in the programme list: entries that are not work, such as leave. */
  onOthers?: () => void;
}) {
  const [programmeId, setProgrammeId] = useState(record?.programmeId ?? "");
  const [title, setTitle] = useState(record?.title ?? "");
  const [description, setDescription] = useState(record?.description ?? "");
  const [wholeHours, setWholeHours] = useState(record ? String(Math.floor(record.durationMinutes / 60)) : "");
  const [minutes, setMinutes] = useState(record ? String(record.durationMinutes % 60) : "");
  const [status, setStatus] = useState<Status | "">(record?.status ?? "");
  const [location, setLocation] = useState<Location | "">(record?.location ?? "");
  const [outcome, setOutcome] = useState(record?.outcome ?? "");
  const [blocker, setBlocker] = useState(record?.blocker ?? "");
  const [files, setFiles] = useState<Attachment[]>(record?.attachments ?? []);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState("");
  const [discarding, setDiscarding] = useState(false);
  const [saving, startSaving] = useTransition();
  const [dirty, setDirty] = useState(false);
  const uploaded = useRef(new Set<string>());
  const sent = useRef(false);
  const form = useRef<HTMLFormElement>(null);
  const ids = useId();
  const total = Math.round(Number(wholeHours || 0) * 60 + Number(minutes || 0));

  useEffect(() => onDirtyChange?.(dirty), [dirty, onDirtyChange]);

  // Closing the tab or reloading would lose what has been typed.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Files added here and never saved are removed when the form goes away.
  useEffect(() => {
    const waiting = uploaded.current;
    return () => {
      for (const id of waiting) fetch(`/api/attachments/${id}`, { method: "DELETE", keepalive: true });
    };
  }, []);

  // After a refused save, the first problem is brought into view.
  useEffect(() => {
    if (Object.values(errors).some(Boolean)) form.current?.querySelector(".error")?.scrollIntoView({ block: "center" });
  }, [errors]);

  function reset() {
    setProgrammeId(""); setTitle(""); setDescription(""); setWholeHours(""); setMinutes(""); setStatus("");
    setLocation(""); setOutcome(""); setBlocker(""); setFiles([]); setErrors({}); setMessage(""); setDirty(false);
    uploaded.current.clear();
    form.current?.querySelector<HTMLElement>('[role="combobox"]')?.focus({ preventScroll: true });
  }

  function leave() {
    // Anything uploaded for this form alone is removed by the cleanup above.
    onCancel?.();
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (sent.current || uploading) return; // a second click does nothing
    sent.current = true;
    setMessage("");
    startSaving(async () => {
      try {
        const result = await saveWorkLogAction({
          id: record?.id,
          version: record?.version,
          workDate: date, programmeId, title, description,
          durationMinutes: total,
          status, location, outcome, blocker,
          attachmentIds: files.map((f) => f.id),
        });
        if (result.ok) {
          // The files now belong to the record, so they are not removed with the form.
          uploaded.current.clear();
          setDirty(false);
          if (record) onSaved("Changes saved.");
          else {
            reset();
            onSaved("Work entry saved.");
          }
          sent.current = false;
          return;
        }
        setErrors(result.fields ?? {});
        setMessage(result.message);
      } catch {
        setMessage("Connection failed. Nothing was saved. Try again.");
      }
      sent.current = false;
    });
  }

  function change(key?: keyof FieldErrors) {
    setDirty(true);
    setMessage("");
    if (key) setErrors((current) => ({ ...current, [key]: undefined }));
  }

  const wrong = (key: keyof FieldErrors) => (errors[key] ? <span className="error" role="alert">{errors[key]}</span> : null);
  const invalid = (key: keyof FieldErrors) => Boolean(errors[key]) || undefined;

  return (
    <form ref={form} className={record ? "entry entry-edit" : "entry"} onSubmit={submit} noValidate aria-label={record ? `Edit ${record.title}` : "Add Work Entry"}>
      {record ? (
        <header className="entry-head">
          <h3>Edit Work Entry</h3>
          <span className="muted small">{longDate(date)}</span>
        </header>
      ) : null}

      <div className="entry-grid">
        <div className="field c6">
          <Label id={`${ids}-programme`}>Programme / Project</Label>
          <Select
            searchable
            label="Programme / Project"
            labelId={`${ids}-programme`}
            placeholder="Select a programme"
            invalid={invalid("programmeId")}
            value={programmeId}
            options={withOthers(programmes.filter((p) => p.isActive || p.id === record?.programmeId).map((p) => ({ value: p.id, label: p.name, keywords: p.shortName, colour: colours[p.id] })), programmes, Boolean(onOthers))}
            onChange={(next) => { if (next === OTHERS) return onOthers?.(); setProgrammeId(next); change("programmeId"); }}
          />
          {wrong("programmeId")}
        </div>
        <div className="field c6">
          <Label id={`${ids}-title`}>Title</Label>
          <TitleField value={title} titles={titles} maxLength={LIMITS.title} invalid={invalid("title")} labelId={`${ids}-title`} onChange={(next) => { setTitle(next); change("title"); }} />
          {wrong("title")}
        </div>
        <label className="field c12">
          <Label>Work Description</Label>
          <textarea className="input" rows={2} value={description} maxLength={LIMITS.description} aria-required="true" aria-invalid={invalid("description")} onChange={(e) => { setDescription(e.target.value); change("description"); }} />
          {wrong("description")}
        </label>

        <fieldset className="field c12">
          <legend><Label>Hours Spent</Label></legend>
          <div className="duration">
            <label><input className="input num" type="number" inputMode="numeric" min={0} max={24} step={1} value={wholeHours} placeholder="0" aria-invalid={invalid("durationMinutes")} onChange={(e) => { setWholeHours(e.target.value); change("durationMinutes"); }} /> h</label>
            <label><input className="input num" type="number" inputMode="numeric" min={0} max={59} step={15} value={minutes} placeholder="0" aria-invalid={invalid("durationMinutes")} onChange={(e) => { setMinutes(e.target.value); change("durationMinutes"); }} /> min</label>
            <span className="quick" role="group" aria-label="Common durations">
              {QUICK.map((value) => (
                <button key={value} type="button" className="chip-button" aria-pressed={total === value} onClick={() => { setWholeHours(String(Math.floor(value / 60))); setMinutes(String(value % 60)); change("durationMinutes"); }}>
                  {hoursValue(value)}h
                </button>
              ))}
            </span>
          </div>
          {wrong("durationMinutes")}
        </fieldset>
        <fieldset className="field c7">
          <legend><Label>Work Entry Status</Label></legend>
          <div className="segments">
            {STATUSES.map((value) => {
              const Icon = STATUS_ICONS[value];
              return (
                <label key={value} className={`segment-${value}`}>
                  <input type="radio" name={`${ids}-status`} value={value} checked={status === value} onChange={() => { setStatus(value); change("status"); }} />
                  <span><Icon size={15} aria-hidden="true" /> {STATUS_LABELS[value]}</span>
                </label>
              );
            })}
          </div>
          {wrong("status")}
        </fieldset>
        <div className="field c5">
          <Label id={`${ids}-location`} optional>Work Location</Label>
          <Select
            label="Work Location"
            labelId={`${ids}-location`}
            value={location}
            placeholder="Select location"
            options={[...(location ? [{ value: "", label: "Clear location" }] : []), ...LOCATIONS.map((value) => ({ value, label: LOCATION_LABELS[value] }))]}
            onChange={(next) => { setLocation(next as Location | ""); change(); }}
          />
        </div>
        {status === "blocked" ? (
          <label className="field c12">
            <Label>Blocker Details</Label>
            <input className="input" value={blocker} maxLength={LIMITS.blocker} aria-required="true" aria-invalid={invalid("blocker")} onChange={(e) => { setBlocker(e.target.value); change("blocker"); }} />
            {wrong("blocker")}
          </label>
        ) : null}
        <label className="field c7">
          <Label optional>Outcome or Next Steps</Label>
          <input className="input" value={outcome} maxLength={LIMITS.outcome} onChange={(e) => { setOutcome(e.target.value); change("outcome"); }} />
          {wrong("outcome")}
        </label>
        <div className="c5">
          <FileField
            compact
            files={files}
            error={errors.attachmentIds}
            onBusy={setUploading}
            onUploaded={(id) => { uploaded.current.add(id); setDirty(true); }}
            onChange={(update) => { setFiles(update); change("attachmentIds"); }}
          />
        </div>
      </div>

      <footer className="entry-foot">
        {discarding ? (
          <>
            <span className="modal-note">Discard unsaved changes?</span>
            <button type="button" className="btn" autoFocus onClick={() => setDiscarding(false)}>Keep Editing</button>
            <button type="button" className="btn btn-danger" onClick={leave}>Discard Changes</button>
          </>
        ) : (
          <>
            {message ? <span className="modal-note error" role="alert">{message}</span> : <span className="modal-note muted small"><i className="required" aria-hidden="true">*</i> Required. Files: up to 5 of 10 MB, no patient or beneficiary data.</span>}
            {onCancel ? <button type="button" className="btn" onClick={() => (dirty ? setDiscarding(true) : leave())}>Cancel</button> : null}
            <button type="submit" className="btn btn-primary" disabled={saving || uploading}>
              {saving ? "Saving…" : uploading ? "Uploading…" : record ? "Save Changes" : (<><Plus size={16} aria-hidden="true" /> Save Work Entry</>)}
            </button>
          </>
        )}
      </footer>
    </form>
  );
}

/** "Others" sits straight after Internal Operations, set apart: it is not a programme and is never saved as one. */
function withOthers(options: Option[], programmes: Programme[], show: boolean): Option[] {
  if (!show) return options;
  const operations = programmes.find((p) => p.kind === "operations");
  const at = operations ? options.findIndex((o) => o.value === operations.id) + 1 : options.length;
  const others: Option = { value: OTHERS, label: "Others", keywords: "leave absence", tag: "Leave", opens: true, divider: true };
  const after = options.slice(at);
  return [...options.slice(0, at), others, ...(after.length ? [{ ...after[0], divider: true }, ...after.slice(1)] : [])];
}
