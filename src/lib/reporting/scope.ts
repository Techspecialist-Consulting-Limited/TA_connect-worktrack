/**
 * Reads the reporting period and filters from an address and loads what they ask for. The
 * Overview, Analytics & Reports, the team report and every export share it, so they cannot
 * disagree. The viewer's access sets the widest scope: a supervisor's picture holds their own
 * team only, however the address is edited.
 */
import "server-only";
import type { Viewer } from "../auth/session";
import { visible } from "../auth/scope";
import { getLeavePeriods } from "../data/leave";
import { getActivities, getDepartments, getProgrammes, getSchedule, getStaff, getSupervisors } from "../data/records";
import { addDays, isDateKey, lagosToday } from "../dates";
import { isUuid, one, type Query } from "../params";
import { leaveDays } from "../leave";
import { STATUSES, type Status } from "../work-log";
import type { Input } from "./analytics";
import { defaultAnchor, earlierPeriod, elapsed, periodLabel, periodRange, PERIODS, type Period } from "./period";
import type { Team } from "./teams";

export async function loadScope(query: Query, viewer: Viewer, defaults: { period: Period } = { period: "month" }) {
  const today = lagosToday();
  const [everyone, programmes, departments, schedule, supervisors] = await Promise.all([getStaff(), getProgrammes(), getDepartments(), getSchedule(), getSupervisors()]);
  const staff = visible(viewer, everyone);

  const period: Period = PERIODS.find((p) => p === one(query, "period")) ?? defaults.period;
  const asked = one(query, "date");
  const anchor = isDateKey(asked) && asked <= today ? asked : defaultAnchor(period, today, schedule);
  const range = periodRange(period, anchor, today, one(query, "from"), one(query, "to"));
  const earlier = earlierPeriod(period, range, today, schedule);
  const label = periodLabel(period, range);

  const supervising = viewer.role === "supervisor";
  const id = (key: string) => (isUuid(one(query, key)) ? one(query, key) : "");
  const teams: Team[] = departments
    .filter((d) => staff.some((p) => p.departmentId === d.id))
    .map((d) => ({ id: d.id, name: d.name, supervisor: supervisors.get(d.id) ?? null }));
  // A supervisor's team is fixed; an executive may narrow to any team.
  const teamId = supervising ? (viewer.departmentId ?? "") : teams.some((t) => t.id === id("team")) ? id("team") : "";
  const staffId = staff.some((p) => p.id === id("staff")) ? id("staff") : "";
  const programmeId = programmes.some((p) => p.id === id("programme")) ? id("programme") : "";
  const status = STATUSES.find((s) => s === one(query, "status")) as Status | undefined;
  const search = one(query, "q").slice(0, 200);

  const loadFrom = [earlier.from, range.from, addDays(today, -62)].sort()[0];
  const [records, leavePeriods] = await Promise.all([
    getActivities({ from: loadFrom, to: today, userIds: staff.map((p) => p.id) }),
    getLeavePeriods(staff.map((p) => p.id)),
  ]);
  // The roster is every active person, and anyone since deactivated who has records.
  const recorded = new Set(records.map((r) => r.userId));
  const roster = staff.filter((p) => p.isActive || recorded.has(p.id));
  const inTeam = roster.filter((p) => !teamId || p.departmentId === teamId);
  const people = inTeam.filter((p) => !staffId || p.id === staffId);
  const leave = leaveDays(leavePeriods);
  const input: Input = { people, records, programmes, schedule, today, programmeId: programmeId || undefined, leave };
  return {
    period, anchor, range, shown: elapsed(range, today), earlier, label,
    teamId, staffId, programmeId, status, search, today, supervising,
    staff: roster, inTeam, programmes, departments, teams, schedule, records, leavePeriods, leave, input,
    team: teams.find((t) => t.id === teamId),
  };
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
