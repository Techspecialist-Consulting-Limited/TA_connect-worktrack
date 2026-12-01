/**
 * Which databases the app may use: PostgreSQL on this computer, or Neon over an encrypted
 * connection. Anything else is refused, so the app cannot be pointed at another system's
 * database by mistake. Scripts that create or delete databases accept this computer only.
 */
import { isLocalDatabase, REDIRECTING_PARAMS } from "./local-only.mjs";

const ENCRYPTED = ["require", "verify-ca", "verify-full"];

/**
 * @param {string | undefined} value
 * @returns {"local" | "neon" | null}
 */
export function databaseTarget(value) {
  if (isLocalDatabase(value)) return "local";
  let url;
  try {
    url = new URL(String(value ?? "").trim());
  } catch {
    return null;
  }
  const neon =
    /^postgres(ql)?:$/.test(url.protocol) &&
    url.hostname.toLowerCase().endsWith(".neon.tech") &&
    ENCRYPTED.includes(url.searchParams.get("sslmode") ?? "") &&
    !REDIRECTING_PARAMS.some((name) => url.searchParams.has(name));
  return neon ? "neon" : null;
}

/**
 * Connection settings for the app's driver (node-postgres). A Neon connection always checks the
 * server's certificate.
 *
 * @param {string | undefined} value
 */
export function connectionSettings(value) {
  const target = databaseTarget(value);
  // The message never repeats the address, which holds a password.
  if (!value || !target) throw new Error("DATABASE_URL must point at a database on this computer or at Neon over an encrypted connection.");
  if (target === "local") return { connectionString: value, ssl: false };
  const url = new URL(value);
  url.searchParams.delete("sslmode");
  url.searchParams.delete("channel_binding");
  return { connectionString: url.href, ssl: { rejectUnauthorized: true }, enableChannelBinding: true };
}

/**
 * The connection a setup script uses. Neon is reached only when asked for by name
 * (TACONNECT_TARGET=neon, set by scripts/neon.mjs), and over the direct address, as Neon
 * advises for schema changes.
 *
 * @param {Record<string, string | undefined>} env
 * @returns {{ url: string, ssl: false | "verify-full" }}
 */
export function scriptDatabase(env) {
  const wanted = env.TACONNECT_TARGET === "neon" ? "neon" : "local";
  const url = wanted === "neon" ? env.DATABASE_URL_UNPOOLED : env.DATABASE_URL;
  if (!url || databaseTarget(url) !== wanted) {
    throw new Error(wanted === "neon" ? "DATABASE_URL_UNPOOLED must be a Neon address with an encrypted connection." : "DATABASE_URL must point at a PostgreSQL database on this computer.");
  }
  return { url, ssl: wanted === "neon" ? "verify-full" : false };
}
