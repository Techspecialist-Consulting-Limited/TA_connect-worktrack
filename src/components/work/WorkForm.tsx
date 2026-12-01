"use client";

import { CircleCheck, CircleDashed, OctagonAlert } from "lucide-react";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { saveWorkLogAction } from "@/app/(app)/actions";
import { hoursValue } from "@/lib/format";
import { LIMITS, LOCATION_LABELS, LOCATIONS, STATUS_LABELS, STATUSES, type Activity, type Attachment, type FieldErrors, type Location, type Programme, type Status } from "@/lib/work-log";
import { DatePicker } from "../ui/DatePicker";
import { Modal } from "../ui/Modal";
import { Select } from "../ui/Select";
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

/** One form for a new activity and for correcting one. */
export function WorkForm({ record, date, today, programmes, colours, titles, onClose, onSaved }: {
  record?: Activity;
  date: string;
  today: string;
  programmes: Programme[];
  colours: Record<string, string>;
  titles: string[];
  onClose: () => void;
  onSaved: (date: string) => void;
}) {
  const [workDate, setWorkDate] = useState(record?.workDate ?? date);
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

  // A new record starts at its first choice that is not already filled in.
  useEffect(() => {
    form.current?.querySelector<HTMLElement>('[role="combobox"]')?.focus({ preventScroll: true });
  }, []);

  // Closing the tab or reloading would lose what has been typed.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // After a refused save, the first problem is brought into view.
  useEffect(() => {
    if (Object.values(errors).some(Boolean)) form.current?.querySelector(".error")?.scrollIntoView({ block: "center" });
  }, [errors]);

  /** Files added in this window are removed again if it is closed without saving. */
  function discard() {
    for (const id of uploaded.current) fetch(`/api/attachments/${id}`, { method: "DELETE", keepalive: true });
    onClose();
  }

  const close = () => {
    if (saving) return;
    if (dirty) setDiscarding(true);
    else discard();
  };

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
          workDate, programmeId, title, description,
          durationMinutes: total,
          status, location, outcome, blocker,
          attachmentIds: files.map((f) => f.id),
        });
        if (result.ok) {
          onSaved(workDate);
          return;
        }
        setErrors(result.fields ?? {});
        setMessage(result.message);
      } catch {
        setMessage("The connection failed, so nothing was saved. Try again.");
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
    <Modal
      size="form"
      title={record ? "Edit activity" : "Log work"}
      subtitle={record ? "Changes update your totals and timesheet." : "Add what you worked on and how long it took."}
      onClose={close}
      footer={
        discarding ? (
          <>
            <span className="modal-note">Close without saving your changes?</span>
            <button type="button" className="btn" autoFocus onClick={() => setDiscarding(false)}>Keep editing</button>
            <button type="button" className="btn btn-danger" onClick={discard}>Discard changes</button>
          </>
        ) : (
          <>
            {message ? <span className="modal-note error" role="alert">{message}</span> : <span className="modal-note muted"><i className="required" aria-hidden="true">*</i> Required</span>}
            <button type="button" className="btn" onClick={close}>Cancel</button>
            <button type="submit" form={`${ids}-form`} className="btn btn-primary" disabled={saving || uploading}>
              {saving ? "Saving…" : uploading ? "Uploading…" : "Save work"}
            </button>
          </>
        )
      }
    >
      <form ref={form} id={`${ids}-form`} className="work-form" onSubmit={submit} noValidate>
        <section>
          <div className="field">
            <Label id={`${ids}-date`}>Date</Label>
            <DatePicker label="Date" labelId={`${ids}-date`} format="long" value={workDate} today={today} max={today} invalid={invalid("workDate")} onChange={(next) => { setWorkDate(next); change("workDate"); }} />
            {wrong("workDate")}
          </div>
          <div className="field">
            <Label id={`${ids}-programme`}>Programme or project</Label>
            <Select
              searchable
              label="Programme or project"
              labelId={`${ids}-programme`}
              placeholder="Choose a programme"
              invalid={invalid("programmeId")}
              value={programmeId}
              options={programmes.filter((p) => p.isActive || p.id === record?.programmeId).map((p) => ({ value: p.id, label: p.name, keywords: p.shortName, colour: colours[p.id] }))}
              onChange={(next) => { setProgrammeId(next); change("programmeId"); }}
            />
            {wrong("programmeId")}
          </div>
          <div className="field span">
            <Label id={`${ids}-title`}>Activity title</Label>
            <TitleField value={title} titles={titles} maxLength={LIMITS.title} invalid={invalid("title")} labelId={`${ids}-title`} onChange={(next) => { setTitle(next); change("title"); }} />
            {wrong("title")}
          </div>
          <label className="field span">
            <Label>What did you do?</Label>
            <textarea className="input" rows={3} value={description} maxLength={LIMITS.description} aria-required="true" aria-invalid={invalid("description")} onChange={(e) => { setDescription(e.target.value); change("description"); }} />
            {wrong("description")}
          </label>
        </section>

        <section>
          <fieldset className="field span">
            <legend><Label>Time spent</Label></legend>
            <div className="duration">
              <label><input className="input num" type="number" inputMode="numeric" min={0} max={24} step={1} value={wholeHours} placeholder="0" aria-invalid={invalid("durationMinutes")} onChange={(e) => { setWholeHours(e.target.value); change("durationMinutes"); }} /> hours</label>
              <label><input className="input num" type="number" inputMode="numeric" min={0} max={59} step={15} value={minutes} placeholder="0" aria-invalid={invalid("durationMinutes")} onChange={(e) => { setMinutes(e.target.value); change("durationMinutes"); }} /> minutes</label>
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
          <fieldset className="field">
            <legend><Label>Status</Label></legend>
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
          <div className="field">
            <Label id={`${ids}-location`} optional>Location</Label>
            <Select
              label="Location"
              labelId={`${ids}-location`}
              value={location}
              options={[{ value: "", label: "Not specified" }, ...LOCATIONS.map((value) => ({ value, label: LOCATION_LABELS[value] }))]}
              onChange={(next) => { setLocation(next as Location | ""); change(); }}
            />
          </div>
          {status === "blocked" ? (
            <label className="field span">
              <Label>What is blocking the work?</Label>
              <input className="input" value={blocker} maxLength={LIMITS.blocker} aria-required="true" aria-invalid={invalid("blocker")} onChange={(e) => { setBlocker(e.target.value); change("blocker"); }} />
              {wrong("blocker")}
            </label>
          ) : null}
        </section>

        <section>
          <label className="field span">
            <Label optional>Outcome or next steps</Label>
            <textarea className="input" rows={2} value={outcome} maxLength={LIMITS.outcome} onChange={(e) => { setOutcome(e.target.value); change("outcome"); }} />
            {wrong("outcome")}
          </label>
          <div className="span">
            <FileField
              files={files}
              error={errors.attachmentIds}
              onBusy={setUploading}
              onUploaded={(id) => { uploaded.current.add(id); setDirty(true); }}
              onChange={(update) => { setFiles(update); change("attachmentIds"); }}
            />
          </div>
        </section>
      </form>
    </Modal>
  );
}
