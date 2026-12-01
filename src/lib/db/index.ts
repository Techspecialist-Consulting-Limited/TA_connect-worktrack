import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { requireLocalDatabase } from "../env/local-only.mjs";
import * as schema from "./schema";

function connect() {
  const client = postgres(requireLocalDatabase(process.env.DATABASE_URL), { ssl: false, max: 8, onnotice: () => {} });
  return drizzle(client, { schema });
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
