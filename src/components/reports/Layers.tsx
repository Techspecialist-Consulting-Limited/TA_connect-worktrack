/**
 * The windows that may lie over the Overview or Analytics & Reports, in the order they stack:
 * a team's report, a figure's detail, an insight's evidence, a person's timesheet and one of
 * their days. Each is named in the address, so reload and Back work; each shows Back to the one
 * beneath it and only the top one is visible. Every person, team and record is looked up within
 * what the viewer may see.
 */
import type { Viewer } from "@/lib/auth/session";
import { personRecords } from "@/lib/data/person";
import { isDateKey } from "@/lib/dates";
import { periodOn } from "@/lib/leave";
import { isUuid, one, withQuery, type Query } from "@/lib/params";
import { TABS, type Tab } from "@/lib/reporting/person";
import { reportFigures, type ReportFigures } from "@/lib/reporting/report";
import { loadScope, type Scope } from "@/lib/reporting/scope";
import { isMonth } from "@/lib/reporting/timesheet";
import { AttentionCard } from "../overview/SideCards";
import { DrillCard } from "../overview/DrillCard";
import { PersonCard } from "../overview/PersonCard";
import { insightDetail } from "./Report";
import { isDetail, ReportDetail } from "./ReportDetail";
import { OVER_REPORT, TeamReport } from "./TeamReport";

export const LAYER_KEYS = ["report", ...OVER_REPORT];

/** The address entries that set a report's scope, for its export. */
export const scopeParams = (scope: Scope, extra: Record<string, string> = {}) => ({
  period: scope.period,
  date: scope.anchor,
  ...(scope.period === "custom" ? { from: scope.range.from, to: scope.range.to } : {}),
  ...(scope.teamId && !scope.supervising ? { team: scope.teamId } : {}),
  ...(scope.staffId ? { staff: scope.staffId } : {}),
  ...(scope.programmeId ? { programme: scope.programmeId } : {}),
  ...extra,
});

export async function Layers({ viewer, query, path, scope, figures, colours }: {
  viewer: Viewer;
  query: Query;
  path: string;
  scope: Scope;
  figures: ReportFigures;
  colours: Record<string, string>;
}) {
  const link = (changes: Record<string, string | null>) => withQuery(path, query, changes);
  const stack: string[] = [];
  const backTo = () => stack.at(-1);
  const layers: React.ReactNode[] = [];

  // A team's report: executives only, any team; supervisors see their own team on the page.
  const reportId = !scope.supervising && isUuid(one(query, "report")) ? one(query, "report") : "";
  let active = { scope, figures };
  if (reportId && scope.teams.some((t) => t.id === reportId)) {
    const teamScope = await loadScope({ ...query, team: reportId, staff: "", programme: "" }, viewer, { period: scope.period === "custom" ? "month" : scope.period });
    const teamFigures = reportFigures(teamScope);
    active = { scope: teamScope, figures: teamFigures };
    layers.push(
      <TeamReport key="report" team={teamScope.team!} members={teamScope.inTeam} figures={teamFigures} input={teamScope.input} period={teamScope.period} anchor={teamScope.anchor}
        range={teamScope.range} label={teamScope.label} today={teamScope.today} colours={colours} link={link} exportParams={scopeParams(teamScope, { team: reportId })} showMembers={one(query, "show") === "members"} />
    );
    stack.push(teamScope.team!.name);
  }

  const detail = one(query, "detail");
  if (isDetail(detail)) {
    layers.push(
      <ReportDetail key="detail" detail={detail} figures={active.figures} input={active.scope.input} range={active.scope.range} label={[active.scope.team?.name, active.scope.label].filter(Boolean).join(". ")}
        link={link} colours={colours} names={new Map(active.scope.staff.map((p) => [p.id, p.fullName]))} leavePeriods={active.scope.leavePeriods} back={backTo()} closeAll={LAYER_KEYS} />
    );
    stack.push("Details");
  }

  const insight = active.figures.insights.find((i) => i.id === one(query, "attention"));
  if (insight) {
    const programme = insight.id === "concentration" ? insight.link.params.programme : active.scope.programmeId || undefined;
    layers.push(
      <AttentionCard key="attention" insight={insight} path={path} query={query} visibleIds={new Set(active.scope.staff.map((p) => p.id))}
        action={{ label: "View Work Entries", href: link({ attention: null, detail: insightDetail(insight.id, programme) }) }} back={backTo()} closeAll={LAYER_KEYS} />
    );
    stack.push(insight.title);
  }

  const person = scope.staff.find((p) => p.id === one(query, "person"));
  if (person) {
    const today = scope.today;
    const asked = one(query, "month");
    // The timesheet opens on the month of the period being viewed.
    const month = isMonth(asked) && asked <= today.slice(0, 7) ? asked : scope.anchor.slice(0, 7);
    const dayAsked = one(query, "day");
    const day = isDateKey(dayAsked) && dayAsked <= today ? dayAsked : "";
    const tab: Tab = TABS.find((t) => t === one(query, "tab")) ?? "day";
    const activities = await personRecords(person.id, month, day || undefined);
    const leave = scope.leavePeriods.filter((l) => l.userId === person.id);
    layers.push(
      <PersonCard key="person" person={person} month={month} thisMonth={today.slice(0, 7)} activities={activities} schedule={scope.schedule} today={today} path={path} query={query}
        close={["person", "month", "day", "tab"]} leave={leave} leaveNow={periodOn(leave, scope.shown.to)} back={backTo()} closeAll={LAYER_KEYS} />
    );
    stack.push(person.fullName);
    if (day) {
      layers.push(
        <DrillCard key="day" person={person} date={day} tab={tab} activities={activities} schedule={scope.schedule} today={today} programmes={scope.programmes} colours={colours}
          path={path} query={query} close={["day", "tab"]} leave={leave} back={backTo()} closeAll={LAYER_KEYS} />
      );
    }
  }
  return <>{layers}</>;
}
