/** What a work record may hold. Used by the form for quick feedback and by the server to decide. */
import { isDateKey } from "./dates.ts";

export const STATUSES = ["in_progress", "completed", "blocked"] as const;
export type Status = (typeof STATUSES)[number];
export const STATUS_LABELS: Record<Status, string> = { in_progress: "In progress", completed: "Completed", blocked: "Blocked" };

export const LOCATIONS = ["office", "field", "remote", "other"] as const;
export type Location = (typeof LOCATIONS)[number];
export const LOCATION_LABELS: Record<Location, string> = { office: "Office", field: "Field", remote: "Remote", other: "Other" };

export const LIMITS = { title: 140, description: 2000, outcome: 1000, blocker: 500, dayMinutes: 24 * 60 };

export interface Attachment {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface Activity {
  id: string;
  userId: string;
  programmeId: string;
  programme: string;
  workDate: string;
  title: string;
  description: string;
  durationMinutes: number;
  status: Status;
  location: Location | null;
  outcome: string | null;
  blocker: string | null;
  version: number;
  attachments: Attachment[];
}

export interface Programme {
  id: string;
  name: string;
  shortName: string;
  kind: "programme" | "operations";
  isActive: boolean;
}

export interface WorkLogInput {
  id?: string;
  version?: number;
  workDate: string;
  programmeId: string;
  title: string;
  description: string;
  durationMinutes: number;
  status: Status | "";
  location: Location | "";
  outcome: string;
  blocker: string;
  attachmentIds: string[];
}

export type FieldErrors = Partial<Record<"workDate" | "programmeId" | "title" | "description" | "durationMinutes" | "status" | "blocker" | "outcome" | "attachmentIds", string>>;

export function validateWorkLog(input: WorkLogInput, today: string, maxFiles: number): FieldErrors {
  const errors: FieldErrors = {};
  if (!isDateKey(input.workDate)) errors.workDate = "Choose a date.";
  else if (input.workDate > today) errors.workDate = "Work cannot be recorded for a future date.";
  if (!input.programmeId) errors.programmeId = "Choose a programme.";
  if (!input.title.trim()) errors.title = "Give the activity a short title.";
  else if (input.title.length > LIMITS.title) errors.title = `Keep the title under ${LIMITS.title} characters.`;
  if (!input.description.trim()) errors.description = "Describe the work you did.";
  else if (input.description.length > LIMITS.description) errors.description = `Keep the description under ${LIMITS.description} characters.`;
  const minutes = input.durationMinutes;
  if (!Number.isInteger(minutes) || minutes <= 0) errors.durationMinutes = "Enter how long the work took.";
  else if (minutes > LIMITS.dayMinutes) errors.durationMinutes = "A day has 24 hours.";
  if (!STATUSES.includes(input.status as Status)) errors.status = "Choose a status.";
  if (input.status === "blocked" && !input.blocker.trim()) errors.blocker = "Say briefly what is blocking the work.";
  else if (input.blocker.length > LIMITS.blocker) errors.blocker = `Keep the blocker under ${LIMITS.blocker} characters.`;
  if (input.outcome.length > LIMITS.outcome) errors.outcome = `Keep this under ${LIMITS.outcome} characters.`;
  if (input.attachmentIds.length > maxFiles) errors.attachmentIds = `Attach no more than ${maxFiles} files.`;
  return errors;
}
