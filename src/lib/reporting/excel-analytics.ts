/**
 * The analytics export. Text typed by people is stored as text cells, never as formulas, so a
 * description beginning "=" cannot run anything when the file is opened.
 */
import ExcelJS from "exceljs";
import { longDate } from "../dates.ts";
import { LOCATION_LABELS, STATUS_LABELS, type Activity } from "../work-log.ts";
import { organisationFigures, personFigures, programmeFigures } from "./analytics.ts";
import type { Scope } from "./scope.ts";

const asHours = (minutes: number) => Math.round((minutes / 60) * 100) / 100;

function table(book: ExcelJS.Workbook, name: string, columns: [string, number][], rows: (string | number | Date | null)[][]) {
  const sheet = book.addWorksheet(name, { views: [{ state: "frozen", ySplit: 1 }] });
  sheet.columns = columns.map(([header, width]) => ({ header, width }));
  sheet.getRow(1).font = { bold: true };
  sheet.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF0EFFB" } };
  for (const row of rows) sheet.addRow(row).alignment = { vertical: "top", wrapText: true };
  sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columns.length } };
  return sheet;
}

export function analyticsWorkbook(scope: Scope, records: Activity[], viewer: string): ExcelJS.Workbook {
  const { input, range, earlier } = scope;
  const book = new ExcelJS.Workbook();
  book.creator = "WorkTrack";
  const now = organisationFigures(input, range);
  const optional = (value: number | null, convert: (v: number) => number = (v) => v) => (value === null ? "N/A" : convert(value));
  const percentValue = (v: number) => Math.round(v * 1000) / 10;
  const name = (list: { id: string }[], id: string, pick: (item: never) => string) => {
    const found = list.find((item) => item.id === id);
    return found ? pick(found as never) : "All";
  };

  table(book, "Summary", [["Measure", 34], ["Value", 24], ["How it is worked out", 80]], [
    ["Period", `${range.from} to ${range.to}`, "Dates in Africa/Lagos."],
    ["Staff filter", name(scope.staff, scope.staffId, (p: { fullName: string }) => p.fullName), ""],
    ["Programme filter", name(scope.programmes, scope.programmeId, (p: { shortName: string }) => p.shortName), ""],
    ["Department filter", name(scope.departments, scope.departmentId, (d: { name: string }) => d.name), ""],
    ["Recorded hours", asHours(now.minutes), "Sum of activity durations."],
    ["Regular hours", optional(now.regular, asHours), "Per person per date: recorded time up to the standard day. N/A for one programme."],
    ["Overtime hours", optional(now.overtime, asHours), "Per person per date: recorded time above the standard day. Not a pay entitlement."],
    ["Overtime share (%)", optional(now.overtimeShare, percentValue), "Overtime divided by recorded hours."],
    ["Activities", now.activities, "Activity records, not unique tasks."],
    ["Completed / in progress / blocked", `${now.completed} / ${now.inProgress} / ${now.blocked}`, "Counts of activity records."],
    ["Staff with records", `${now.staffWithRecords} of ${now.staff}`, ""],
    ["Reporting coverage (%)", optional(now.dayCoverage, percentValue), "Reported scheduled staff-days divided by eligible scheduled staff-days, completed days only."],
    ["Missing daily reports", optional(now.missingReports), "Completed scheduled staff-days with no record. Not proof of absence."],
    ["Standard hours", optional(now.expected, asHours), "Monday to Thursday 8.5, Friday 6 (to be confirmed). Holidays and leave are not known."],
    ["Exported", `${longDate(scope.today)} by ${viewer}`, "Filters of status and words apply to the Records sheet only."],
  ]);

  table(book, "Programmes", [["Programme", 44], ["Hours", 10], ["Share (%)", 11], ["Earlier hours", 14], ["People", 9], ["Activities", 11], ["Completed", 11], ["In progress", 12], ["Blocked", 9]],
    programmeFigures(input, range, earlier).map((p) => [p.programme.name, asHours(p.minutes), p.share === null ? "N/A" : percentValue(p.share), asHours(p.minutesBefore), p.contributors, p.activities, p.completed, p.inProgress, p.blocked]));

  const timed = !input.programmeId;
  table(book, "Staff", [["Staff member", 26], ["Department", 28], ["Hours", 10], ["Regular", 10], ["Overtime", 10], ["Working days", 13], ["Days reported", 13], ["Missing", 9], ["Activities", 11], ["Blocked", 9], ["Programmes", 50]],
    personFigures(input, range).map((p) => [p.person.fullName, p.person.department, asHours(p.minutes), timed ? asHours(p.regular) : "N/A", timed ? asHours(p.overtime) : "N/A", p.scheduledDays, p.reportedScheduledDays, timed ? p.missingDates.length : "N/A", p.activities, p.blocked, p.programmes.join(", ")]));

  const people = new Map(scope.staff.map((p) => [p.id, p]));
  const sheet = table(book, "Records", [["Date", 12], ["Staff member", 24], ["Department", 24], ["Programme", 28], ["Activity", 32], ["Description", 60], ["Hours", 8], ["Status", 13], ["Location", 11], ["Outcome or next steps", 40], ["Blocker", 36]],
    records.map((r) => [new Date(`${r.workDate}T00:00:00Z`), people.get(r.userId)?.fullName ?? "", people.get(r.userId)?.department ?? "", r.programme, r.title, r.description, asHours(r.durationMinutes), STATUS_LABELS[r.status], r.location ? LOCATION_LABELS[r.location] : "", r.outcome, r.blocker]));
  sheet.getColumn(1).numFmt = "dd mmm yyyy";
  return book;
}
