// Applies pending migrations to the local database, or to Neon when run by scripts/neon.mjs.
// Safe to run again.
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { scriptDatabase } from "../src/lib/env/database.mjs";

const { url, ssl } = scriptDatabase(process.env);
const client = postgres(url, { ssl, max: 1, onnotice: () => {} });
await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
await client.end();
console.log("Database is up to date.");
