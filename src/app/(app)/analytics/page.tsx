import type { Metadata } from "next";
import "@/components/overview/overview-people.css";
import "@/components/overview/overview.css";
import "@/components/analytics/analytics.css";
import "@/components/work/work.css";
import { Layers, LAYER_KEYS, scopeParams } from "@/components/reports/Layers";
import { PeriodControl } from "@/components/reports/PeriodControl";
import { ReportCards, ReportInsights, ReportMetrics, TeamComparison } from "@/components/reports/Report";
import { ReportExport } from "@/components/reports/ReportExport";
import { ReportFilters } from "@/components/reports/ReportFilters";
import { PageHeader } from "@/components/ui/Page";
import { OVERSEERS } from "@/lib/auth/roles";
import { requirePage } from "@/lib/auth/session";
import { one, withQuery, type Query } from "@/lib/params";
import { programmeColours } from "@/lib/programme-colours";
import { reportFigures } from "@/lib/reporting/report";
import { loadScope } from "@/lib/reporting/scope";
import { isComparison, type Comparison } from "@/lib/reporting/teams";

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
  const asked = one(query, "compare");
  const compare: Comparison = isComparison(asked) ? asked : "hours";
  const programme = Boolean(scope.programmeId);

  const person = scope.staff.find((p) => p.id === scope.staffId);
  const programmeName = scope.programmes.find((p) => p.id === scope.programmeId)?.name;
  const where = supervising ? (scope.team?.name ?? viewer.department ?? "Your Team") : scope.team ? scope.team.name : "All Teams";

  return (
    <div className="page page-analytics">
      <PageHeader
        title="Analytics & Reports"
        context={<><strong>{scope.label}</strong>. {where}{person ? `. ${person.fullName}` : ""}{programmeName ? `. ${programmeName}` : ""}</>}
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

      <ReportMetrics figures={figures} link={link} includesToday={range.from <= today && range.to >= today} programme={programme} />
      <ReportInsights figures={figures} link={link} title="Requires Attention" />
      <ReportCards figures={figures} link={link} colours={colours} programme={programme} comparison={figures.teams.length ? <TeamComparison figures={figures} metric={compare} link={link} /> : null} />

      <Layers viewer={viewer} query={query} path={path} scope={scope} figures={figures} colours={colours} />
    </div>
  );
}
