/** Slows password guessing: after several failures an email address must wait. */
const LIMIT = 6;
const WINDOW_MS = 5 * 60 * 1000;
const failures = new Map<string, { count: number; since: number }>();

export function isThrottled(key: string, now = Date.now()): boolean {
  const record = failures.get(key);
  if (!record) return false;
  if (now - record.since >= WINDOW_MS) {
    failures.delete(key);
    return false;
  }
  return record.count >= LIMIT;
}

export function recordFailure(key: string, now = Date.now()): void {
  const record = failures.get(key);
  if (!record || now - record.since >= WINDOW_MS) failures.set(key, { count: 1, since: now });
  else record.count += 1;
  // A made-up address must not fill the memory.
  if (failures.size > 5000) failures.delete(failures.keys().next().value!);
}

export const clearFailures = (key: string) => void failures.delete(key);
