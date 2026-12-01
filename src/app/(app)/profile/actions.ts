"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { signIn } from "@/lib/auth/auth";
import { hashPassword, MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH, verifyPassword } from "@/lib/auth/password";
import { currentViewer } from "@/lib/auth/session";
import { db, schema } from "@/lib/db";

const { users, auditEvents } = schema;

export interface FormState {
  error?: string;
  done?: string;
}

export async function changePasswordAction(_previous: FormState, form: FormData): Promise<FormState> {
  const viewer = await currentViewer();
  if (!viewer) return { error: "Your session has ended. Sign in again." };
  const current = String(form.get("current") ?? "");
  const next = String(form.get("next") ?? "");
  const again = String(form.get("again") ?? "");
  if (next.length < MIN_PASSWORD_LENGTH || next.length > MAX_PASSWORD_LENGTH) return { error: `Use at least ${MIN_PASSWORD_LENGTH} characters.` };
  if (next !== again) return { error: "The two new passwords are not the same." };
  const [user] = await db.select().from(users).where(eq(users.id, viewer.id)).limit(1);
  if (!(await verifyPassword(current, user.passwordHash))) return { error: "The current password is not correct." };
  if (current === next) return { error: "Choose a password that differs from the current one." };

  const passwordHash = await hashPassword(next);
  await db.transaction(async (tx) => {
    await tx.update(users).set({ passwordHash, passwordVersion: user.passwordVersion + 1, updatedAt: new Date() }).where(eq(users.id, user.id));
    await tx.insert(auditEvents).values({ actorId: user.id, action: "user.password_changed", entityType: "user", entityId: user.id });
  });
  // Every earlier session has ended; this one starts again with the new password.
  await signIn("credentials", { email: user.email, password: next, redirectTo: "/profile?password=changed" });
  return { done: "Password changed." };
}

const PHOTO = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/;

export async function savePhotoAction(dataUrl: string | null): Promise<FormState> {
  const viewer = await currentViewer();
  if (!viewer) return { error: "Your session has ended. Sign in again." };
  if (dataUrl !== null && (typeof dataUrl !== "string" || dataUrl.length > 150_000 || !PHOTO.test(dataUrl))) return { error: "Choose a smaller JPG or PNG photo." };
  await db.transaction(async (tx) => {
    await tx.update(users).set({ avatarUrl: dataUrl, updatedAt: new Date() }).where(eq(users.id, viewer.id));
    await tx.insert(auditEvents).values({ actorId: viewer.id, action: dataUrl ? "user.photo_changed" : "user.photo_removed", entityType: "user", entityId: viewer.id });
  });
  revalidatePath("/", "layout");
  return { done: dataUrl ? "Photo saved." : "Photo removed." };
}
