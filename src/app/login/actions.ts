"use server";

import { AuthError } from "next-auth";
import { signIn, signOut } from "@/lib/auth/auth";

export interface SignInState {
  error?: string;
  email?: string;
}

export async function signInAction(_previous: SignInState, form: FormData): Promise<SignInState> {
  const email = String(form.get("email") ?? "");
  const password = String(form.get("password") ?? "");
  if (!email.trim() || !password) return { email, error: "Enter your email address and password." };
  try {
    await signIn("credentials", { email, password, redirectTo: "/" });
  } catch (error) {
    if (!(error instanceof AuthError)) throw error; // the redirect after a successful sign-in
    const waiting = (error as { code?: string }).code === "too_many_attempts";
    return { email, error: waiting ? "Too many attempts. Wait five minutes, then try again." : "That email address and password do not match." };
  }
  return {};
}

export async function signOutAction(): Promise<void> {
  await signOut({ redirectTo: "/login" });
}
