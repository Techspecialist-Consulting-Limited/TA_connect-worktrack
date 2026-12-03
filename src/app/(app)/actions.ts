"use server";

import { revalidatePath } from "next/cache";
import { currentViewer } from "@/lib/auth/session";
import { cancelLeave, saveLeave, type LeaveResult } from "@/lib/data/leave";
import { deleteWorkLog, saveWorkLog, type Result } from "@/lib/data/mutations";
import type { WorkLogInput } from "@/lib/work-log";

const signedOut: Result = { ok: false, message: "Your session has ended. Sign in again." };

const text = (value: unknown) => (typeof value === "string" ? value : "");

export async function saveWorkLogAction(input: WorkLogInput): Promise<Result> {
  const viewer = await currentViewer();
  if (!viewer) return signedOut;
  // The browser may send anything; only the expected shape goes further.
  const result = await saveWorkLog(viewer, {
    id: input.id ? text(input.id) : undefined,
    version: Number(input.version),
    workDate: text(input.workDate),
    programmeId: text(input.programmeId),
    title: text(input.title),
    description: text(input.description),
    durationMinutes: Number(input.durationMinutes),
    status: text(input.status) as WorkLogInput["status"],
    location: (["office", "field", "remote", "other"].includes(text(input.location)) ? input.location : "") as WorkLogInput["location"],
    outcome: text(input.outcome),
    blocker: text(input.blocker),
    attachmentIds: Array.isArray(input.attachmentIds) ? input.attachmentIds.map(text).slice(0, 20) : [],
  });
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

export async function deleteWorkLogAction(id: string, version: number): Promise<Result> {
  const viewer = await currentViewer();
  if (!viewer) return signedOut;
  const result = await deleteWorkLog(viewer, text(id), Number(version));
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

export async function saveLeaveAction(input: { id?: string; version?: number; startDate: string; endDate: string }): Promise<LeaveResult> {
  const viewer = await currentViewer();
  if (!viewer) return { ok: false, message: "Your session has ended. Sign in again." };
  const result = await saveLeave(viewer, {
    id: input?.id ? text(input.id) : undefined,
    version: Number(input?.version),
    startDate: text(input?.startDate),
    endDate: text(input?.endDate),
  });
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

export async function cancelLeaveAction(id: string, version: number): Promise<LeaveResult> {
  const viewer = await currentViewer();
  if (!viewer) return { ok: false, message: "Your session has ended. Sign in again." };
  const result = await cancelLeave(viewer, text(id), Number(version));
  if (result.ok) revalidatePath("/", "layout");
  return result;
}
