/**
 * Whether an address is a database on this computer. The laptop demonstration and every script
 * that creates or deletes a database rely on this; see database.mjs for what the app accepts.
 */

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);
/** Query parameters that could send a connection somewhere other than the address shown. */
export const REDIRECTING_PARAMS = ["host", "hostname", "port", "user", "username", "database", "db", "options"];

/** @param {string | undefined} value */
export function isLocalDatabase(value) {
  let url;
  try {
    url = new URL(String(value ?? "").trim());
  } catch {
    return false;
  }
  if (!/^postgres(ql)?:$/.test(url.protocol)) return false;
  if (REDIRECTING_PARAMS.some((name) => url.searchParams.has(name))) return false;
  return LOCAL_HOSTS.has(url.hostname.toLowerCase());
}

/**
 * @param {string | undefined} value
 * @returns {string}
 */
export function requireLocalDatabase(value) {
  // The message never repeats the address, which holds a password.
  if (!value || !isLocalDatabase(value)) throw new Error("DATABASE_URL must point at a PostgreSQL database on this computer.");
  return value;
}
