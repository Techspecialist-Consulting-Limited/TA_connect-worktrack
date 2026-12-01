"use client";

import { CircleCheck } from "lucide-react";
import { useActionState, useRef, useState, useTransition } from "react";
import { Avatar } from "@/components/Avatar";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth/limits";
import { changePasswordAction, savePhotoAction, type FormState } from "./actions";

const SIDE = 192;

/** Crops the middle of a photograph to a small square before it is sent. */
async function toSquare(file: File): Promise<string> {
  const image = await createImageBitmap(file);
  const side = Math.min(image.width, image.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIDE;
  canvas.getContext("2d")!.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, SIDE, SIDE);
  return canvas.toDataURL("image/jpeg", 0.85);
}

export function PhotoField({ name, detail, url }: { name: string; detail: string; url: string | null }) {
  const input = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<FormState>({});
  const [busy, start] = useTransition();
  const save = (make: () => Promise<string | null>) =>
    start(async () => {
      try {
        setState(await savePhotoAction(await make()));
      } catch {
        setState({ error: "That photo could not be used. Choose a JPG or PNG." });
      }
    });
  return (
    <div className="photo">
      <Avatar name={name} url={url} size={72} />
      <div className="photo-name">
        <strong>{name}</strong>
        <span>{detail}</span>
      </div>
      <div className="actions">
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" tabIndex={-1} aria-hidden="true"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) save(() => toSquare(file));
          }} />
        <button type="button" className="btn" disabled={busy} onClick={() => input.current?.click()}>{url ? "Change photo" : "Add photo"}</button>
        {url ? <button type="button" className="btn btn-quiet" disabled={busy} onClick={() => save(async () => null)}>Remove</button> : null}
        <span className={state.error ? "error" : "muted small"} role="status">{state.error ?? state.done}</span>
      </div>
    </div>
  );
}

export function PasswordForm({ changed }: { changed: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(changePasswordAction, {});
  return (
    <form action={action} className="password-form">
      <label className="field"><span className="label">Current password</span><input className="input" type="password" name="current" autoComplete="current-password" required /></label>
      <label className="field"><span className="label">New password<em>At least {MIN_PASSWORD_LENGTH} characters</em></span><input className="input" type="password" name="next" autoComplete="new-password" minLength={MIN_PASSWORD_LENGTH} required /></label>
      <label className="field"><span className="label">New password again</span><input className="input" type="password" name="again" autoComplete="new-password" minLength={MIN_PASSWORD_LENGTH} required /></label>
      {state.error ? <p className="notice" role="alert">{state.error}</p> : null}
      {changed && !state.error ? <p className="success" role="status"><CircleCheck size={16} aria-hidden="true" /> Password changed.</p> : null}
      <button type="submit" className="btn btn-primary" disabled={pending}>{pending ? "Changing…" : "Change password"}</button>
    </form>
  );
}
