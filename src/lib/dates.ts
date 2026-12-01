/**
 * Calendar dates are plain "YYYY-MM-DD" strings in Africa/Lagos. Arithmetic is done in UTC
 * on those strings, so a computer's own timezone never moves a record to another day.
 */
export const TIME_ZONE = "Africa/Lagos";

const dateParts = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });

export function lagosToday(now: Date = new Date()): string {
  return dateParts.format(now);
}

export function lagosHour(now: Date = new Date()): number {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, hour: "2-digit", hourCycle: "h23" }).format(now));
}

const asUtc = (key: string) => new Date(`${key}T00:00:00Z`);

export function isDateKey(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(asUtc(value).getTime()) && asUtc(value).toISOString().startsWith(value);
}

export function addDays(key: string, days: number): string {
  const date = asUtc(key);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** 0 is Sunday. */
export function weekdayOf(key: string): number {
  return asUtc(key).getUTCDay();
}

export function longDate(key: string): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(asUtc(key));
}

export function greeting(hour: number): string {
  if (hour < 12) return "Good morning";
  return hour < 17 ? "Good afternoon" : "Good evening";
}
