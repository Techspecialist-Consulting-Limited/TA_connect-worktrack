import { and, eq, isNull, lt } from "drizzle-orm";
import { currentViewer } from "@/lib/auth/session";
import { cleanFileName, contentMatches, extensionOf, FILE_TYPES, fileProblem, MAX_FILE_BYTES } from "@/lib/attachments";
import { db, schema } from "@/lib/db";
import { putFile, removeFiles, usesObjectStorage } from "@/lib/files/storage";

const { attachments, attachmentContents } = schema;
const refuse = (status: number, message: string) => Response.json({ ok: false, message }, { status });
const MAX_WAITING = 20;

/** Stores one file, which waits until a work record is saved with it. */
export async function POST(request: Request) {
  const viewer = await currentViewer();
  if (!viewer) return refuse(401, "Your session has ended. Sign in again.");
  if (viewer.role !== "staff") return refuse(403, "Only staff attach files.");
  // Another website cannot upload on a signed-in person's behalf.
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== request.headers.get("host")) return refuse(403, "This request was refused.");
  if (Number(request.headers.get("content-length") ?? 0) > MAX_FILE_BYTES + 64 * 1024) return refuse(413, "The file is larger than 10 MB.");

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return refuse(400, "Choose a file.");
  const fileName = cleanFileName(file.name);
  const problem = fileProblem(fileName, file.size);
  if (problem) return refuse(400, problem);
  const content = Buffer.from(await file.arrayBuffer());
  const extension = extensionOf(fileName);
  if (!contentMatches(extension, content)) return refuse(400, `${fileName} does not look like a ${extension.toUpperCase()} file.`);

  // Files never saved with a record are cleared after a day.
  const stale = await db
    .delete(attachments)
    .where(and(isNull(attachments.workLogId), lt(attachments.createdAt, new Date(Date.now() - 24 * 60 * 60 * 1000))))
    .returning({ id: attachments.id });
  await removeFiles(stale.map((file) => file.id));
  const waiting = await db.$count(attachments, and(eq(attachments.userId, viewer.id), isNull(attachments.workLogId)));
  if (waiting >= MAX_WAITING) return refuse(429, "Too many files are waiting. Save your record first.");

  const id = crypto.randomUUID();
  const hosted = usesObjectStorage();
  if (hosted) {
    try {
      await putFile(id, content, FILE_TYPES[extension]);
    } catch (error) {
      console.error("[storage]", error);
      return refuse(502, "The file could not be stored. Try again.");
    }
  }
  try {
    const saved = await db.transaction(async (tx) => {
      const [row] = await tx
        .insert(attachments)
        .values({ id, userId: viewer.id, fileName, mimeType: FILE_TYPES[extension], sizeBytes: content.length })
        .returning({ id: attachments.id, fileName: attachments.fileName, mimeType: attachments.mimeType, sizeBytes: attachments.sizeBytes });
      if (!hosted) await tx.insert(attachmentContents).values({ attachmentId: row.id, content });
      return row;
    });
    return Response.json({ ok: true, attachment: saved });
  } catch (error) {
    await removeFiles([id]);
    throw error;
  }
}
