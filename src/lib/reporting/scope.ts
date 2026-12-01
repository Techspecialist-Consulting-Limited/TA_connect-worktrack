/** Reads analytics filters from an address and loads what they ask for. Screens and export share it. */
import "server-only";
import { getActivities, getDepartments, getProgrammes, getSchedule, getStaff } from "../data/records";
import { addDays, lagosToday } from "../dates";
import { isUuid, one, type Query } from "../params";
import { STATUSES, type Status } from "../work-log";
import type { Input } from "./analytics";
import { defaultPreset, PRESETS, previousRange, resolveRange, type Preset } from "./period";

export const VIEWS = ["overview", "staff", "programmes", "time", "forecasts", "records"] as const;
export type View = (typeof VIEWS)[number];

export async function loadScope(query: Query) {
  const today = lagosToday();
  const [staff, programmes, departments, schedule] = await Promise.all([getStaff(), getProgrammes(), getDepartments(), getSchedule()]);
  const view: View = VIEWS.find((v) => v === one(query, "view")) ?? "overview";
  const preset: Preset = PRESETS.find((p) => p === one(query, "range")) ?? defaultPreset(today, schedule);
  const range = resolveRange(preset, today, one(query, "from"), one(query, "to"));
  const earlier = previousRange(preset, range);
  const id = (key: string) => (isUuid(one(query, key)) ? one(query, key) : "");
  const staffId = id("staff");
  const programmeId = id("programme");
  const departmentId = id("department");
  const status = STATUSES.find((s) => s === one(query, "status")) as Status | undefined;
  const search = one(query, "q").slice(0, 200);

  // The roster is every active person, and anyone since deactivated who has records.
  const loadFrom = [earlier.from, range.from, addDays(today, -62)].sort()[0];
  const records = await getActivities({ from: loadFrom, to: today });
  const recorded = new Set(records.map((r) => r.userId));
  const people = staff.filter(
    (p) => (p.isActive || recorded.has(p.id)) && (!staffId || p.id === staffId) && (!departmentId || p.departmentId === departmentId)
  );
  const input: Input = { people, records, programmes, schedule, today, programmeId: programmeId || undefined };
  return { view, preset, range, earlier, staffId, programmeId, departmentId, status, search, today, staff, programmes, departments, schedule, input };
}

export type Scope = Awaited<ReturnType<typeof loadScope>>;

/** The records in view for the drill-down list and the export, narrowed by status and words. */
export function matchingRecords(scope: Scope) {
  const ids = new Set(scope.input.people.map((p) => p.id));
  const term = scope.search.trim().toLowerCase();
  return scope.input.records.filter(
    (r) =>
      ids.has(r.userId) &&
      r.workDate >= scope.range.from &&
      r.workDate <= scope.range.to &&
      (!scope.programmeId || r.programmeId === scope.programmeId) &&
      (!scope.status || r.status === scope.status) &&
      (!term || [r.title, r.description, r.blocker, r.outcome].some((text) => text?.toLowerCase().includes(term)))
  );
}
