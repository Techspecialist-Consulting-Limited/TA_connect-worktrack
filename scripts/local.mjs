// Runs the demonstration on this computer. It uses the installed PostgreSQL programs with
// its own data folder and port, so no other database on the computer is touched.
//
//   npm run setup        create the database, settings and demonstration records (safe to repeat)
//   npm run demo         build, then run the app as it will be presented
//   npm run dev          run the app for development
//   npm run stop         stop the database
//   npm run demo:reset -- --confirm    delete this demonstration database and load it again
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseEnv } from "node:util";
import postgres from "postgres";
import { requireLocalDatabase } from "../src/lib/env/local-only.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const HOME = process.env.TACONNECT_HOME || join(homedir(), "TAConnectDemo");
const DATA = join(HOME, "postgres");
const ENV_FILE = join(ROOT, ".env.local");
const DB_PORT = 54339;
const APP_PORT = 3200;
const USER = "taconnect";
const DATABASE = "taconnect_demo";

const fail = (message) => {
  console.error(message);
  process.exit(1);
};

function postgresBin() {
  const exe = process.platform === "win32" ? ".exe" : "";
  const found = [process.env.PG_BIN, "C:/Program Files/PostgreSQL/17/bin", "/usr/lib/postgresql/17/bin", "/opt/homebrew/opt/postgresql@17/bin"]
    .filter(Boolean)
    .find((folder) => existsSync(join(folder, `pg_ctl${exe}`)));
  if (!found) fail("PostgreSQL 17 was not found. Install it, or set PG_BIN to its bin folder.");
  return (name) => join(found, `${name}${exe}`);
}

const bin = postgresBin();

function settings() {
  if (!existsSync(ENV_FILE)) return null;
  const env = parseEnv(readFileSync(ENV_FILE, "utf8"));
  requireLocalDatabase(env.DATABASE_URL);
  return env;
}

const databaseRunning = () => spawnSync(bin("pg_ctl"), ["status", "-D", DATA], { stdio: "ignore" }).status === 0;

function startDatabase() {
  if (databaseRunning()) return false;
  // Output is ignored: the server would otherwise hold this process open.
  const result = spawnSync(bin("pg_ctl"), ["start", "-w", "-D", DATA, "-l", join(HOME, "postgres.log"), "-o", `-p ${DB_PORT} -c listen_addresses=127.0.0.1`], { stdio: "ignore" });
  if (result.status !== 0) fail(`The database did not start. See ${join(HOME, "postgres.log")}.`);
  return true;
}

function stopDatabase() {
  if (databaseRunning()) spawnSync(bin("pg_ctl"), ["stop", "-D", DATA, "-m", "fast", "-w"], { stdio: "ignore" });
}

function createCluster() {
  mkdirSync(HOME, { recursive: true });
  const password = randomBytes(24).toString("hex");
  const passwordFile = join(tmpdir(), `taconnect-${randomBytes(8).toString("hex")}`);
  writeFileSync(passwordFile, password, { mode: 0o600 });
  try {
    const result = spawnSync(bin("initdb"), ["-D", DATA, "-U", USER, `--pwfile=${passwordFile}`, "-A", "scram-sha-256", "-E", "UTF8", "--locale=C"], { encoding: "utf8" });
    if (result.status !== 0) fail(`Could not create the database folder:\n${result.stderr}`);
  } finally {
    rmSync(passwordFile, { force: true });
  }
  return password;
}

function writeSettings(password) {
  const lines = [
    "# Written by scripts/local.mjs for this computer only. Never commit this file.",
    `DATABASE_URL=postgresql://${USER}:${password}@127.0.0.1:${DB_PORT}/${DATABASE}`,
    `AUTH_SECRET=${randomBytes(32).toString("base64")}`,
    "AUTH_TRUST_HOST=true",
    "",
  ];
  writeFileSync(ENV_FILE, lines.join("\n"), { flag: "wx", mode: 0o600 });
}

async function onServer(env, statement) {
  const url = new URL(env.DATABASE_URL);
  url.pathname = "/postgres";
  const sql = postgres(url.href, { ssl: false, max: 1, onnotice: () => {} });
  try {
    return await statement(sql);
  } finally {
    await sql.end();
  }
}

const ensureDatabase = (env) =>
  onServer(env, async (sql) => {
    const [{ present }] = await sql`select exists (select 1 from pg_database where datname = ${DATABASE}) as present`;
    if (!present) await sql.unsafe(`create database ${DATABASE}`);
  });

function run(args, env) {
  const result = spawnSync(process.execPath, args, { cwd: ROOT, env: { ...process.env, ...env }, stdio: "inherit" });
  if (result.status !== 0) fail(`Stopped at: ${args.join(" ")}`);
}

async function load(env) {
  await ensureDatabase(env);
  run(["scripts/migrate.mjs"], env);
  run(["--import", "tsx", "scripts/seed.mts"], env);
}

/** One command string, because Windows needs a shell to find the local programs. */
const next = (args, options = {}) => spawn(`npx next ${args}`, { cwd: ROOT, stdio: "inherit", shell: true, ...options });

const ready = () => {
  const env = settings();
  if (!env || !existsSync(join(DATA, "PG_VERSION"))) fail("Run npm run setup first.");
  return env;
};

/** Whether something is already listening where the app would. */
const portTaken = (host) =>
  new Promise((done) => {
    const probe = createServer()
      .once("error", (error) => done(error.code === "EADDRINUSE"))
      .once("listening", () => probe.close(() => done(false)))
      .listen(APP_PORT, host);
  });

const command = process.argv[2];

if (command === "setup") {
  let env = settings();
  const exists = existsSync(join(DATA, "PG_VERSION"));
  if (exists && !env) fail(`A database exists in ${DATA} but .env.local is missing. Restore the file, or move that folder aside.`);
  if (!exists && env) fail(`.env.local exists but there is no database in ${DATA}. Move .env.local aside.`);
  if (!env) {
    writeSettings(createCluster());
    env = settings();
  }
  const started = startDatabase();
  try {
    await load(env);
  } finally {
    if (started) stopDatabase();
  }
  console.log("Setup complete. Start with: npm run demo");
} else if (command === "reset") {
  const env = ready();
  if (!process.argv.includes("--confirm")) fail("This deletes everything entered in the demonstration database. Run: npm run demo:reset -- --confirm");
  const started = startDatabase();
  try {
    await onServer(env, (sql) => sql.unsafe(`drop database if exists ${DATABASE} with (force)`));
    await load(env);
  } finally {
    if (started) stopDatabase();
  }
  console.log("The demonstration records were loaded again.");
} else if (command === "dev" || command === "demo") {
  ready();
  if ((await portTaken("127.0.0.1")) || (await portTaken("::1"))) {
    fail(`The app is already running at http://localhost:${APP_PORT}. Stop it first (Ctrl+C in its window).`);
  }
  // A database this run did not start belongs to something else and is left running.
  const started = startDatabase();
  if (command === "demo") {
    const built = spawnSync("npx next build", { cwd: ROOT, stdio: "inherit", shell: true });
    if (built.status !== 0) {
      if (started) stopDatabase();
      fail("The app did not build.");
    }
  }
  console.log(`The app opens at http://localhost:${APP_PORT}`);
  const app = next(`${command === "demo" ? "start" : "dev"} -H localhost -p ${APP_PORT}`);
  let closing = false;
  const close = (code) => {
    if (closing) return;
    closing = true;
    if (started) stopDatabase();
    process.exit(code);
  };
  app.on("exit", (code) => close(code ?? 0));
  for (const signal of ["SIGINT", "SIGTERM", "SIGBREAK"]) process.on(signal, () => close(0));
} else if (command === "stop") {
  stopDatabase();
  console.log("Database stopped.");
} else {
  fail("Usage: local.mjs <setup|dev|demo|stop|reset>");
}
