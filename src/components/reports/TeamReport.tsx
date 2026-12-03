import { Users } from "lucide-react";
import type { Person } from "@/lib/data/records";
import type { ReportFigures } from "@/lib/reporting/report";
import type { Input } from "@/lib/reporting/analytics";
import type { Period, Range } from "@/lib/reporting/period";
import type { Team } from "@/lib/reporting/teams";
import { Layer } from "../ui/Layer";
import { People } from "./People";
import { PeriodControl } from "./PeriodControl";
import { ReportCards, ReportInsights, ReportMetrics, type LinkTo } from "./Report";
import { ReportExport } from "./ReportExport";

/** Windows that may lie over the team report, closed when its period changes. */
export const OVER_REPORT = ["show", "detail", "person", "month", "day", "tab", "attention", "fp", "fs", "fl", "fw", "all", "view"];

/**
 * One team's report in a large window, for an executive: the same figures and cards as the
 * supervisor's own Analytics & Reports page, then the team's members. Anything in it opens
 * over it and returns to it.
 */
export function TeamReport({ team, members, figures, input, period, anchor, range, label, today, colours, link, exportParams, showMembers }: {
  /** Whether the shared card shows the members rather than their contributions. */
  showMembers: boolean;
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
}) {
  return (
    <Layer
      close={["report", ...OVER_REPORT]}
      size="team"
      title={team.name}
      subtitle={`Supervisor: ${team.supervisor?.fullName ?? "Not assigned"}. Team Members: ${members.length}. ${label}`}
      leading={<span className="team-mark team-mark-large" aria-hidden="true"><Users size={20} /></span>}
      footer={<ReportExport label="Export Team Report" primary params={exportParams} period={label} scope={`Team: ${team.name}`} teams={false} />}
    >
      <div className="report-bar">
        <PeriodControl period={period} anchor={anchor} today={today} range={range} reset={OVER_REPORT} />
      </div>
      <ReportMetrics figures={figures} link={link} includesToday={range.from <= today && range.to >= today} programme={false} />
      <ReportInsights figures={figures} link={link} title="Requires Attention" />
      <ReportCards
        figures={figures}
        link={link}
        colours={colours}
        programme={false}
        members={{ showing: showMembers, content: <People people={members} input={input} period={period} range={range} today={today} colours={colours} href={(id) => link({ person: id })} search="" status="" showTeam={false} /> }}
      />
    </Layer>
  );
}
