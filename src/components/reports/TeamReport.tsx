import { Users } from "lucide-react";
import Link from "next/link";
import type { Person } from "@/lib/data/records";
import { plural } from "@/lib/format";
import type { LeavePeriod } from "@/lib/leave";
import type { ReportFigures } from "@/lib/reporting/report";
import type { Input } from "@/lib/reporting/analytics";
import type { Period, Range } from "@/lib/reporting/period";
import type { Team } from "@/lib/reporting/teams";
import { Layer } from "../ui/Layer";
import { memberRows } from "./memberRows";
import { MemberTable } from "./MemberTable";
import { People } from "./People";
import { PeriodControl } from "./PeriodControl";
import { Attention, DataNote, HoursTrend, ProgrammeHours, type LinkTo } from "./Report";
import { ReportExport } from "./ReportExport";
import { TeamMetrics } from "./TeamMetrics";

/** Windows that may lie over the team summary, closed when its period changes. */
export const OVER_REPORT = ["detail", "person", "month", "day", "tab", "fp", "fs", "fl", "fw", "all", "view"];

/** How many members a long period lists before "View All". */
const PREVIEW = 5;

/**
 * One team in a window, for an executive: the essentials first, from the same figures as the
 * supervisor's own pages. Anything in it opens over it and returns to it.
 */
export function TeamReport({ team, members, figures, input, period, anchor, range, label, today, colours, link, exportParams, leave, programmeName }: {
  team: Team;
  members: Person[];
  figures: ReportFigures;
  input: Input;
  period: Period;
  anchor: string;
  range: Range;
  label: string;
  today: string;
  colours: Record<string, string>;
  link: LinkTo;
  exportParams: Record<string, string>;
  leave: LeavePeriod[];
  programmeName?: string;
}) {
  const programme = Boolean(input.programmeId);
  const rows = memberRows(figures.people, members, leave, input.schedule, range, today, (id) => link({ person: id }));
  // Those with most outstanding come first in the preview; the full list is in name order.
  const preview = [...rows].sort((a, b) => b.figures.unreported - a.figures.unreported).slice(0, PREVIEW);
  return (
    <Layer
      close={["report", ...OVER_REPORT]}
      size="team"
      title={team.name}
      subtitle={`Supervisor: ${team.supervisor?.fullName ?? "Not assigned"} · ${plural(members.length, "team member")}${programmeName ? ` · ${programmeName}` : ""}`}
      leading={<span className="team-mark team-mark-large" aria-hidden="true"><Users size={20} /></span>}
      footer={<ReportExport label="Export Team Report" primary params={exportParams} period={label} scope={`Team: ${team.name}`} programme={programmeName} teams={false} />}
    >
      <div className="report-bar">
        <PeriodControl period={period} anchor={anchor} today={today} range={range} reset={OVER_REPORT} />
      </div>
      <TeamMetrics figures={figures} date={figures.day ? range.from : undefined} today={today} link={link} />
      <DataNote figures={figures} />
      <Attention figures={figures} link={link} />
      {figures.day ? (
        <section className="panel overview-panel">
          <div className="panel-head"><h2>Team Members</h2></div>
          <People people={members} input={input} period="day" range={range} today={today} colours={colours} href={(id) => link({ person: id })} search="" status="" showTeam={false} leave={leave} />
        </section>
      ) : (
        <>
          <ProgrammeHours figures={figures} link={link} colours={colours} />
          <HoursTrend figures={figures} link={link} programme={programme} today={today} />
          <details className="panel members-fold">
            <summary><h2>Team Members</h2><span className="muted">{members.length}</span></summary>
            <MemberTable rows={preview} programme={programme} />
            {rows.length > PREVIEW ? <p className="fold-more"><Link className="card-link" href={link({ detail: "staff" })} scroll={false}>View All {rows.length}</Link></p> : null}
          </details>
        </>
      )}
    </Layer>
  );
}
