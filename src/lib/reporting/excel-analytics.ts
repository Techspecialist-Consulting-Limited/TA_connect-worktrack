/**
 * The Excel report: one sheet for each section chosen, from the same figures as the screen and
 * the PDF. Text typed by people is stored as text cells, never as formulas, so a description
 * beginning "=" cannot run anything when the file is opened.
 */
import ExcelJS from "exceljs";
import { longDate } from "../dates.ts";
import { LOCATION_LABELS, STATUS_LABELS, type Activity } from "../work-log.ts";
import { trend } from "./analytics.ts";
import { datesIn } from "./period.ts";
import { reportFigures, SECTIONS, summaryLines, type ReportScope, type Section } from "./report.ts";

const asHours = (minutes: number | null) => (minutes === null ? "N/A" : Math.round((minutes / 60) * 100) / 100);
const percentValue = (v: number | null) => (v === null ? "N/A" : Math.round(v * 1000) / 10);

function table(book: ExcelJS.Workbook, name: string, columns: [string, number][], rows: (string | number | Date | null)[][]) {
  const sheet = book.addWorksheet(name, { views: [{ state: "frozen", ySplit: 1 }] });
  sheet.columns = columns.map(([header, width]) => ({ header, width }));
  sheet.getRow(1).font = { bold: true };
  sheet.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF0EFFB" } };
  for (const row of rows) sheet.addRow(row).alignment = { vertical: "top", wrapText: true };
  sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columns.length } };
  return sheet;
}

export interface ExportContext {
  scope: ReportScope & { label: string; programmes: { id: string; name: string }[]; programmeId: string; staff: { id: string; fullName: string; department: string | null }[]; team?: { name: string } };
  records: Activity[];
  sections: Section[];
  viewer: string;
  /** "Whole Organisation" or the team's name. */
  scopeName: string;
}

export function analyticsWorkbook({ scope, records, sections, viewer, scopeName }: ExportContext): ExcelJS.Workbook {
  const { input, range, earlier } = scope;
  const figures = reportFigures(scope);
  const { now, before } = figures;
  const book = new ExcelJS.Workbook();
  book.creator = "WorkTrack";
  const has = (key: Section) => sections.includes(key);
  const staffName = scope.staff.find((p) => p.id === scope.staffId)?.fullName;
  const programmeName = scope.programmes.find((p) => p.id === scope.programmeId)?.name;

  const cover = table(book, "Report", [["Item", 32], ["Value", 90]], [
    ["Report", "Work Report"],
    ["Reporting Period", `${scope.label} (${range.from} to ${range.to})`],
    ["Scope", scopeName],
    ["Staff Member", staffName ?? "All Staff"],
    ["Programme", programmeName ?? "All Programmes"],
    ["Compared With", `${earlier.from} to ${earlier.to}`],
    ["Generated", `${longDate(scope.today)} by ${viewer}`],
    ["Sections", sections.map((s) => SECTIONS[s]).join(", ")],
    ...(has("summary") ? [["", ""], ["Executive Summary", ""], ...summaryLines(figures).map((l) => [l.label, l.value])] : []),
  ] as (string | number)[][]);
  cover.autoFilter = undefined as never;

  if (has("metrics")) {
    table(book, "Key Metrics", [["Metric", 30], ["This Period", 14], ["Previous Period", 16], ["Definition", 90]], [
      ["Reporting Coverage (%)", percentValue(now.dayCoverage), percentValue(before.dayCoverage), "Working days with a work report as a share of scheduled working days, leave excluded. Completed days only, over all person-days together."],
      ["Total Hours Worked", asHours(now.minutes), asHours(before.minutes), "All hours in work reports."],
      ["Regular Hours", asHours(now.regular), asHours(before.regular), "Hours worked up to each person’s scheduled day."],
      ["Overtime Hours", asHours(now.overtime), asHours(before.overtime), "Hours beyond each person’s scheduled day, day by day. Not a pay entitlement."],
      ["Expected Reporting Hours", asHours(now.expected), asHours(before.expected), "Scheduled hours less leave hours, completed days only."],
      ["Outstanding Hours", asHours(now.unreported), asHours(before.unreported), "MAX(0, expected minus worked), per person per completed working day, then added up."],
      ["Leave Hours", asHours(now.leave), asHours(before.leave), "Scheduled hours covered by recorded leave, completed days only."],
      ["Leave Days", now.leaveDays ?? "N/A", before.leaveDays ?? "N/A", ""],
      ["Work Entries", now.activities, before.activities, ""],
      ["Completed Work Entries", now.completed, before.completed, "A status describes one work entry, not a programme."],
      ["Ongoing Work Entries", now.inProgress, before.inProgress, ""],
      ["Blocked Work Entries", now.blocked, before.blocked, ""],
      ["Staff Reporting", now.staffWithRecords, before.staffWithRecords, `Of ${now.staff} staff in scope.`],
    ]);
  }

  if (has("coverage")) {
    table(book, "Reporting Coverage", [["Staff Member", 26], ["Team", 26], ["Expected Days", 14], ["Days Reported", 14], ["No Work Report", 15], ["Outstanding Hours", 17], ["Leave Days", 11], ["Coverage (%)", 13], ["Dates With No Work Report", 60]],
      figures.people.map((p) => [p.person.fullName, p.person.department, p.scheduledDays, p.reportedScheduledDays, p.missingDates.length, asHours(p.unreported), p.leaveDays, percentValue(p.scheduledDays ? p.reportedScheduledDays / p.scheduledDays : null), p.missingDates.join(", ")]));
  }

  if (has("hours")) {
    const days = datesIn(figures.trendRange).length;
    table(book, "Work Hours", [[days <= 62 ? "Date" : "Week Starting", 16], ["Hours Worked", 14], ["Regular Hours", 14], ["Overtime Hours", 15], ["Scheduled Hours", 16], ["Work Entries", 11]],
      trend(input, figures.trendRange, days <= 62 ? "day" : "week").map((b) => [b.from, asHours(b.minutes), asHours(b.regular), asHours(b.overtime), asHours(b.expected), b.activities]));
  }

  if (has("teams") && figures.teams.length) {
    table(book, "Team Comparison", [["Team", 28], ["Supervisor", 24], ["Team Members", 14], ["Hours Worked", 14], ["Average Hours per Member", 22], ["Reporting Coverage (%)", 20], ["Outstanding Hours", 17], ["Overtime Hours", 15], ["Leave Hours", 12], ["Work Entries", 11], ["Completed", 11], ["Blocked", 9]],
      figures.teams.map((t) => [t.team.name, t.team.supervisor?.fullName ?? "", t.members, asHours(t.figures.minutes), asHours(t.averageMinutes), percentValue(t.figures.dayCoverage), asHours(t.figures.unreported), asHours(t.figures.overtime), asHours(t.figures.leave), t.figures.activities, t.figures.completed, t.figures.blocked]));
  }

  if (has("staff")) {
    table(book, "Staff Contributions", [["Staff Member", 26], ["Team", 26], ["Hours Worked", 13], ["Regular Hours", 14], ["Overtime Hours", 15], ["Work Entries", 11], ["Completed", 11], ["Ongoing", 10], ["Blocked", 9], ["Reporting Coverage (%)", 20], ["Programmes Supported", 50]],
      figures.people.map((p) => [p.person.fullName, p.person.department, asHours(p.minutes), input.programmeId ? "N/A" : asHours(p.regular), input.programmeId ? "N/A" : asHours(p.overtime), p.activities, p.completed, p.inProgress, p.blocked, percentValue(p.scheduledDays ? p.reportedScheduledDays / p.scheduledDays : null), p.programmes.join(", ")]));
  }

  if (has("programmes")) {
    table(book, "Programme Allocation", [["Programme", 44], ["Hours Worked", 13], ["Share (%)", 11], ["Previous Period Hours", 20], ["Contributors", 13], ["Work Entries", 11], ["Completed", 11], ["Ongoing", 10], ["Blocked", 9]],
      figures.programmes.map((p) => [p.programme.name, asHours(p.minutes), percentValue(p.share), asHours(p.minutesBefore), p.contributors, p.activities, p.completed, p.inProgress, p.blocked]));
  }

  if (has("status")) {
    const total = now.completed + now.inProgress + now.blocked;
    table(book, "Work Entry Status", [["Status", 16], ["Work Entries", 12], ["Share (%)", 11]],
      [["Completed", now.completed], ["Ongoing", now.inProgress], ["Blocked", now.blocked]].map(([label, n]) => [label, n, percentValue(total ? Number(n) / total : null)]));
  }

  if (has("leave")) {
    table(book, "Leave Summary", [["Staff Member", 26], ["Team", 26], ["Leave Days Taken", 16], ["Leave Hours", 12], ["Scheduled Leave Days", 20]],
      figures.leave.map((l) => [l.person.fullName, l.person.department, l.days, asHours(l.minutes), l.upcomingDays]));
  }

  if (has("challenges")) {
    const names = new Map(scope.staff.map((p) => [p.id, p.fullName]));
    table(book, "Work Challenges", [["Blocker", 60], ["Work Entries", 11], ["Staff Affected", 14], ["First Reported", 15], ["Last Reported", 15], ["Staff", 50]],
      figures.blockers.map((g) => [g.text, g.count, g.people, g.from, g.to, [...new Set(g.records.map((r) => names.get(r.userId) ?? ""))].join(", ")]));
  }

  if (has("insights")) {
    table(book, "Management Insights", [["Insight", 40], ["Period", 30], ["Evidence", 80], ["Suggested Action", 60]],
      figures.insights.map((i) => [i.title, i.period, i.evidence, i.followUp]));
  }

  if (has("records")) {
    const people = new Map(scope.staff.map((p) => [p.id, p]));
    const sheet = table(book, "Work Records", [["Date", 12], ["Staff Member", 24], ["Team", 24], ["Programme", 28], ["Title", 32], ["Work Description", 60], ["Hours", 8], ["Status", 13], ["Work Location", 14], ["Outcome or Next Steps", 40], ["Blocker Details", 36]],
      records.map((r) => [new Date(`${r.workDate}T00:00:00Z`), people.get(r.userId)?.fullName ?? "", people.get(r.userId)?.department ?? "", r.programme, r.title, r.description, asHours(r.durationMinutes), STATUS_LABELS[r.status], r.location ? LOCATION_LABELS[r.location] : "", r.outcome, r.blocker]));
    sheet.getColumn(1).numFmt = "dd mmm yyyy";
  }
  return book;
}
