import { CalendarX2, Download, SearchX } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import "@/components/analytics/analytics.css";
import { ForecastView } from "@/components/analytics/ForecastView";
import { OverviewView } from "@/components/analytics/OverviewView";
import { ProgrammesView } from "@/components/analytics/ProgrammesView";
import { RecordsTable } from "@/components/analytics/RecordsTable";
import { StaffView } from "@/components/analytics/StaffView";
import { TimeView } from "@/components/analytics/TimeView";
import "@/components/executive/executive.css";
import { FilterBar, FilterDate, FilterSearch, FilterSelect } from "@/components/ui/FilterBar";
import { EmptyState, PageHeader, Panel } from "@/components/ui/Page";
import "@/components/work/work.css";
import { requirePage } from "@/lib/auth/session";
import { withAttachments } from "@/lib/data/records";
import { mediumDate } from "@/lib/format";
import { one, queryValues, withQuery, type Query } from "@/lib/params";
import { programmeColours } from "@/lib/programme-colours";
import { PRESET_LABELS, PRESETS } from "@/lib/reporting/period";
import { loadScope, matchingRecords, VIEWS } from "@/lib/reporting/scope";
import { STATUS_LABELS, STATUSES } from "@/lib/work-log";

export const metadata: Metadata = { title: "Analytics" };
const PAGE_SIZE = 40;
const VIEW_LABELS = { overview: "Overview", staff: "Staff", programmes: "Programmes", time: "Time", forecasts: "Forecasts", records: "Records" };

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<Query> }) {
  await requirePage("executive");
  const query = await searchParams;
  const scope = await loadScope(query);
  const { view, preset, range, earlier, today } = scope;
  // A change of filter or view starts again at the first page.
  const link = (changes: Record<string, string | number | null>) => withQuery("/analytics", query, { page: null, ...changes });
  const grain = (["day", "week", "month"] as const).find((g) => g === one(query, "by"));
  const colours = programmeColours(scope.programmes);
  // A From date after the To date is pointed out rather than quietly replaced.
  const reversed = preset === "custom" && one(query, "from") > one(query, "to") && Boolean(one(query, "to"));
  const narrowed = [scope.staffId, scope.programmeId, scope.departmentId, view === "records" ? scope.status : "", view === "records" ? scope.search : ""].filter(Boolean).length;
  const dated = view !== "forecasts";

  let records = null;
  if (view === "records") {
    const all = matchingRecords(scope);
    const page = Math.min(Math.max(1, Number(one(query, "page")) || 1), Math.max(1, Math.ceil(all.length / PAGE_SIZE)));
    const shown = await withAttachments(all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE));
    records = { all, page, shown, minutes: all.reduce((sum, r) => sum + r.durationMinutes, 0) };
  }

  return (
    <div className="page page-analytics">
      <PageHeader
        title="Analytics"
        context={
          dated ? (
            <><strong>{mediumDate(range.from)} to {mediumDate(range.to)}</strong>, compared with {mediumDate(earlier.from)} to {mediumDate(earlier.to)}</>
          ) : "Forecasts use the current month and recent weeks, whatever period is chosen."
        }
        actions={<a className="btn" href={withQuery("/api/analytics/export", query, { page: null })}><Download size={16} aria-hidden="true" /> Export to Excel</a>}
      />

      <nav className="tabs" aria-label="Analytics sections">
        {VIEWS.map((v) => (
          <Link key={v} href={link({ view: v === "overview" ? null : v, status: null, q: null, sort: null, dir: null })} aria-current={view === v ? "page" : undefined} scroll={false}>{VIEW_LABELS[v]}</Link>
        ))}
      </nav>

      <Panel>
        <FilterBar
          path="/analytics"
          values={queryValues(query, ["view", "range", "from", "to", "staff", "programme", "department", "status", "q", "by"])}
          active={narrowed}
          clear={["staff", "programme", "department", "status", "q"]}
        >
          {dated ? <FilterSelect name="range" label="Period" fallback={preset} options={PRESETS.map((p) => ({ value: p, label: PRESET_LABELS[p] }))} /> : null}
          {dated && preset === "custom" ? (
            <>
              <FilterDate name="from" label="From" today={today} fallback={range.from} max={one(query, "to") || today} />
              <FilterDate name="to" label="To" today={today} fallback={range.to} min={one(query, "from") || undefined} />
            </>
          ) : null}
          <FilterSelect name="staff" label="Staff" all="All staff" searchable options={scope.staff.map((p) => ({ value: p.id, label: p.fullName }))} />
          <FilterSelect name="programme" label="Programme" all="All programmes" searchable options={scope.programmes.map((p) => ({ value: p.id, label: p.shortName, keywords: p.name, colour: colours[p.id] }))} />
          <FilterSelect name="department" label="Department" all="All departments" options={scope.departments.map((d) => ({ value: d.id, label: d.name }))} />
          {view === "records" ? (
            <>
              <FilterSelect name="status" label="Status" all="Any status" options={STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] }))} />
              <FilterSearch name="q" label="Search" placeholder="Title, description, blocker or outcome" />
            </>
          ) : null}
        </FilterBar>
      </Panel>

      {reversed ? (
        <Panel>
          <EmptyState title="The From date is after the To date" icon={<CalendarX2 size={22} />} action={<Link className="btn" href={link({ from: null, to: null })}>Clear both dates</Link>}>
            Choose the dates again.
          </EmptyState>
        </Panel>
      ) : !scope.input.people.length ? (
        <Panel><EmptyState title="No staff match these filters" icon={<SearchX size={22} />} action={<Link className="btn" href={link({ staff: null, programme: null, department: null })}>Reset filters</Link>} /></Panel>
      ) : view === "overview" ? (
        <OverviewView scope={scope} link={link} grain={grain} />
      ) : view === "staff" ? (
        <StaffView scope={scope} link={link} sort={one(query, "sort")} descending={one(query, "dir") === "desc" || (!one(query, "dir") && Boolean(one(query, "sort")) && one(query, "sort") !== "name")} />
      ) : view === "programmes" ? (
        <ProgrammesView scope={scope} link={link} />
      ) : view === "time" ? (
        <TimeView scope={scope} link={link} grain={grain} />
      ) : view === "forecasts" ? (
        <ForecastView scope={scope} link={link} />
      ) : records ? (
        <RecordsTable
          records={records.shown}
          names={new Map(scope.staff.map((p) => [p.id, p.fullName]))}
          colours={colours}
          page={records.page}
          pageSize={PAGE_SIZE}
          total={records.all.length}
          minutes={records.minutes}
          pageHref={(n) => withQuery("/analytics", query, { page: n })}
        />
      ) : null}
    </div>
  );
}
