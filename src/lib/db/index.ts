import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { connectionSettings } from "../env/database.mjs";
import * as schema from "./schema";

function connect() {
  // Neon's pooled address (DATABASE_URL) when hosted; the local server on a laptop. The wait
  // allows for a Neon compute that is waking up.
  const pool = new Pool({ ...connectionSettings(process.env.DATABASE_URL), max: 8, connectionTimeoutMillis: 15_000 });
  // An idle connection closed by the server must not stop the application.
  pool.on("error", (error) => console.error("[database]", error.message));
  // Lets Vercel close idle connections before a function is suspended.
  if (process.env.VERCEL) attachDatabasePool(pool);
  return drizzle(pool, { schema });
}

type Db = ReturnType<typeof connect>;

// Kept across reloads in development, so edits do not open ever more connections.
const store = globalThis as typeof globalThis & { worktrackDb?: Db };

function instance(): Db {
  return (store.worktrackDb ??= connect());
}

// Connected on first use, so building the app needs no database.
export const db = new Proxy({} as Db, {
  get(_target, property) {
    const value = Reflect.get(instance(), property);
    return typeof value === "function" ? value.bind(instance()) : value;
  },
});

export { schema };
