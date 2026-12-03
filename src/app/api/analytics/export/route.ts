import { currentViewer } from "@/lib/auth/session";
import { XLSX_TYPE } from "@/lib/reporting/excel";
import { analyticsWorkbook } from "@/lib/reporting/excel-analytics";
import { readSections } from "@/lib/reporting/report";
import { loadScope, matchingRecords } from "@/lib/reporting/scope";
import type { Query } from "@/lib/params";

/** The report on screen, with the same period, scope and filters, as an Excel file. */
export async function GET(request: Request) {
  const viewer = await currentViewer();
  if (!viewer) return Response.json({ ok: false, message: "Sign in to export." }, { status: 401 });
  if (viewer.role === "staff") return Response.json({ ok: false, message: "You do not have access to this." }, { status: 403 });
  const query: Query = Object.fromEntries(new URL(request.url).searchParams);
  // Access sets the widest scope: a supervisor's export holds their own team only.
  const scope = await loadScope(query, viewer, { period: "month" });
  const scopeName = scope.team ? `Team: ${scope.team.name}` : "Whole Organisation";
  const compareTeams = !scope.teamId && !scope.staffId && scope.teams.length > 1;
  const book = analyticsWorkbook({ scope, records: matchingRecords(scope), sections: readSections(String(query.sections ?? ""), compareTeams), viewer: viewer.fullName, scopeName });
  const name = (scope.team?.name ?? "Organisation").replace(/[^A-Za-z0-9]+/g, "_");
  return new Response(new Uint8Array(await book.xlsx.writeBuffer()), {
    headers: {
      "Content-Type": XLSX_TYPE,
      "Content-Disposition": `attachment; filename="WorkTrack_Report_${name}_${scope.range.from}_to_${scope.range.to}.xlsx"`,
      "Cache-Control": "private, no-store",
    },
  });
}
