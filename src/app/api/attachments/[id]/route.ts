import { and, eq, isNull } from "drizzle-orm";
import { canOpenFile } from "@/lib/auth/scope";
import { currentViewer } from "@/lib/auth/session";
import { canPreview } from "@/lib/attachments";
import { db, schema } from "@/lib/db";
import { openFile, removeFiles, usesObjectStorage } from "@/lib/files/storage";

const { attachments, attachmentContents, workLogs, users } = schema;
const refuse = (status: number, message: string) => Response.json({ ok: false, message }, { status });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * A file is given to its owner, or to an executive once it is part of a work record. Anything
 * else is "not found", so a guess reveals nothing.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const viewer = await currentViewer();
  if (!viewer) return refuse(401, "Sign in to open this file.");
  const { id } = await params;
  if (!UUID.test(id)) return refuse(404, "File not found.");
  const [row] = await db
    .select({ file: attachments, content: attachmentContents.content, deletedAt: workLogs.deletedAt, ownerDepartmentId: users.departmentId })
    .from(attachments)
    .innerJoin(users, eq(users.id, attachments.userId))
    .leftJoin(attachmentContents, eq(attachmentContents.attachmentId, attachments.id))
    .leftJoin(workLogs, eq(workLogs.id, attachments.workLogId))
    .where(eq(attachments.id, id))
    .limit(1);
  const allowed = row && !row.deletedAt && canOpenFile(viewer, { ownerId: row.file.userId, ownerDepartmentId: row.ownerDepartmentId, attachedToRecord: Boolean(row.file.workLogId) });
  if (!allowed) return refuse(404, "File not found.");

  // The contents are in the database on a laptop and in object storage when hosted.
  let body: BodyInit | null = row.content ? new Uint8Array(row.content) : null;
  if (!body && usesObjectStorage()) {
    try {
      body = await openFile(id);
    } catch (error) {
      console.error("[storage]", error);
      return refuse(502, "The file could not be fetched. Try again.");
    }
  }
  if (!body) return refuse(404, "File not found.");

  const inline = canPreview(row.file.mimeType) && new URL(request.url).searchParams.get("download") === null;
  return new Response(body, {
    headers: {
      "Content-Type": row.file.mimeType,
      "Content-Length": String(row.file.sizeBytes),
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(row.file.fileName)}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'",
    },
  });
}

/** Removes a file that has not yet been saved with a record. */
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const viewer = await currentViewer();
  if (!viewer) return refuse(401, "Your session has ended. Sign in again.");
  const { id } = await params;
  if (!UUID.test(id)) return refuse(404, "File not found.");
  const removed = await db
    .delete(attachments)
    .where(and(eq(attachments.id, id), eq(attachments.userId, viewer.id), isNull(attachments.workLogId)))
    .returning({ id: attachments.id });
  if (!removed.length) return refuse(404, "File not found.");
  await removeFiles([id]);
  return Response.json({ ok: true });
}
