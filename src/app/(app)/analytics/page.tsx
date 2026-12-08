import { X } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import "@/components/overview/overview-people.css";
import "@/components/overview/overview.css";
import "@/components/analytics/analytics.css";
import "@/components/work/work.css";
import { Layers, LAYER_KEYS, scopeParams } from "@/components/reports/Layers";
import { PeriodControl } from "@/components/reports/PeriodControl";
import { ActivityStatus, Attention, DataNote, DayHours, FurtherAnalysis, HoursTrend, Insights, ProgrammeHours, TeamComparison } from "@/components/reports/Report";
import { ReportExport } from "@/components/reports/ReportExport";
import { ReportFilters } from "@/components/reports/ReportFilters";
import { TeamMetrics } from "@/components/reports/TeamMetrics";
import { PageHeader } from "@/components/ui/Page";
import { OVERSEERS } from "@/lib/auth/roles";
import { requirePage } from "@/lib/auth/session";
import { plural } from "@/lib/format";
import { one, withQuery, type Query } from "@/lib/params";
import { programmeColours } from "@/lib/programme-colours";
import { reportFigures } from "@/lib/reporting/report";
import { loadScope } from "@/lib/reporting/scope";

export const metadata: Metadata = { title: "Analytics & Reports" };

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<Query> }) {
  const viewer = await requirePage(OVERSEERS);
  const query = await searchParams;
  const path = "/analytics";
  const scope = await loadScope(query, viewer, { period: "month" });
  const { supervising, today, range } = scope;
  const colours = programmeColours(scope.programmes);
  const figures = reportFigures(scope);
  const link = (changes: Record<string, string | null>) => withQuery(path, query, changes);
  const programme = Boolean(scope.programmeId);

  const person = scope.staff.find((p) => p.id === scope.staffId);
  const programmeName = scope.programmes.find((p) => p.id === scope.programmeId)?.name;
  const where = supervising ? (scope.team?.name ?? viewer.department ?? "Your Team") : (scope.team?.name ?? "All Teams");
  const size = supervising || scope.team ? plural(scope.inTeam.length, "team member") : `${scope.inTeam.length} staff`;
  const cleared = Object.fromEntries(LAYER_KEYS.map((key) => [key, null]));
  const chips = [
    !supervising && scope.team ? { label: `Team: ${scope.team.name}`, href: link({ ...cleared, team: null, staff: null }) } : null,
    person ? { label: person.fullName, href: link({ ...cleared, staff: null }) } : null,
    programmeName ? { label: programmeName, href: link({ ...cleared, programme: null }) } : null,
  ].filter((chip) => chip !== null);

  return (
    <div className="page page-analytics">
      <PageHeader
        title="Analytics & Reports"
        context={<><strong>{where}</strong> · {size}{!figures.day && range.from <= today && range.to >= today ? " · Reporting counts up to yesterday" : ""}</>}
        actions={
          <>
            <PeriodControl period={scope.period} anchor={scope.anchor} today={today} range={range} periods={["day", "week", "month", "custom"]} reset={LAYER_KEYS} />
            <ReportFilters
              teams={supervising ? undefined : scope.teams.map((t) => ({ value: t.id, label: t.name }))}
              staff={scope.inTeam.map((p) => ({ value: p.id, label: p.fullName }))}
              programmes={scope.programmes.map((p) => ({ value: p.id, label: p.shortName }))}
              values={{ team: supervising ? "" : scope.teamId, staff: scope.staffId, programme: scope.programmeId }}
              reset={LAYER_KEYS}
            />
            <ReportExport primary params={scopeParams(scope)} period={scope.label} scope={supervising ? `Team: ${where}` : scope.team ? `Team: ${scope.team.name}` : "Whole Organisation"} staff={person?.fullName} programme={programmeName} teams={figures.teams.length > 0} />
          </>
        }
      />
      {chips.length ? (
        <ul className="filter-chips" aria-label="Active filters">
          {chips.map((chip) => <li key={chip.label}><Link href={chip.href} scroll={false} aria-label={`Remove filter ${chip.label}`}>{chip.label}<X size={14} aria-hidden="true" /></Link></li>)}
        </ul>
      ) : null}

      <TeamMetrics figures={figures} date={figures.day ? range.from : undefined} today={today} link={link} />
      <DataNote figures={figures} />
      <Attention figures={figures} link={link} />
      {figures.teams.length ? (
        <>
          <TeamComparison figures={figures} metric={one(query, "compare")} link={link} />
          <ProgrammeHours figures={figures} link={link} colours={colours} />
          <HoursTrend figures={figures} link={link} programme={programme} today={today} />
        </>
      ) : (
        <>
          {figures.day ? <DayHours input={scope.input} date={range.from} link={link} /> : <HoursTrend figures={figures} link={link} programme={programme} today={today} />}
          <ProgrammeHours figures={figures} link={link} colours={colours} />
        </>
      )}
      <ActivityStatus figures={figures} link={link} />
      <Insights figures={figures} link={link} />
      <FurtherAnalysis figures={figures} link={link} programme={programme} />

      <Layers viewer={viewer} query={query} path={path} scope={scope} figures={figures} colours={colours} />
    </div>
  );
}
