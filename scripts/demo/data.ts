/**
 * Reads the demonstration files in demo-data/ and checks every row before anything is
 * stored. Each problem is reported with its line, and one problem stops the whole import.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { isDateKey } from "../../src/lib/dates.ts";
import { readTable } from "./csv.ts";
import { makeCsv, makePdf } from "./files.ts";

const DOMAIN = "@demo.taconnect.test";

/** Programme names exactly as the data uses them; still to be confirmed with TA Connect. */
export const PROGRAMMES = [
  { code: "EMBRACE", name: "EMBRACE", shortName: "EMBRACE", kind: "programme" },
  { code: "TEAMOBNEO", name: "TEAM-OB/NEO", shortName: "TEAM-OB/NEO", kind: "programme" },
  { code: "MNH", name: "MNH Systems Strengthening (Borno and Gombe)", shortName: "MNH Systems Strengthening", kind: "programme" },
  { code: "RMNCHN", name: "RMNCHN Innovations & Health Reform Acceleration", shortName: "RMNCHN Innovations", kind: "programme" },
  { code: "SMU", name: "Support to Safe Motherhood Unit - FMOH", shortName: "Safe Motherhood Unit", kind: "programme" },
  { code: "GANC", name: "Group Antenatal Care (G-ANC)", shortName: "Group Antenatal Care", kind: "programme" },
  { code: "OPS", name: "Internal Operations", shortName: "Internal Operations", kind: "operations" },
] as const;

const STATUSES = { "In progress": "in_progress", Completed: "completed", Blocked: "blocked" } as const;
const LOCATIONS = { Office: "office", Field: "field", Remote: "remote", Other: "other" } as const;
const MIME = { pdf: "application/pdf", csv: "text/csv" } as const;

/** A stable identifier made from a name, so repeating the import refers to the same rows. */
export function stableId(key: string): string {
  const hex = createHash("sha256").update(`taconnect-demo:${key}`).digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

export function readDemoData(folder: string) {
  const text = (name: string) => readFileSync(join(folder, name), "utf8");
  const staffRows = readTable(text("staff.csv"), ["staff_id", "full_name", "email", "role", "job_title", "department", "programmes"], "staff.csv");
  const logRows = readTable(
    text("work_logs.csv"),
    ["staff_id", "work_date", "programme", "title", "description", "duration_minutes", "status", "location", "outcome", "blocker", "attachment_name"],
    "work_logs.csv"
  );

  const problems: string[] = [];
  const programmeIds = new Map<string, string>(PROGRAMMES.map((p) => [p.name, stableId(`programme:${p.code}`)]));
  const emails = new Set<string>();
  const people = new Map<string, { id: string; role: "staff" | "executive" | "supervisor" }>();

  type Person = { id: string; email: string; role: "staff" | "executive" | "supervisor"; fullName: string; staffCode: string; jobTitle: string; department: string | null; programmeIds: string[] };
  const users: Person[] = staffRows.map((row, index) => {
    const at = `staff.csv line ${index + 2}`;
    const role: "staff" | "executive" | null = row.role === "Staff" ? "staff" : row.role === "Executive" ? "executive" : null;
    const email = row.email.toLowerCase();
    if (!role) problems.push(`${at}: role must be Staff or Executive.`);
    if (!row.staff_id || people.has(row.staff_id)) problems.push(`${at}: staff_id is empty or repeated.`);
    if (!email.endsWith(DOMAIN) || emails.has(email)) problems.push(`${at}: email must be unique and end ${DOMAIN}.`);
    if (!row.full_name || !row.job_title) problems.push(`${at}: name and job title are required.`);
    if (role === "staff" && !row.department) problems.push(`${at}: staff need a department.`);
    const assigned = row.programmes ? row.programmes.split(";").map((name) => name.trim()) : [];
    for (const name of assigned) if (!programmeIds.has(name)) problems.push(`${at}: unknown programme "${name}".`);
    const id = stableId(`person:${row.staff_id}`);
    emails.add(email);
    people.set(row.staff_id, { id, role: role ?? "staff" });
    return {
      id,
      email,
      role: role ?? ("staff" as const),
      fullName: row.full_name,
      staffCode: row.staff_id,
      jobTitle: row.job_title,
      department: row.department || null,
      programmeIds: assigned.map((name) => programmeIds.get(name)!).filter(Boolean),
    };
  });

  // Supervisors are view-only accounts for one department each. They are not staff and report no work.
  const departmentNames = new Set(users.flatMap((u) => (u.department ? [u.department] : [])));
  const supervisors = existsSync(join(folder, "supervisors.csv"))
    ? readTable(text("supervisors.csv"), ["staff_id", "full_name", "email", "job_title", "department"], "supervisors.csv").map((row, index) => {
        const at = `supervisors.csv line ${index + 2}`;
        const email = row.email.toLowerCase();
        if (!row.staff_id || people.has(row.staff_id)) problems.push(`${at}: staff_id is empty or repeated.`);
        if (!email.endsWith(DOMAIN) || emails.has(email)) problems.push(`${at}: email must be unique and end ${DOMAIN}.`);
        if (!departmentNames.has(row.department)) problems.push(`${at}: unknown department "${row.department}".`);
        if (!row.full_name || !row.job_title) problems.push(`${at}: name and job title are required.`);
        const id = stableId(`person:${row.staff_id}`);
        emails.add(email);
        people.set(row.staff_id, { id, role: "supervisor" });
        return { id, email, role: "supervisor" as const, fullName: row.full_name, staffCode: row.staff_id, jobTitle: row.job_title, department: row.department, programmeIds: [] as string[] };
      })
    : [];
  users.push(...supervisors);

  const departments = [...new Set(users.flatMap((u) => (u.department ? [u.department] : [])))].map((name) => ({ id: stableId(`department:${name}`), name }));
  const dayTotals = new Map<string, number>();
  const files: { id: string; userId: string; workLogId: string; fileName: string; mimeType: string; content: Buffer }[] = [];

  const logs = logRows.map((row, index) => {
    const at = `work_logs.csv line ${index + 2}`;
    const person = people.get(row.staff_id);
    const minutes = Number(row.duration_minutes);
    const status = STATUSES[row.status as keyof typeof STATUSES];
    const location = row.location ? LOCATIONS[row.location as keyof typeof LOCATIONS] : null;
    if (!person || person.role !== "staff") problems.push(`${at}: ${row.staff_id} is not a staff member.`);
    if (!isDateKey(row.work_date)) problems.push(`${at}: the date is not valid.`);
    if (!programmeIds.has(row.programme)) problems.push(`${at}: unknown programme "${row.programme}".`);
    if (!row.title || !row.description) problems.push(`${at}: title and description are required.`);
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440) problems.push(`${at}: minutes must be between 1 and 1440.`);
    if (!status) problems.push(`${at}: unknown status "${row.status}".`);
    if (location === undefined) problems.push(`${at}: unknown location "${row.location}".`);
    if (status === "blocked" && !row.blocker) problems.push(`${at}: a blocked activity needs a blocker.`);
    const day = `${row.staff_id} ${row.work_date}`;
    dayTotals.set(day, (dayTotals.get(day) ?? 0) + (minutes || 0));

    const id = stableId(`log:${index}:${day}`);
    if (row.attachment_name) {
      const extension = row.attachment_name.split(".").pop()?.toLowerCase() as keyof typeof MIME;
      if (!MIME[extension] || /[\\/]/.test(row.attachment_name)) problems.push(`${at}: attachments must be a .pdf or .csv file name.`);
      else {
        files.push({
          id: stableId(`file:${id}`),
          userId: person?.id ?? "",
          workLogId: id,
          // The supplied names are prefixed "demo_", which is not shown in the app.
          fileName: row.attachment_name.replace(/^demo[_-]/i, ""),
          mimeType: MIME[extension],
          content:
            extension === "csv"
              ? makeCsv([["Activity", `"${row.title.replace(/"/g, '""')}"`], ["Date", row.work_date]])
              : makePdf(row.title, [`Date: ${row.work_date}`, `Programme: ${row.programme}`]),
        });
      }
    }
    return {
      id,
      userId: person?.id ?? "",
      programmeId: programmeIds.get(row.programme) ?? "",
      workDate: row.work_date,
      title: row.title,
      description: row.description,
      durationMinutes: minutes,
      status: status!,
      location: location ?? null,
      outcome: row.outcome || null,
      blocker: row.blocker || null,
    };
  });

  for (const [day, minutes] of dayTotals) if (minutes > 1440) problems.push(`work_logs.csv: ${day} totals more than 24 hours.`);
  if (problems.length) {
    throw new Error(`The demonstration files have ${problems.length} problem(s):\n- ${problems.slice(0, 20).join("\n- ")}`);
  }
  return { departments, users, logs, files };
}
