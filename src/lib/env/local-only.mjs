/**
 * This demonstration uses a database on this computer and nothing else. Every connection,
 * from the app or a script, passes through here, so it can never reach a hosted database.
 */

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);
/** Query parameters that could send a connection somewhere other than the address shown. */
const REDIRECTING_PARAMS = ["host", "hostname", "port", "user", "username", "database", "db", "options"];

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
