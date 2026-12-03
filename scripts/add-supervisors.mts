/**
 * Adds the supervisor accounts in demo-data/supervisors.csv to a database that already holds
 * people, such as one loaded before supervisors existed. It only adds accounts that are missing:
 * nothing is changed or removed. Without --apply it reports what it would add.
 * Run the migrations first. Neon is reached only through scripts/neon.mjs.
 */
import { randomInt } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { hashPassword } from "../src/lib/auth/password.ts";
import * as schema from "../src/lib/db/schema.ts";
import { scriptDatabase } from "../src/lib/env/database.mjs";
import { readDemoData } from "./demo/data.ts";

const root = resolve(import.meta.dirname, "..");
const loginsFile = process.env.TACONNECT_LOGINS ?? join(root, "demo-logins.txt");
const apply = process.argv.includes("--apply");
const WORDS = ["amber", "baobab", "cedar", "delta", "ember", "falcon", "granite", "harbour", "indigo", "juniper", "kestrel", "lagoon", "meadow", "nectar", "orchid", "pepper", "quartz", "river", "savanna", "timber", "umber", "valley", "willow", "yarrow"];
const newPassword = () => `${WORDS[randomInt(WORDS.length)]}-${WORDS[randomInt(WORDS.length)]}-${randomInt(1000, 10000)}`;

const logins = existsSync(loginsFile) ? readFileSync(loginsFile, "utf8") : "";
const known = Object.fromEntries([...logins.matchAll(/^(\S+)\s+\S+@\S+\s+(\S+)\s*$/gm)].map((m) => [m[1], m[2]]));
if (!known["OTHER-STAFF"]) throw new Error(`${loginsFile} has no shared password to give the supervisors.`);

const supervisors = readDemoData(join(root, "demo-data")).users.filter((user) => user.role === "supervisor");
const { url, ssl } = scriptDatabase(process.env);
const client = postgres(url, { ssl, max: 1, onnotice: () => {} });
const db = drizzle(client, { schema });

try {
  const have = new Set((await db.select({ code: schema.users.staffCode }).from(schema.users)).map((row) => row.code));
  const missing = supervisors.filter((user) => !have.has(user.staffCode));
  console.log(`${supervisors.length} supervisors in the files, ${missing.length} not yet in the database.`);
  if (apply && missing.length) {
    // The featured supervisor gets a password of their own, kept in the same sign-ins file as the others.
    const featured = (known["TAC-S001"] ??= newPassword());
    const hashes = { featured: await hashPassword(featured), shared: await hashPassword(known["OTHER-STAFF"]) };
    const departments = new Map((await db.select().from(schema.departments)).map((d) => [d.name, d.id]));
    await db.transaction(async (tx) => {
      for (const user of missing) {
        const departmentId = departments.get(user.department!);
        if (!departmentId) throw new Error(`Unknown department ${user.department}`);
        await tx.insert(schema.users).values({
          id: user.id, email: user.email, role: "supervisor", fullName: user.fullName, staffCode: user.staffCode, jobTitle: user.jobTitle,
          departmentId, passwordHash: user.staffCode === "TAC-S001" ? hashes.featured : hashes.shared,
        });
      }
    });
    if (!/^TAC-S001\s/m.test(logins)) {
      const first = supervisors.find((user) => user.staffCode === "TAC-S001")!;
      const line = `TAC-S001  ${first.email}  ${featured}`;
      writeFileSync(loginsFile, /^TAC-E001.*$/m.test(logins) ? logins.replace(/^(TAC-E001.*)$/m, `$1\n${line}`) : `${logins.trimEnd()}\n${line}\n`, { mode: 0o600 });
    }
    console.log(`Added ${missing.length} supervisors. Sign-ins are in ${loginsFile}.`);
  }
  const [{ n }] = await client`select count(*)::int as n from users where role = 'supervisor'`;
  console.log(`Supervisors now in the database: ${n}. Other accounts changed: 0.`);
} finally {
  await client.end();
}
