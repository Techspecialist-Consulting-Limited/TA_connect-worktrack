import { currentViewer } from "@/lib/auth/session";
import { getActivities, getSchedule, getStaff } from "@/lib/data/records";
import { lagosToday } from "@/lib/dates";
import { isUuid } from "@/lib/params";
import { timesheetWorkbook, XLSX_TYPE } from "@/lib/reporting/excel";
import { buildTimesheet, isMonth, monthDates } from "@/lib/reporting/timesheet";

const refuse = (status: number, message: string) => Response.json({ ok: false, message }, { status });

/** The monthly timesheet as an Excel file: a person's own, or any staff member's for an executive. */
export async function GET(request: Request) {
  const viewer = await currentViewer();
  if (!viewer) return refuse(401, "Sign in to download a timesheet.");
  const query = new URL(request.url).searchParams;
  const month = query.get("month") ?? "";
  const asked = query.get("staff") ?? "";
  const staffId = viewer.role === "staff" ? viewer.id : asked;
  if (viewer.role === "staff" && asked && asked !== viewer.id) return refuse(403, "You can download only your own timesheet.");
  if (!isMonth(month) || !isUuid(staffId)) return refuse(400, "Choose a staff member and a month.");
  const person = (await getStaff()).find((p) => p.id === staffId);
  if (!person) return refuse(404, "Staff member not found.");

  const dates = monthDates(month);
  const [records, schedule] = await Promise.all([getActivities({ userIds: [staffId], from: dates[0], to: dates.at(-1) }), getSchedule()]);
  const today = lagosToday();
  const book = timesheetWorkbook(buildTimesheet(records, month, schedule, today), person);
  const name = `Timesheet_${person.staffCode}_${month}.xlsx`;
  return new Response(new Uint8Array(await book.xlsx.writeBuffer()), {
    headers: { "Content-Type": XLSX_TYPE, "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "private, no-store" },
  });
}
