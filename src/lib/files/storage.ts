/**
 * Where attached files live. With the Neon database they go to its object storage, in the
 * private bucket declared in neon.ts; on a laptop they stay in PostgreSQL. Either way the app
 * hands a file out only after checking who is asking: the bucket is never opened to the public.
 */
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { databaseTarget } from "../env/database.mjs";

export const BUCKET = "uploads";
const objectKey = (id: string) => `attachments/${id}`;

/** Files follow the database, so each row and its file are always in the same place. */
export const usesObjectStorage = () => databaseTarget(process.env.DATABASE_URL) === "neon";

let client: S3Client | undefined;

function storage(): S3Client {
  const { AWS_ENDPOINT_URL_S3: endpoint, AWS_REGION: region, AWS_ACCESS_KEY_ID: accessKeyId, AWS_SECRET_ACCESS_KEY: secretAccessKey } = process.env;
  if (!endpoint || !region || !accessKeyId || !secretAccessKey) {
    throw new Error("Object storage is not set up: the AWS_ENDPOINT_URL_S3, AWS_REGION, AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY settings are needed.");
  }
  // Neon addresses buckets by path.
  return (client ??= new S3Client({ endpoint, region, credentials: { accessKeyId, secretAccessKey }, forcePathStyle: true }));
}

export async function putFile(id: string, content: Buffer, contentType: string): Promise<void> {
  await storage().send(new PutObjectCommand({ Bucket: BUCKET, Key: objectKey(id), Body: content, ContentType: contentType }));
}

/** The file as a stream, so a large download is not held in memory, or null when it is not there. */
export async function openFile(id: string): Promise<ReadableStream | null> {
  try {
    const found = await storage().send(new GetObjectCommand({ Bucket: BUCKET, Key: objectKey(id) }));
    return found.Body?.transformToWebStream() ?? null;
  } catch (error) {
    if (error instanceof Error && error.name === "NoSuchKey") return null;
    throw error;
  }
}

/**
 * Removes files whose records are already gone. A failure is logged and not passed on: it
 * leaves an unused object behind, which no one can reach.
 */
export async function removeFiles(ids: string[]): Promise<void> {
  if (!ids.length || !usesObjectStorage()) return;
  const results = await Promise.allSettled(ids.map((id) => storage().send(new DeleteObjectCommand({ Bucket: BUCKET, Key: objectKey(id) }))));
  for (const result of results) if (result.status === "rejected") console.error("[storage] a file was not removed:", result.reason);
}
