/**
 * The Excel report: one sheet for each section chosen, from the same figures as the screen and
 * the PDF. Text typed by people is stored as text cells, never as formulas, so a description
 * beginning "=" cannot run anything when the file is opened.
 */
import { ORGANISATION } from "../organisation.ts";
import ExcelJS from "exceljs";
import { longDate } from "../dates.ts";
import { LOCATION_LABELS, STATUS_LABELS, type Activity } from "../work-log.ts";
import { trend } from "./analytics.ts";
import { datesIn } from "./period.ts";
import { limitations, reportFigures, SECTIONS, writtenSections, type ReportScope, type Section } from "./report.ts";
import { reportingRate } from "./teams.ts";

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

export function analyticsWorkbook({ scope, records, sections: asked, viewer, scopeName }: ExportContext): ExcelJS.Workbook {
  const { input, range, earlier } = scope;
  const figures = reportFigures(scope);
  const { now, before } = figures;
  const sections = writtenSections(asked, figures);
  // The earlier period is set beside this one only when the two can fairly be compared.
  const was = <T,>(value: T) => (figures.comparable ? value : "Not comparable");
  const book = new ExcelJS.Workbook();
  book.creator = "WorkTrack";
  const has = (key: Section) => sections.includes(key);
  const staffName = scope.staff.find((p) => p.id === scope.staffId)?.fullName;
  const programmeName = scope.programmes.find((p) => p.id === scope.programmeId)?.name;

  const cover = table(book, "Report", [["Item", 32], ["Value", 90]], [
    ["Report", "Work Report"],
    ["Organisation", ORGANISATION.name],
    ["Reporting Period", `${scope.label} (${range.from} to ${range.to})`],
    ["Scope", scopeName],
    ["Staff Member", staffName ?? "All Staff"],
    ["Programme", programmeName ?? "All Programmes"],
    ["Records Up To", range.to < scope.today ? range.to : scope.today],
    ["Compared With", figures.comparable ? `${earlier.from} to ${earlier.to}` : "No like-for-like earlier period"],
    ["Generated", `${longDate(scope.today)} by ${viewer}`],
    ["Sections", sections.map((s) => SECTIONS[s]).join(", ")],
    ...limitations(figures, range, scope.today).map((line) => ["Note", line]),
  ] as (string | number)[][]);
  cover.autoFilter = undefined as never;

  if (has("metrics")) {
    const reporting = figures.reporting;
    table(book, "Key Metrics", [["Metric", 30], ["This Period", 14], ["Previous Period", 16], ["Definition", 90]], [
      ["Expected Reports", reporting?.expected ?? "N/A", was(before.scheduledDays ?? "N/A"), "Staff reporting days due. Leave and non-working days are excluded; a longer period counts completed days only."],
      ["Reports Received", reporting?.received ?? "N/A", was((before.scheduledDays ?? 0) - (before.missingReports ?? 0)), "Distinct staff reporting days with at least one activity."],
      ["Hours Worked", asHours(now.minutes), was(asHours(before.minutes)), "All hours in work reports."],
      ["Regular Hours", asHours(now.regular), was(asHours(before.regular)), "Hours worked up to each person’s scheduled day."],
      ["Overtime", asHours(now.overtime), was(asHours(before.overtime)), "Hours beyond each person’s scheduled day, day by day. Not a pay entitlement."],
      ["Expected Reporting Hours", asHours(now.expected), was(asHours(before.expected)), "Scheduled hours less leave hours, completed days only."],
      ["Outstanding Hours", asHours(now.unreported), was(asHours(before.unreported)), "MAX(0, expected minus worked), per person per completed working day, then added up."],
      ["Leave", asHours(now.leave), was(asHours(before.leave)), "Scheduled hours covered by recorded leave, completed days only."],
      ["Leave Days", now.leaveDays ?? "N/A", was(before.leaveDays ?? "N/A"), ""],
      ["Activities", now.activities, was(before.activities), ""],
      ["Completed Work", now.completed, was(before.completed), "A status describes one activity, not a programme."],
      ["Ongoing Work", now.inProgress, was(before.inProgress), ""],
      ["Blocked Work", now.blocked, was(before.blocked), ""],
      ["Staff Reporting", now.staffWithRecords, was(before.staffWithRecords), `Of ${now.staff} staff in scope.`],
    ]);
  }

  if (has("attention")) {
    table(book, "Requires Attention", [["Issue", 40], ["Detail", 90]], figures.attention.map((a) => [a.title, a.text]));
  }

  if (has("coverage")) {
    table(book, "Reporting Details", [["Staff Member", 26], ["Team", 26], ["Expected Reports", 17], ["Reports Received", 17], ["Missing Reports", 16], ["Leave Days", 11], ["Missing Dates", 60]],
      figures.people.map((p) => [p.person.fullName, p.person.department, p.scheduledDays, p.reportedScheduledDays, p.missingDates.length, p.leaveDays, p.missingDates.join(", ")]));
  }

  if (has("outstanding")) {
    table(book, "Outstanding Hours", [["Staff Member", 26], ["Team", 26], ["Date", 14], ["Outstanding Hours", 18]],
      figures.people.flatMap((p) => p.shortDays.map((d) => [p.person.fullName, p.person.department, d.date, asHours(d.minutes)])));
  }

  if (has("overtime")) {
    table(book, "Overtime Analysis", [["Staff Member", 26], ["Team", 26], ["Date", 14], ["Overtime", 12]],
      figures.people.flatMap((p) => p.overtimeDays.map((d) => [p.person.fullName, p.person.department, d.date, asHours(d.minutes)])));
  }

  if (has("hours")) {
    const days = datesIn(scope.shown).length;
    table(book, "Hours Over Time", [[days <= 62 ? "Date" : "Week Starting", 16], ["Hours Worked", 14], ["Regular Hours", 14], ["Overtime", 15], ["Expected Hours", 16], ["Activities", 11]],
      trend(input, scope.shown, days <= 62 ? "day" : "week").map((b) => [b.from, asHours(b.minutes), asHours(b.regular), asHours(b.overtime), asHours(b.expected), b.activities]));
  }

  if (has("teams") && figures.teams.length) {
    table(book, "Team Comparison", [["Team", 28], ["Supervisor", 24], ["Staff", 8], ["Reports Received", 17], ["Expected Reports", 17], ["Reporting Rate (%)", 18], ["Hours Worked", 14], ["Average Hours per Staff Member", 28], ["Outstanding Hours", 17], ["Overtime", 12], ["Leave", 12], ["Ongoing Work", 13], ["Blocked Work", 13]],
      figures.teams.map((t) => [t.team.name, t.team.supervisor?.fullName ?? "", t.members, t.reporting?.received ?? "N/A", t.reporting?.expected ?? "N/A", percentValue(reportingRate(t)), asHours(t.figures.minutes), asHours(t.averageMinutes), asHours(t.figures.unreported), asHours(t.figures.overtime), asHours(t.figures.leave), t.figures.inProgress, t.figures.blocked]));
  }

  if (has("staff")) {
    const timed = !input.programmeId;
    table(book, "Staff Contributions", [["Staff Member", 26], ["Team", 26], ["Hours Worked", 13], ["Days Reported", 14], ["Expected Days", 14], ["Outstanding Hours", 17], ["Regular Hours", 14], ["Overtime", 12], ["Activities", 11], ["Completed", 11], ["Ongoing", 10], ["Blocked", 9], ["Programmes", 50]],
      figures.people.map((p) => [p.person.fullName, p.person.department, asHours(p.minutes), timed ? p.reportedScheduledDays : "N/A", timed ? p.scheduledDays : "N/A", timed ? asHours(p.unreported) : "N/A", timed ? asHours(p.regular) : "N/A", timed ? asHours(p.overtime) : "N/A", p.activities, p.completed, p.inProgress, p.blocked, p.programmes.join(", ")]));
  }

  if (has("programmes")) {
    table(book, "Hours Worked by Programme", [["Programme", 44], ["Hours Worked", 13], ["Share (%)", 11], ["Previous Period Hours", 20], ["Staff", 8], ["Activities", 11], ["Completed", 11], ["Ongoing", 10], ["Blocked", 9]],
      figures.programmes.map((p) => [p.programme.name, asHours(p.minutes), percentValue(p.share), was(asHours(p.minutesBefore)), p.contributors, p.activities, p.completed, p.inProgress, p.blocked]));
  }

  if (has("status")) {
    const total = now.completed + now.inProgress + now.blocked;
    table(book, "Activity Status", [["Status", 16], ["Activities", 12], ["Share (%)", 11]],
      [["Completed", now.completed], ["Ongoing", now.inProgress], ["Blocked", now.blocked]].map(([label, n]) => [label, n, percentValue(total ? Number(n) / total : null)]));
  }

  if (has("leave")) {
    table(book, "Leave Analysis", [["Staff Member", 26], ["Team", 26], ["Leave Days Taken", 16], ["Leave", 12], ["Scheduled Leave Days", 20]],
      figures.leave.map((l) => [l.person.fullName, l.person.department, l.days, asHours(l.minutes), l.upcomingDays]));
  }

  if (has("challenges")) {
    const names = new Map(scope.staff.map((p) => [p.id, p.fullName]));
    table(book, "Reported Blockers", [["Blocker", 60], ["Activities", 11], ["Staff Affected", 14], ["First Reported", 15], ["Last Reported", 15], ["Staff", 50]],
      figures.blockers.map((g) => [g.text, g.count, g.people, g.from, g.to, [...new Set(g.records.map((r) => names.get(r.userId) ?? ""))].join(", ")]));
  }

  if (has("insights")) {
    table(book, "Management Insights", [["Insight", 50], ["Detail", 90]], figures.insights.map((i) => [i.title, i.text]));
  }

  if (has("records")) {
    const people = new Map(scope.staff.map((p) => [p.id, p]));
    const sheet = table(book, "Activity Records", [["Date", 12], ["Staff Member", 24], ["Team", 24], ["Programme", 28], ["Title", 32], ["Work Description", 60], ["Hours", 8], ["Status", 13], ["Work Location", 14], ["Outcome / Next Steps", 40], ["Blocker Details", 36]],
      records.map((r) => [new Date(`${r.workDate}T00:00:00Z`), people.get(r.userId)?.fullName ?? "", people.get(r.userId)?.department ?? "", r.programme, r.title, r.description, asHours(r.durationMinutes), STATUS_LABELS[r.status], r.location ? LOCATION_LABELS[r.location] : "", r.outcome, r.blocker]));
    sheet.getColumn(1).numFmt = "dd mmm yyyy";
  }
  return book;
}
