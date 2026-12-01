// Applies pending migrations to the local database. Safe to run again.
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { requireLocalDatabase } from "../src/lib/env/local-only.mjs";

const client = postgres(requireLocalDatabase(process.env.DATABASE_URL), { ssl: false, max: 1, onnotice: () => {} });
await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
await client.end();
console.log("Database is up to date.");
