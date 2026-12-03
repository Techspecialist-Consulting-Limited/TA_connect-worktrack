"use client";

import { Eye, RotateCcw, Upload, X } from "lucide-react";
import { useRef, useState } from "react";
import { ACCEPT, canPreview, extensionOf, fileProblem, MAX_FILES_PER_RECORD } from "@/lib/attachments";
import { fileSize } from "@/lib/format";
import type { Attachment } from "@/lib/work-log";
import { FileIcon } from "../ui/AttachmentList";

interface Pending {
  key: number;
  file: File;
  progress: number;
  error?: string;
}

/** Sends one file and reports how far it has gone. */
function send(file: File, onProgress: (share: number) => void): Promise<Attachment> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", "/api/attachments");
    request.responseType = "json";
    request.upload.onprogress = (event) => event.lengthComputable && onProgress(event.loaded / event.total);
    request.onload = () => {
      const reply = request.response as { ok?: boolean; message?: string; attachment?: Attachment } | null;
      if (request.status === 200 && reply?.attachment) resolve(reply.attachment);
      else reject(new Error(reply?.message ?? "The upload failed."));
    };
    request.onerror = () => reject(new Error("Upload failed. Check the connection."));
    const body = new FormData();
    body.append("file", file);
    request.send(body);
  });
}

export function FileField({ files, onChange, onBusy, onUploaded, error, compact }: {
  compact?: boolean;
  files: Attachment[];
  onChange: (update: (current: Attachment[]) => Attachment[]) => void;
  onBusy: (busy: boolean) => void;
  onUploaded: (id: string) => void;
  error?: string;
}) {
  const [uploads, setUploads] = useState<Pending[]>([]);
  const [refusal, setRefusal] = useState("");
  const [over, setOver] = useState(false);
  const running = useRef(0);
  const keys = useRef(0);
  const input = useRef<HTMLInputElement>(null);

  const patch = (key: number, values: Partial<Pending>) => setUploads((all) => all.map((u) => (u.key === key ? { ...u, ...values } : u)));

  async function start(upload: Pending) {
    running.current += 1;
    onBusy(true);
    try {
      const saved = await send(upload.file, (progress) => patch(upload.key, { progress }));
      onUploaded(saved.id);
      onChange((current) => [...current, saved]);
      setUploads((all) => all.filter((u) => u.key !== upload.key));
    } catch (failure) {
      patch(upload.key, { error: failure instanceof Error ? failure.message : "The upload failed." });
    } finally {
      running.current -= 1;
      onBusy(running.current > 0);
    }
  }

  function add(chosen: FileList | null) {
    if (!chosen) return;
    setRefusal("");
    let room = MAX_FILES_PER_RECORD - files.length - uploads.length;
    const queued: Pending[] = [];
    for (const file of Array.from(chosen)) {
      const problem = fileProblem(file.name, file.size) ?? (room <= 0 ? `Up to ${MAX_FILES_PER_RECORD} files per work entry.` : null);
      if (problem) {
        setRefusal(problem);
        continue;
      }
      room -= 1;
      queued.push({ key: (keys.current += 1), file, progress: 0 });
    }
    setUploads((all) => [...all, ...queued]);
    queued.forEach(start);
    if (input.current) input.current.value = "";
  }

  const full = files.length + uploads.length >= MAX_FILES_PER_RECORD;
  return (
    <div className="field">
      <span className="label">Attachments<em>Optional</em></span>
      <div
        className={compact ? "dropzone dropzone-compact" : "dropzone"}
        data-over={over || undefined}
        data-full={full || undefined}
        onDragOver={(event) => {
          if (!event.dataTransfer.types.includes("Files")) return;
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setOver(false);
          add(event.dataTransfer.files);
        }}
      >
        <Upload size={18} aria-hidden="true" />
        <p>
          {full ? (
            `File limit reached (${MAX_FILES_PER_RECORD}). Remove a file to add another.`
          ) : (
            <>
              <span>{compact ? "Drop files or " : "Drop files here or "}<button type="button" className="link" onClick={() => input.current?.click()}>browse</button></span>
              {compact ? null : <span className="dropzone-hint">Up to {MAX_FILES_PER_RECORD} files of 10 MB. No patient or beneficiary data.</span>}
            </>
          )}
        </p>
        <input ref={input} type="file" multiple accept={ACCEPT} className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(event) => add(event.target.files)} />
      </div>
      {files.length || uploads.length ? (
        <ul className="attachments">
          {files.map((file) => (
            <li key={file.id}>
              <FileIcon name={file.fileName} />
              <span className="attachment-name">
                <strong>{file.fileName}</strong>
                <span>{extensionOf(file.fileName).toUpperCase()}, {fileSize(file.sizeBytes)}</span>
              </span>
              <span className="attachment-actions">
                {canPreview(file.mimeType) ? (
                  <a className="btn btn-quiet btn-icon" href={`/api/attachments/${file.id}`} target="_blank" rel="noopener" aria-label={`Preview ${file.fileName} in a new tab`}>
                    <Eye size={15} aria-hidden="true" />
                  </a>
                ) : null}
                <button type="button" className="btn btn-quiet btn-icon" aria-label={`Remove ${file.fileName}`} onClick={() => onChange((current) => current.filter((f) => f.id !== file.id))}>
                  <X size={16} aria-hidden="true" />
                </button>
              </span>
            </li>
          ))}
          {uploads.map((upload) => (
            <li key={upload.key} className={upload.error ? "is-failed" : undefined}>
              <FileIcon name={upload.file.name} />
              <span className="attachment-name">
                <strong>{upload.file.name}</strong>
                {upload.error ? (
                  <span className="error" role="alert">{upload.error}</span>
                ) : (
                  <progress max={1} value={upload.progress} aria-label={`Uploading ${upload.file.name}`} />
                )}
              </span>
              <span className="attachment-actions">
                {upload.error ? (
                  <>
                    <button
                      type="button"
                      className="btn btn-quiet btn-small"
                      aria-label={`Try ${upload.file.name} again`}
                      onClick={() => {
                        patch(upload.key, { error: undefined, progress: 0 });
                        start(upload);
                      }}
                    >
                      <RotateCcw size={14} aria-hidden="true" /> Retry
                    </button>
                    <button type="button" className="btn btn-quiet btn-icon" aria-label={`Remove ${upload.file.name}`} onClick={() => setUploads((all) => all.filter((u) => u.key !== upload.key))}>
                      <X size={16} aria-hidden="true" />
                    </button>
                  </>
                ) : (
                  <span className="muted small num">{Math.round(upload.progress * 100)}%</span>
                )}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      {refusal || error ? <p className="error" role="alert">{refusal || error}</p> : null}
    </div>
  );
}
