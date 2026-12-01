/**
 * Standard working minutes by weekday, Sunday first. An assumption taken from the supplied
 * timesheet workbook (Monday to Thursday 8.5 hours, Friday 6 hours: 40 a week), still to be
 * confirmed by the client. The database setting "schedule" holds the value in use.
 */
export type Schedule = readonly [number, number, number, number, number, number, number];

export const DEFAULT_SCHEDULE: Schedule = [0, 510, 510, 510, 510, 360, 0];
