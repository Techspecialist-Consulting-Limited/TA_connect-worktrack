import { currentViewer } from "@/lib/auth/session";
import { XLSX_TYPE } from "@/lib/reporting/excel";
import { analyticsWorkbook } from "@/lib/reporting/excel-analytics";
import { loadScope, matchingRecords } from "@/lib/reporting/scope";
import type { Query } from "@/lib/params";

/** The figures and records on screen, with the same filters, as an Excel file. */
export async function GET(request: Request) {
  const viewer = await currentViewer();
  if (!viewer) return Response.json({ ok: false, message: "Sign in to export." }, { status: 401 });
  if (viewer.role !== "executive") return Response.json({ ok: false, message: "You do not have access to this." }, { status: 403 });
  const query: Query = Object.fromEntries(new URL(request.url).searchParams);
  const scope = await loadScope(query);
  const book = analyticsWorkbook(scope, matchingRecords(scope), viewer.fullName);
  return new Response(new Uint8Array(await book.xlsx.writeBuffer()), {
    headers: {
      "Content-Type": XLSX_TYPE,
      "Content-Disposition": `attachment; filename="WorkTrack_analytics_${scope.range.from}_to_${scope.range.to}.xlsx"`,
      "Cache-Control": "private, no-store",
    },
  });
}
