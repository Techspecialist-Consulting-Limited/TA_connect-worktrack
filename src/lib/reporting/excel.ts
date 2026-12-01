/** Excel files. Figures are the shared calculation's; totals are live formulas over them. */
import ExcelJS from "exceljs";
import { monthName } from "../format.ts";
import type { Timesheet } from "./timesheet.ts";

export const XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

const HEAD: ExcelJS.Fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF0EFFB" } };
const OFF: ExcelJS.Fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEDEDF0" } };
const MISSING: ExcelJS.Fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFDF1E3" } };
const LINE: Partial<ExcelJS.Border> = { style: "thin", color: { argb: "FFB9B9C2" } };
const BOX: Partial<ExcelJS.Borders> = { top: LINE, left: LINE, bottom: LINE, right: LINE };

const asHours = (minutes: number) => Math.round((minutes / 60) * 10000) / 10000;

export function timesheetWorkbook(sheetData: Timesheet, person: { fullName: string; jobTitle: string; staffCode: string }): ExcelJS.Workbook {
  const book = new ExcelJS.Workbook();
  book.creator = "WorkTrack";
  const sheet = book.addWorksheet(monthName(sheetData.month), {
    pageSetup: { orientation: "landscape", paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 1, margins: { left: 0.3, right: 0.3, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 } },
  });
  const count = sheetData.days.length;
  const first = 2; // column B holds the first day
  const totalColumn = first + count;
  sheet.getColumn(1).width = 22;
  for (let i = 0; i < count; i += 1) sheet.getColumn(first + i).width = 5.6;
  sheet.getColumn(totalColumn).width = 12;
  const letter = (column: number) => sheet.getColumn(column).letter;

  sheet.mergeCells(1, 1, 1, totalColumn);
  Object.assign(sheet.getCell("A1"), { value: "TAConnect Staff Monthly Timesheet" });
  sheet.getCell("A1").font = { bold: true, size: 15 };
  sheet.getCell("A1").alignment = { horizontal: "center" };

  const detail = (row: number, label: string, value: string) => {
    sheet.getCell(row, 1).value = label;
    sheet.getCell(row, 1).font = { bold: true };
    sheet.mergeCells(row, 2, row, 14);
    sheet.getCell(row, 2).value = value;
  };
  detail(3, "Employee Name:", person.fullName);
  detail(4, "Staff Position:", person.jobTitle);
  detail(5, "Staff ID:", person.staffCode);
  detail(6, "Pay Month:", monthName(sheetData.month));

  const ROW = { day: 8, weekday: 9, regular: 10, overtime: 11, total: 12 };
  const labels = { [ROW.day]: "WORKDAY", [ROW.weekday]: "", [ROW.regular]: "Regular hours", [ROW.overtime]: "Overtime", [ROW.total]: "TOTAL HOURS" };
  for (const [row, label] of Object.entries(labels)) {
    const cell = sheet.getCell(Number(row), 1);
    cell.value = label;
    cell.font = { bold: true };
    cell.border = BOX;
  }

  sheetData.days.forEach((day, index) => {
    const column = first + index;
    const col = letter(column);
    sheet.getCell(ROW.day, column).value = day.day;
    sheet.getCell(ROW.weekday, column).value = day.weekday;
    const recorded = day.actual > 0;
    sheet.getCell(ROW.regular, column).value = recorded ? asHours(day.regular) : null;
    sheet.getCell(ROW.overtime, column).value = recorded && day.overtime ? asHours(day.overtime) : null;
    sheet.getCell(ROW.total, column).value = { formula: `SUM(${col}${ROW.regular}:${col}${ROW.overtime})`, result: asHours(day.actual) };
    for (let row = ROW.day; row <= ROW.total; row += 1) {
      const cell = sheet.getCell(row, column);
      cell.border = BOX;
      cell.alignment = { horizontal: "center" };
      if (row >= ROW.regular) cell.numFmt = "0.##;-0.##;;";
      if (row <= ROW.weekday) {
        cell.font = { bold: true };
        cell.fill = day.weekend ? OFF : HEAD;
      } else if (day.weekend) cell.fill = OFF;
      else if (day.state === "missing") cell.fill = MISSING;
    }
  });

  const lastDay = letter(totalColumn - 1);
  sheet.mergeCells(ROW.day, totalColumn, ROW.weekday, totalColumn);
  sheet.getCell(ROW.day, totalColumn).value = "Total Hours";
  sheet.getCell(ROW.day, totalColumn).font = { bold: true };
  sheet.getCell(ROW.day, totalColumn).fill = HEAD;
  sheet.getCell(ROW.day, totalColumn).alignment = { horizontal: "center", vertical: "middle" };
  sheet.getCell(ROW.day, totalColumn).border = BOX;
  const totals: [number, number][] = [[ROW.regular, sheetData.totals.regular], [ROW.overtime, sheetData.totals.overtime], [ROW.total, sheetData.totals.actual]];
  for (const [row, minutes] of totals) {
    const cell = sheet.getCell(row, totalColumn);
    cell.value = { formula: `SUM(${letter(first)}${row}:${lastDay}${row})`, result: asHours(minutes) };
    cell.numFmt = "0.00";
    cell.font = { bold: true };
    cell.border = BOX;
    cell.alignment = { horizontal: "center" };
  }

  const note = (row: number, text: string) => {
    sheet.mergeCells(row, 1, row, totalColumn);
    sheet.getCell(row, 1).value = text;
    sheet.getCell(row, 1).font = { italic: true, size: 9, color: { argb: "FF55555E" } };
  };
  note(14, "Shaded grey: weekend. Shaded amber: a scheduled day with no work record. A blank day is a reporting gap, not proof of absence.");

  const sign = (row: number, label: string, column: number, width: number) => {
    sheet.mergeCells(row, column, row, column + width - 1);
    const cell = sheet.getCell(row, column);
    cell.border = { top: LINE };
    cell.value = label;
  };
  sign(18, "Employee Signature", 1, 8);
  sign(18, "Date", 11, 6);
  sheet.getCell(20, 1).value = "Supervisor Approval";
  sheet.getCell(20, 1).font = { bold: true };
  sign(23, "Supervisor's Name", 1, 8);
  sign(23, "Supervisor Signature", 11, 8);
  sign(23, "Date", 21, 6);
  return book;
}
