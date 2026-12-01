/** Minutes as decimal hours: 390 is "6.5", 555 is "9.25". */
export function hoursValue(minutes: number): string {
  return (Math.round((minutes / 60) * 100) / 100).toLocaleString("en-GB", { maximumFractionDigits: 2 });
}

export const hours = (minutes: number) => `${hoursValue(minutes)}h`;

export const percent = (part: number, whole: number, digits = 0): string => (whole > 0 ? `${((part / whole) * 100).toFixed(digits)}%` : "N/A");

export const plural = (count: number, one: string, many = `${one}s`) => `${count.toLocaleString("en-GB")} ${count === 1 ? one : many}`;

export function fileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

const shortFormat = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });
/** "Tue 1 Dec" */
export const shortDate = (key: string) => shortFormat.format(new Date(`${key}T00:00:00Z`)).replace(",", "");

const dayMonthFormat = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" });
export const mediumDate = (key: string) => dayMonthFormat.format(new Date(`${key}T00:00:00Z`));

const monthFormat = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", month: "long", year: "numeric" });
/** "November 2026" from "2026-11" */
export const monthName = (month: string) => monthFormat.format(new Date(`${month}-01T00:00:00Z`));
