/**
 * Loads the demonstration files into an empty local database and creates the sign-ins.
 * It never changes a database that already holds people, so it cannot overwrite work.
 */
import { randomInt } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { hashPassword } from "../src/lib/auth/password.ts";
import * as schema from "../src/lib/db/schema.ts";
import { scriptDatabase } from "../src/lib/env/database.mjs";
import { putFile, usesObjectStorage } from "../src/lib/files/storage.ts";
import { DEFAULT_SCHEDULE } from "../src/lib/schedule.ts";
import { PROGRAMMES, readDemoData, stableId } from "./demo/data.ts";

const root = resolve(import.meta.dirname, "..");
const loginsFile = process.env.TACONNECT_LOGINS ?? join(root, "demo-logins.txt");
/** The three accounts used in the presentation: a staff member, an executive and a supervisor. */
const FEATURED = ["TAC-D001", "TAC-E001", "TAC-S001"];

const WORDS = ["amber", "baobab", "cedar", "delta", "ember", "falcon", "granite", "harbour", "indigo", "juniper", "kestrel", "lagoon", "meadow", "nectar", "orchid", "pepper", "quartz", "river", "savanna", "timber", "umber", "valley", "willow", "yarrow"];
const newPassword = () => `${WORDS[randomInt(WORDS.length)]}-${WORDS[randomInt(WORDS.length)]}-${randomInt(1000, 10000)}`;

/** Passwords are kept in one local file, so rebuilding the demonstration does not change them. */
function passwords(): Record<string, string> {
  const known: Record<string, string> = {};
  if (existsSync(loginsFile)) {
    for (const match of readFileSync(loginsFile, "utf8").matchAll(/^(\S+)\s+\S+@\S+\s+(\S+)\s*$/gm)) known[match[1]] = match[2];
  }
  for (const key of [...FEATURED, "OTHER-STAFF"]) known[key] ??= newPassword();
  return known;
}

const data = readDemoData(join(root, "demo-data"));
const { url, ssl } = scriptDatabase(process.env);
const client = postgres(url, { ssl, max: 1, onnotice: () => {} });
const db = drizzle(client, { schema });

try {
  const existing = await db.select({ id: schema.users.id }).from(schema.users).limit(1);
  if (existing.length) {
    console.log("The database already holds the demonstration records; nothing was changed.");
  } else {
    const secret = passwords();
    const hashes = new Map<string, string>();
    for (const [key, value] of Object.entries(secret)) hashes.set(key, await hashPassword(value));

    // Files go to object storage first: if that fails the database stays empty and this can run again.
    const hosted = usesObjectStorage();
    if (hosted) {
      for (let i = 0; i < data.files.length; i += 8) await Promise.all(data.files.slice(i, i + 8).map((file) => putFile(file.id, file.content, file.mimeType)));
    }

    await db.transaction(async (tx) => {
      const batch = async <T,>(rows: T[], insert: (part: T[]) => Promise<unknown>, size = 400) => {
        for (let i = 0; i < rows.length; i += size) await insert(rows.slice(i, i + size));
      };
      await tx.insert(schema.settings).values({ key: "schedule", value: DEFAULT_SCHEDULE });
      await tx.insert(schema.departments).values(data.departments);
      await tx.insert(schema.programmes).values(PROGRAMMES.map((p, sortOrder) => ({ ...p, id: stableId(`programme:${p.code}`), sortOrder })));
      await tx.insert(schema.users).values(
        data.users.map((user) => ({
          id: user.id,
          email: user.email,
          role: user.role,
          fullName: user.fullName,
          staffCode: user.staffCode,
          jobTitle: user.jobTitle,
          departmentId: user.department ? stableId(`department:${user.department}`) : null,
          passwordHash: hashes.get(user.staffCode) ?? hashes.get("OTHER-STAFF")!,
        }))
      );
      await tx.insert(schema.userProgrammes).values(data.users.flatMap((user) => user.programmeIds.map((programmeId) => ({ userId: user.id, programmeId }))));
      // A record is shown as saved at the end of the day it describes.
      await batch(
        data.logs.map((log) => ({ ...log, createdAt: new Date(`${log.workDate}T16:00:00Z`), updatedAt: new Date(`${log.workDate}T16:00:00Z`) })),
        (part) => tx.insert(schema.workLogs).values(part)
      );
      await batch(data.files, (part) =>
        tx.insert(schema.attachments).values(part.map(({ content, ...file }) => ({ ...file, sizeBytes: content.length })))
      );
      if (!hosted) await batch(data.files, (part) =>
        tx.insert(schema.attachmentContents).values(part.map((file) => ({ attachmentId: file.id, content: file.content })))
      );
    });

    const featured = FEATURED.map((code) => data.users.find((user) => user.staffCode === code)!);
    const sample = data.users.find((user) => user.role === "staff" && !FEATURED.includes(user.staffCode))!;
    writeFileSync(
      loginsFile,
      [
        "Demonstration sign-ins. Made-up accounts on this computer only. Do not share or commit this file.",
        "",
        ...featured.map((user) => `${user.staffCode}  ${user.email}  ${secret[user.staffCode]}`),
        "",
        "Every other staff and supervisor account uses the password below (an example address is shown).",
        `OTHER-STAFF  ${sample.email}  ${secret["OTHER-STAFF"]}`,
        "",
      ].join("\n"),
      { mode: 0o600 }
    );
    console.log(`Loaded ${data.users.length} people, ${data.logs.length} activities and ${data.files.length} documents.`);
    console.log(`Sign-ins are written to ${loginsFile}`);
  }
} finally {
  await client.end();
}
