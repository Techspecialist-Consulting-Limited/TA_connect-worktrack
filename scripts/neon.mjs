// Works with the Neon database and object storage named in .env (written by the Neon CLI). The
// laptop demonstration is separate and keeps using .env.local.
//
//   npm run neon:setup   create the tables and, only in an empty database, load demo-data/
//   node scripts/neon.mjs supervisors [.env] [--apply]   add missing supervisor accounts
//   npm run neon:start   build and run the app here against Neon, at http://localhost:3300
//
// Another settings file, such as one pulled for a Neon branch, can be named after the command.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseEnv } from "node:util";
import { databaseTarget } from "../src/lib/env/database.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const [command, ...rest] = process.argv.slice(2);
// The settings file, if one is named, comes before any --flags.
const file = rest[0] && !rest[0].startsWith("--") ? rest[0] : ".env";
const flags = rest.filter((word) => word.startsWith("--"));
const PORT = process.env.PORT || "3300";

const fail = (message) => {
  console.error(message);
  process.exit(1);
};
const read = (name) => (existsSync(join(ROOT, name)) ? parseEnv(readFileSync(join(ROOT, name), "utf8")) : {});

const settings = read(file);
if (databaseTarget(settings.DATABASE_URL) !== "neon") fail(`${file} does not hold a Neon DATABASE_URL. Run: neon env pull`);
// These take the place of anything in .env.local for the programs started below.
const env = { ...process.env, ...settings, AUTH_SECRET: settings.AUTH_SECRET || read(".env.local").AUTH_SECRET, AUTH_TRUST_HOST: "true" };
if (!env.AUTH_SECRET) fail("AUTH_SECRET is missing. Add it to the settings file.");

if (command === "setup") {
  for (const args of [["scripts/migrate.mjs"], ["--import", "tsx", "scripts/seed.mts"]]) {
    const result = spawnSync(process.execPath, args, { cwd: ROOT, env: { ...env, TACONNECT_TARGET: "neon" }, stdio: "inherit" });
    if (result.status !== 0) fail(`Stopped at: ${args.join(" ")}`);
  }
} else if (command === "supervisors") {
  // Adds any missing supervisor accounts to the Neon database; add --apply to do it.
  const result = spawnSync(process.execPath, ["--import", "tsx", "scripts/add-supervisors.mts", ...flags], { cwd: ROOT, env: { ...env, TACONNECT_TARGET: "neon" }, stdio: "inherit" });
  process.exit(result.status ?? 1);
} else if (command === "start") {
  if (!flags.includes("--no-build") && spawnSync("npx next build", { cwd: ROOT, env, stdio: "inherit", shell: true }).status !== 0) fail("The app did not build.");
  console.log(`The app, using Neon, opens at http://localhost:${PORT}`);
  const app = spawn(process.execPath, [join(ROOT, "node_modules/next/dist/bin/next"), "start", "-H", "localhost", "-p", PORT], { cwd: ROOT, env: { ...env, NODE_ENV: "production" }, stdio: "inherit" });
  app.on("exit", (code) => process.exit(code ?? 0));
} else {
  fail("Usage: neon.mjs <setup|start> [settings file]");
}
