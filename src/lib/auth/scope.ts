/**
 * Who may see whose work. An executive sees everyone; a supervisor sees only the people in their
 * own department (and, with no department, nobody); staff see only themselves. Every place that
 * reads other people's records asks here, so the rule cannot be forgotten on one page.
 */
import type { Role } from "./roles.ts";

export interface Seer {
  id: string;
  role: Role;
  departmentId: string | null;
}

export interface Seen {
  id: string;
  departmentId: string | null;
}

export function canSee(viewer: Seer, person: Seen): boolean {
  if (viewer.role === "executive") return true;
  if (viewer.role === "supervisor") return Boolean(viewer.departmentId) && person.departmentId === viewer.departmentId;
  return person.id === viewer.id;
}

/** The people a viewer may see, out of a list. */
export const visible = <T extends Seen>(viewer: Seer, people: T[]): T[] => people.filter((person) => canSee(viewer, person));

/** Whether a stored file may be opened: its owner, or whoever may see its owner, once it is part of a record. */
export function canOpenFile(viewer: Seer, file: { ownerId: string; ownerDepartmentId: string | null; attachedToRecord: boolean }): boolean {
  if (file.ownerId === viewer.id) return true;
  return viewer.role !== "staff" && file.attachedToRecord && canSee(viewer, { id: file.ownerId, departmentId: file.ownerDepartmentId });
}
