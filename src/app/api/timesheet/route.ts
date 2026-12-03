import { canSee } from "@/lib/auth/scope";
import { currentViewer } from "@/lib/auth/session";
import { getLeavePeriods } from "@/lib/data/leave";
import { getActivities, getSchedule, getStaff } from "@/lib/data/records";
import { leaveDays } from "@/lib/leave";
import { lagosToday } from "@/lib/dates";
import { isUuid } from "@/lib/params";
import { timesheetWorkbook, XLSX_TYPE } from "@/lib/reporting/excel";
import { buildTimesheet, isMonth, monthDates } from "@/lib/reporting/timesheet";

const refuse = (status: number, message: string) => Response.json({ ok: false, message }, { status });

/** The monthly timesheet as an Excel file: a person's own, or that of anyone they are allowed to see. */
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
  // Not allowed looks the same as not there, so another department's people cannot be found out.
  if (!person || !canSee(viewer, person)) return refuse(404, "Staff member not found.");

  const dates = monthDates(month);
  const [records, schedule, leave] = await Promise.all([getActivities({ userIds: [staffId], from: dates[0], to: dates.at(-1) }), getSchedule(), getLeavePeriods([staffId], { from: dates[0], to: dates.at(-1)! })]);
  const today = lagosToday();
  const book = timesheetWorkbook(buildTimesheet(records, month, schedule, today, leaveDays(leave).get(staffId)), person);
  const name = `Timesheet_${person.staffCode}_${month}.xlsx`;
  return new Response(new Uint8Array(await book.xlsx.writeBuffer()), {
    headers: { "Content-Type": XLSX_TYPE, "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "private, no-store" },
  });
}
