import { Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import "@/components/overview/overview-people.css";
import "@/components/overview/overview.css";
import "@/components/analytics/analytics.css";
import "@/components/work/work.css";
import { Layers, LAYER_KEYS } from "@/components/reports/Layers";
import { DAY_STATUSES, PERIOD_STATUSES, People, type PeopleSort } from "@/components/reports/People";
import { PeriodControl } from "@/components/reports/PeriodControl";
import { ReportMetrics } from "@/components/reports/Report";
import { sortTeams, TeamTable } from "@/components/reports/TeamTable";
import { FilterBar, FilterSearch, FilterSelect } from "@/components/ui/FilterBar";
import { MetricCard, Metrics, PageHeader, Panel } from "@/components/ui/Page";
import { OVERSEERS } from "@/lib/auth/roles";
import { requirePage } from "@/lib/auth/session";
import { expectedMinutes } from "@/lib/calc";
import { hoursValue } from "@/lib/format";
import { one, queryValues, withQuery, type Query } from "@/lib/params";
import { programmeColours } from "@/lib/programme-colours";
import { overviewRows } from "@/lib/reporting/overview";
import { reportFigures } from "@/lib/reporting/report";
import { loadScope } from "@/lib/reporting/scope";
import { teamFigures } from "@/lib/reporting/teams";

export const metadata: Metadata = { title: "Overview" };

const PEOPLE_SORTS = ["name", "activities", "hours", "status"] as const;
const TEAM_SORTS = ["name", "members", "reporting", "hours", "outstanding"] as const;

export default async function OverviewPage({ searchParams }: { searchParams: Promise<Query> }) {
  const viewer = await requirePage(OVERSEERS);
  const query = await searchParams;
  const path = "/overview";
  const scope = await loadScope(query, viewer, { period: "day" });
  const { supervising, period, range, today, input } = scope;
  const day = period === "day";
  const colours = programmeColours(scope.programmes);
  const figures = reportFigures(scope);
  const link = (changes: Record<string, string | null>) => withQuery(path, query, changes);

  // Executives see teams first; the staff list is one switch away. A supervisor sees their team.
  const list = supervising ? "staff" : one(query, "list") === "staff" ? "staff" : "teams";
  const date = range.from;
  const scheduled = expectedMinutes(date, scope.schedule) > 0;
  const isToday = day && date === today;
  const sortAsked = one(query, "sort");
  const descending = one(query, "dir") === "desc";
  const sortLinks = <T extends string>(keys: readonly T[], current: T | null, wide: T[]) =>
    Object.fromEntries(keys.map((key) => {
      const chosen = current === key;
      const next = chosen ? !descending : wide.includes(key);
      return [key, { href: withQuery(path, query, { sort: key, dir: next ? "desc" : "asc", ...Object.fromEntries(LAYER_KEYS.map((k) => [k, null])) }), direction: chosen ? (descending ? "descending" : "ascending") : null }];
    })) as Record<T, { href: string; direction: "ascending" | "descending" | null }>;

  // The day's figures: who reported, who is on leave, who is still to report.
  const dayRows = day ? overviewRows(scope.inTeam, scope.records.filter((r) => r.workDate === date), date, scope.schedule, "", scope.leave) : [];
  const reporting = dayRows.filter((r) => r.activities.length).length;
  const onLeave = dayRows.filter((r) => r.status === "leave").length;
  const awaiting = dayRows.filter((r) => r.status === "missing").length;
  const dayMinutes = dayRows.reduce((sum, r) => sum + r.minutes, 0);
  const toStaff = (status: string) => link({ list: supervising ? null : "staff", status, ...Object.fromEntries(LAYER_KEYS.map((k) => [k, null])) });

  const teamSort = TEAM_SORTS.find((s) => s === sortAsked) ?? null;
  const term = one(query, "q").trim().toLowerCase();
  const teams = !supervising && list === "teams"
    ? sortTeams(
        teamFigures({ ...input, people: scope.inTeam }, scope.teams, range).filter((t) => !term || t.team.name.toLowerCase().includes(term) || Boolean(t.team.supervisor?.fullName.toLowerCase().includes(term))),
        teamSort, descending, day)
    : [];
  const peopleSort: PeopleSort | null = PEOPLE_SORTS.find((s) => s === sortAsked) ?? null;
  const status = one(query, "status");
  const filters = [one(query, "q"), status, supervising ? "" : one(query, "team")].filter(Boolean).length;

  const heading = supervising ? "Team Overview" : "Organisation Overview";
  const context = <><strong>{scope.label}</strong>{supervising ? `. ${scope.team?.name ?? viewer.department ?? "Your Team"}` : ". All Teams"}{day && !scheduled ? ". Not a scheduled working day" : ""}</>;

  return (
    <div className="page page-wide page-overview">
      <PageHeader title={heading} context={context} actions={<PeriodControl period={period} anchor={scope.anchor} today={today} range={range} reset={LAYER_KEYS} />} />

      {day ? (
        <Metrics columns={supervising ? 5 : 6}>
          {supervising ? null : <MetricCard label="Total Teams" value={scope.teams.length} note="Teams with staff" />}
          <MetricCard label={supervising ? "Team Members" : "Total Staff"} value={scope.inTeam.length} note={supervising ? scope.team?.name : `Across ${scope.teams.length} teams`} />
          <MetricCard tone="accent" label="Staff Reporting" href={toStaff("reported")} hint="Staff with a work report for the selected day." value={<>{reporting}<small> of {scope.inTeam.length}</small></>} note={scheduled ? `Expected to report: ${scope.inTeam.length - onLeave}` : "Not a scheduled working day"} />
          <MetricCard label="On Leave" href={toStaff("leave")} hint="Staff with recorded leave on the selected day. They are never counted as awaiting a report." value={onLeave} />
          <MetricCard tone={scheduled && awaiting ? "warn" : undefined} label={isToday ? "Awaiting Reports" : "No Work Report"} href={toStaff("missing")} hint={isToday ? "Scheduled staff, not on leave, who have not yet reported today. The working day is still in progress, so this is not overdue." : "Scheduled staff, not on leave, with no work report for the selected day. This reflects reporting only, not attendance."} value={scheduled ? awaiting : "N/A"} />
          <MetricCard label="Hours Worked" href={link({ detail: "hours" })} hint="All hours in work reports for the selected day." value={hoursValue(dayMinutes)} unit="h" note={`Work Entries: ${dayRows.reduce((s, r) => s + r.activities.length, 0)}`} />
        </Metrics>
      ) : (
        <ReportMetrics figures={figures} link={link} includesToday={range.from <= today && range.to >= today} programme={false} />
      )}

      {supervising ? null : (
        <nav className="toggle list-switch" aria-label="Show">
          <Link href={withQuery(path, query, { list: null, q: null, status: null, team: null, sort: null, dir: null })} scroll={false} aria-current={list === "teams" ? "true" : undefined}>Teams</Link>
          <Link href={withQuery(path, query, { list: "staff", q: null, status: null, sort: null, dir: null })} scroll={false} aria-current={list === "staff" ? "true" : undefined}>Staff</Link>
        </nav>
      )}

      {list === "teams" ? (
        <Panel className="overview-panel">
          <FilterBar path={path} values={queryValues(query, ["period", "date", "list", "q", "sort", "dir"])} active={one(query, "q") ? 1 : 0} clear={["q"]} summary={`Teams: ${teams.length}`}>
            <FilterSearch name="q" label="Search Teams" placeholder="Team or supervisor" />
          </FilterBar>
          <TeamTable rows={teams} day={day} scheduled={scheduled} href={(id) => link({ report: id })} sorting={sortLinks(TEAM_SORTS, teamSort, ["members", "reporting", "hours", "outstanding"])} />
        </Panel>
      ) : (
        <Panel className="overview-panel" title={supervising ? "Team Members" : undefined}>
          <FilterBar
            path={path}
            values={queryValues(query, ["period", "date", "list", "team", "q", "status", "sort", "dir"])}
            active={filters}
            clear={["q", "status", "team"]}
          >
            <FilterSearch name="q" label="Search Staff" placeholder="Staff name" />
            {supervising ? null : <FilterSelect name="team" label="Team" all="All Teams" options={scope.teams.map((t) => ({ value: t.id, label: t.name }))} />}
            <FilterSelect name="status" label="Reporting Status" all="All Statuses" options={day ? DAY_STATUSES.map((s) => (s.value === "missing" && !isToday ? { ...s, label: "No Work Report" } : s)) : PERIOD_STATUSES} />
          </FilterBar>
          <People
            people={scope.inTeam}
            input={input}
            period={period}
            range={range}
            today={today}
            colours={colours}
            href={(id) => link({ person: id })}
            search={one(query, "q")}
            status={status}
            showTeam={!supervising}
            sort={peopleSort}
            descending={descending}
            sorting={sortLinks(PEOPLE_SORTS, peopleSort, ["activities", "hours"])}
            clear={<Link className="btn" href={withQuery(path, { period: one(query, "period"), date: one(query, "date"), list: one(query, "list") })}><Users size={16} aria-hidden="true" /> Clear Filters</Link>}
          />
        </Panel>
      )}

      <Layers viewer={viewer} query={query} path={path} scope={scope} figures={figures} colours={colours} />
    </div>
  );
}
