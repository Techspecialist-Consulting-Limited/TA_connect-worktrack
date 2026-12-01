"use client";

import { Eye, EyeOff, LoaderCircle, X } from "lucide-react";
import { createContext, useActionState, useContext, useEffect, useRef, useState } from "react";
import { Brand } from "@/components/Brand";
import { signInAction, type SignInState } from "./actions";

const Open = createContext<() => void>(() => {});

export function SignInButton({ className, children = "Sign in" }: { className?: string; children?: React.ReactNode }) {
  const open = useContext(Open);
  return (
    <button type="button" className={className ?? "btn btn-primary"} aria-haspopup="dialog" onClick={open}>
      {children}
    </button>
  );
}

const EMAIL = /^\S+@\S+\.\S+$/;

/**
 * The sign-in panel, kept on the page while closed so a half-typed address is still there when
 * it opens again. The browser's dialog traps focus, closes on Escape and gives focus back.
 */
export function SignIn({ children, startOpen }: { children: React.ReactNode; startOpen?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const emailField = useRef<HTMLInputElement>(null);
  const passwordField = useRef<HTMLInputElement>(null);
  const pressedOutside = useRef(false);
  const [state, action, pending] = useActionState<SignInState, FormData>(signInAction, {});
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [shown, setShown] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const open = () => {
    if (!dialog.current || dialog.current.open) return;
    dialog.current.showModal();
    (email ? passwordField : emailField).current?.focus();
  };
  const close = () => dialog.current?.close();

  useEffect(() => {
    if (startOpen && dialog.current && !dialog.current.open) {
      dialog.current.showModal();
      emailField.current?.focus();
    }
  }, [startOpen]);

  function check(event: React.FormEvent) {
    const found = {
      email: !email.trim() ? "Enter your email address." : !EMAIL.test(email.trim()) ? "Enter a full email address, such as name@example.org." : undefined,
      password: password ? undefined : "Enter your password.",
    };
    setErrors(found);
    if (found.email || found.password) {
      event.preventDefault();
      (found.email ? emailField : passwordField).current?.focus();
    }
  }

  return (
    <Open value={open}>
      {children}
      <dialog
        ref={dialog}
        className="signin"
        aria-labelledby="signin-title"
        onMouseDown={(event) => {
          pressedOutside.current = event.target === dialog.current;
        }}
        onClick={(event) => {
          if (pressedOutside.current && event.target === dialog.current) close();
        }}
      >
        <div className="signin-panel">
          <div className="signin-top">
            <Brand />
            <button type="button" className="btn btn-quiet btn-icon" aria-label="Close sign in" onClick={close}><X size={19} aria-hidden="true" /></button>
          </div>
          <div className="signin-body">
            <div>
              <h2 id="signin-title">Welcome back</h2>
              <p>Sign in with your work email and password.</p>
            </div>
            <form action={action} onSubmit={check} noValidate>
              <div className="field">
                <label className="label" htmlFor="signin-email">Email address</label>
                <input ref={emailField} id="signin-email" className="input" type="email" name="email" autoComplete="username" value={email} aria-invalid={Boolean(errors.email) || undefined} aria-describedby={errors.email ? "signin-email-error" : undefined}
                  onChange={(e) => { setEmail(e.target.value); setErrors((now) => ({ ...now, email: undefined })); }} />
                {errors.email ? <span className="error" id="signin-email-error" role="alert">{errors.email}</span> : null}
              </div>
              <div className="field">
                <label className="label" htmlFor="signin-password">Password</label>
                <span className="password">
                  <input ref={passwordField} id="signin-password" className="input" type={shown ? "text" : "password"} name="password" autoComplete="current-password" value={password} aria-invalid={Boolean(errors.password) || undefined} aria-describedby={errors.password ? "signin-password-error" : undefined}
                    onChange={(e) => { setPassword(e.target.value); setErrors((now) => ({ ...now, password: undefined })); }} />
                  <button type="button" className="btn btn-quiet btn-icon" aria-label="Show password" aria-pressed={shown} onClick={() => setShown(!shown)}>
                    {shown ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
                  </button>
                </span>
                {errors.password ? <span className="error" id="signin-password-error" role="alert">{errors.password}</span> : null}
              </div>
              {state.error && !pending ? <p className="notice" role="alert">{state.error}</p> : null}
              <button type="submit" className="btn btn-primary signin-submit" disabled={pending}>
                {pending ? (<><LoaderCircle size={17} className="spin" aria-hidden="true" /> Signing in…</>) : "Sign in"}
              </button>
            </form>
          </div>
        </div>
      </dialog>
    </Open>
  );
}
