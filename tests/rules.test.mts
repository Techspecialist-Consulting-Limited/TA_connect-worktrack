import assert from "node:assert/strict";
import { test } from "node:test";
import { contentMatches, fileProblem, MAX_FILE_BYTES } from "../src/lib/attachments.ts";
import { hashPassword, verifyPassword } from "../src/lib/auth/password.ts";
import { clearFailures, isThrottled, recordFailure } from "../src/lib/auth/throttle.ts";
import { connectionSettings, databaseTarget, scriptDatabase } from "../src/lib/env/database.mjs";
import { isLocalDatabase, requireLocalDatabase } from "../src/lib/env/local-only.mjs";
import { validateWorkLog, type WorkLogInput } from "../src/lib/work-log.ts";

const input: WorkLogInput = {
  workDate: "2026-12-01", programmeId: "p", title: "Review", description: "Reviewed the plan.", durationMinutes: 90,
  status: "completed", location: "", outcome: "", blocker: "", attachmentIds: [],
};
const errors = (changes: Partial<WorkLogInput>) => Object.keys(validateWorkLog({ ...input, ...changes }, "2026-12-01", 5));

test("a complete record is accepted, to the minute", () => {
  assert.deepEqual(errors({}), []);
  assert.deepEqual(errors({ durationMinutes: 1 }), []);
});

test("future dates, impossible durations and missing fields are refused", () => {
  assert.deepEqual(errors({ workDate: "2026-12-02" }), ["workDate"]);
  assert.deepEqual(errors({ workDate: "2026-02-30" }), ["workDate"]);
  for (const durationMinutes of [0, -30, 1441, 1.5, Number.NaN]) assert.deepEqual(errors({ durationMinutes }), ["durationMinutes"]);
  assert.deepEqual(errors({ title: "  ", description: "", programmeId: "", status: "" }), ["programmeId", "title", "description", "status"]);
});

test("a blocked activity needs a short account of the blocker", () => {
  assert.deepEqual(errors({ status: "blocked" }), ["blocker"]);
  assert.deepEqual(errors({ status: "blocked", blocker: "Waiting for data." }), []);
});

test("no more than five files", () => {
  assert.deepEqual(errors({ attachmentIds: ["1", "2", "3", "4", "5", "6"] }), ["attachmentIds"]);
});

test("files are limited by type, size and contents", () => {
  assert.equal(fileProblem("notes.pdf", 1000), null);
  assert.match(fileProblem("run.exe", 10)!, /use a PDF/);
  assert.match(fileProblem("big.pdf", MAX_FILE_BYTES + 1)!, /larger than 10 MB/);
  assert.equal(contentMatches("pdf", Buffer.from("%PDF-1.4 text")), true);
  assert.equal(contentMatches("pdf", Buffer.from("MZ program")), false);
  assert.equal(contentMatches("csv", Buffer.from("a,b\n1,2\n")), true);
  assert.equal(contentMatches("txt", Buffer.from("MZ program")), false);
  assert.equal(contentMatches("png", Buffer.from("not a picture")), false);
});

test("passwords are stored as salted hashes", async () => {
  const [first, second] = await Promise.all([hashPassword("a-long-password"), hashPassword("a-long-password")]);
  assert.notEqual(first, second);
  assert.equal(first.includes("a-long-password"), false);
  assert.equal(await verifyPassword("a-long-password", first), true);
  assert.equal(await verifyPassword("another-password", first), false);
  assert.equal(await verifyPassword("a-long-password", "not a hash"), false);
});

test("repeated wrong passwords must wait", () => {
  for (let i = 0; i < 6; i += 1) recordFailure("x@y", 1000);
  assert.equal(isThrottled("x@y", 2000), true);
  assert.equal(isThrottled("x@y", 1000 + 5 * 60 * 1000), false);
  recordFailure("z@y");
  clearFailures("z@y");
  assert.equal(isThrottled("z@y"), false);
});

test("only a database on this computer is accepted", () => {
  assert.equal(isLocalDatabase("postgresql://u:p@127.0.0.1:54339/db"), true);
  assert.equal(isLocalDatabase("postgres://u:p@localhost/db"), true);
  for (const address of ["postgresql://u:p@db.example.supabase.co:5432/postgres", "postgresql://u:p@127.0.0.1/db?host=remote.example", "https://localhost", "", undefined]) {
    assert.equal(isLocalDatabase(address), false);
    assert.throws(() => requireLocalDatabase(address));
  }
});

test("the app accepts this computer or Neon over an encrypted connection, and nothing else", () => {
  const neon = "postgresql://u:p@ep-x-pooler.c-2.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require";
  assert.equal(databaseTarget(neon), "neon");
  assert.equal(databaseTarget("postgres://u:p@127.0.0.1:54339/db"), "local");
  for (const address of [
    "postgresql://u:p@ep-x.us-east-2.aws.neon.tech/neondb",
    "postgresql://u:p@ep-x.us-east-2.aws.neon.tech/neondb?sslmode=disable",
    "postgresql://u:p@neon.tech.example.com/neondb?sslmode=require",
    "postgresql://u:p@db.abc.supabase.co:5432/postgres?sslmode=require",
    "postgresql://u:p@ep-x.aws.neon.tech/neondb?sslmode=require&host=elsewhere.example.com",
    undefined,
  ]) {
    assert.equal(databaseTarget(address), null);
    assert.throws(() => connectionSettings(address));
  }
  assert.deepEqual(connectionSettings(neon).ssl, { rejectUnauthorized: true });
});

test("setup scripts reach Neon only when asked, and over the direct address", () => {
  const env = { DATABASE_URL: "postgres://u:p@127.0.0.1:54339/db", DATABASE_URL_UNPOOLED: "postgresql://u:p@ep-x.aws.neon.tech/neondb?sslmode=require" };
  assert.equal(scriptDatabase(env).url, env.DATABASE_URL);
  assert.equal(scriptDatabase({ ...env, TACONNECT_TARGET: "neon" }).url, env.DATABASE_URL_UNPOOLED);
  assert.throws(() => scriptDatabase({ DATABASE_URL: env.DATABASE_URL_UNPOOLED }));
});
