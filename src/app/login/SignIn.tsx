"use client";

import { Eye, EyeOff, LoaderCircle, LockKeyhole, Mail, X } from "lucide-react";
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
const WEEK = [["Mon", 8.5], ["Tue", 8.5], ["Wed", 8.5], ["Thu", 8.5], ["Fri", 6]] as const;

/**
 * The sign-in card, kept on the page while closed so a half-typed address is still there when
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
        <div className="signin-card">
          <div className="signin-art">
            <Brand />
            <p className="signin-pitch">
              <strong>Daily work, <span>in one place.</span></strong>
              Log activities, check timesheets and review reports.
            </p>
            {/* The standard week filling up: a picture of the idea, not anyone's figures. */}
            <div className="signin-week" aria-hidden="true">
              {WEEK.map(([day, hours], index) => (
                <div key={day}>
                  <span>{day}</span>
                  <i><b style={{ width: `${(hours / 8.5) * 100}%`, animationDelay: `${850 + index * 140}ms` }} /></i>
                  <em>{hours}h</em>
                </div>
              ))}
              <p><span>Scheduled Hours</span><strong>40h</strong></p>
            </div>
          </div>
          <div className="signin-main">
            <button type="button" className="btn btn-quiet btn-icon signin-close" aria-label="Close sign in" onClick={close}><X size={19} aria-hidden="true" /></button>
            <div className="signin-head">
              <h2 id="signin-title">Welcome back</h2>
              <p>Sign in with your work email and password.</p>
            </div>
            <form action={action} onSubmit={check} noValidate>
              <div className="field">
                <label className="label" htmlFor="signin-email">Email address</label>
                <span className="signin-input">
                  <Mail size={18} aria-hidden="true" />
                  <input ref={emailField} id="signin-email" className="input" type="email" name="email" autoComplete="username" placeholder="name@example.org" value={email} aria-invalid={Boolean(errors.email) || undefined} aria-describedby={errors.email ? "signin-email-error" : undefined}
                    onChange={(e) => { setEmail(e.target.value); setErrors((now) => ({ ...now, email: undefined })); }} />
                </span>
                {errors.email ? <span className="error" id="signin-email-error" role="alert">{errors.email}</span> : null}
              </div>
              <div className="field">
                <label className="label" htmlFor="signin-password">Password</label>
                <span className="signin-input has-toggle">
                  <LockKeyhole size={18} aria-hidden="true" />
                  <input ref={passwordField} id="signin-password" className="input" type={shown ? "text" : "password"} name="password" autoComplete="current-password" placeholder="Your password" value={password} aria-invalid={Boolean(errors.password) || undefined} aria-describedby={errors.password ? "signin-password-error" : undefined}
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
