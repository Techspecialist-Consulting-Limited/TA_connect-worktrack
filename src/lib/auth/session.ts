import "server-only";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db, schema } from "../db";
import { auth } from "./auth";
import { HOME, type Role } from "./roles";

export interface Viewer {
  id: string;
  email: string;
  role: Role;
  fullName: string;
  staffCode: string;
  jobTitle: string;
  department: string | null;
  departmentId: string | null;
  avatarUrl: string | null;
}

/**
 * The signed-in person, read from the database on every request. A deactivated account or a
 * changed password ends the session at once; the browser's cookie is never trusted for the role.
 */
export const currentViewer = cache(async (): Promise<Viewer | null> => {
  const session = await auth();
  const claim = session?.user as { id?: string; passwordVersion?: number } | undefined;
  if (!claim?.id) return null;
  const [row] = await db
    .select({ user: schema.users, department: schema.departments.name })
    .from(schema.users)
    .leftJoin(schema.departments, eq(schema.departments.id, schema.users.departmentId))
    .where(eq(schema.users.id, claim.id))
    .limit(1);
  if (!row || !row.user.isActive || row.user.passwordVersion !== claim.passwordVersion) return null;
  const { id, email, role, fullName, staffCode, jobTitle, avatarUrl } = row.user;
  return { id, email, role, fullName, staffCode, jobTitle, avatarUrl, department: row.department, departmentId: row.user.departmentId };
});

/** For pages: sends anyone without one of the roles to where they belong. */
export async function requirePage(roles: Role | Role[]): Promise<Viewer> {
  const viewer = await currentViewer();
  if (!viewer) redirect("/login");
  if (!(Array.isArray(roles) ? roles : [roles]).includes(viewer.role)) redirect(HOME[viewer.role]);
  return viewer;
}

export class AccessError extends Error {
  constructor(public status: 401 | 403, message: string) {
    super(message);
  }
}

/** For actions and API routes: refuses instead of redirecting. */
export async function requireViewer(roles?: Role | Role[]): Promise<Viewer> {
  const viewer = await currentViewer();
  if (!viewer) throw new AccessError(401, "Please sign in again.");
  if (roles && !(Array.isArray(roles) ? roles : [roles]).includes(viewer.role)) throw new AccessError(403, "You do not have access to this.");
  return viewer;
}
