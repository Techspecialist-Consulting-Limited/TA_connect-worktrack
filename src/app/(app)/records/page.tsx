import { CalendarX2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Pager } from "@/components/Pager";
import { FilterBar, FilterDate, FilterSearch, FilterSelect } from "@/components/ui/FilterBar";
import { EmptyState, PageHeader, Panel } from "@/components/ui/Page";
import { RecordsList } from "@/components/work/RecordsList";
import "@/components/work/work.css";
import { requirePage } from "@/lib/auth/session";
import { getActivities, getProgrammes, recentTitles, withAttachments, type RecordFilter } from "@/lib/data/records";
import { isDateKey, lagosToday } from "@/lib/dates";
import { hours, plural } from "@/lib/format";
import { isUuid, one, queryValues, withQuery, type Query } from "@/lib/params";
import { programmeColours } from "@/lib/programme-colours";
import { STATUS_LABELS, STATUSES, type Status } from "@/lib/work-log";

export const metadata: Metadata = { title: "My Records" };
const PAGE_SIZE = 25;

export default async function RecordsPage({ searchParams }: { searchParams: Promise<Query> }) {
  const viewer = await requirePage("staff");
  const query = await searchParams;
  const today = lagosToday();
  const from = isDateKey(one(query, "from")) ? one(query, "from") : "";
  const to = isDateKey(one(query, "to")) ? one(query, "to") : "";
  const programme = isUuid(one(query, "programme")) ? one(query, "programme") : "";
  const status = STATUSES.includes(one(query, "status") as Status) ? (one(query, "status") as Status) : undefined;
  const search = one(query, "q").slice(0, 80);
  const reversed = Boolean(from && to && from > to);
  const filter: RecordFilter = { userIds: [viewer.id], from, to, programmeIds: programme ? [programme] : undefined, status, search };

  const [matches, programmes, titles] = await Promise.all([reversed ? [] : getActivities(filter), getProgrammes(), recentTitles(viewer.id)]);
  const total = matches.length;
  const matched = matches.reduce((sum, a) => sum + a.durationMinutes, 0);
  const page = Math.min(Math.max(1, Number(one(query, "page")) || 1), Math.max(1, Math.ceil(total / PAGE_SIZE)));
  const activities = await withAttachments(matches.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE));
  // A date's total covers all its work, even where a filter or page shows only part of it.
  const dates = [...new Set(activities.map((a) => a.workDate))];
  const whole = dates.length ? await getActivities({ userIds: [viewer.id], from: dates.at(-1), to: dates[0] }) : [];
  const days = dates.map((date) => ({
    date,
    minutes: whole.filter((a) => a.workDate === date).reduce((sum, a) => sum + a.durationMinutes, 0),
    activities: activities.filter((a) => a.workDate === date),
  }));
  const active = [from, to, programme, status, search].filter(Boolean).length;
  const colours = programmeColours(programmes);

  return (
    <div className="page">
      <PageHeader title="My Records" context="Everything you have recorded, newest first." />
      <Panel>
        <FilterBar
          path="/records"
          values={queryValues(query, ["from", "to", "programme", "status", "q"])}
          active={active}
          clear={["from", "to", "programme", "status", "q"]}
          summary={`${plural(total, "activity", "activities")}, ${hours(matched)}${active ? " matching" : " recorded"}`}
        >
          <FilterSearch name="q" label="Search" placeholder="Search title or description" />
          <FilterDate name="from" label="From" today={today} max={to || today} />
          <FilterDate name="to" label="To" today={today} min={from || undefined} />
          <FilterSelect name="programme" label="Programme" all="All programmes" searchable options={programmes.map((p) => ({ value: p.id, label: p.shortName, keywords: p.name, colour: colours[p.id] }))} />
          <FilterSelect name="status" label="Status" all="Any status" options={STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] }))} />
        </FilterBar>
      </Panel>
      {reversed ? (
        <Panel>
          <EmptyState title="The From date is after the To date" icon={<CalendarX2 size={22} />} action={<Link className="btn" href={withQuery("/records", query, { from: null, to: null, page: null })}>Clear both dates</Link>}>
            Choose the dates again.
          </EmptyState>
        </Panel>
      ) : (
        <RecordsList days={days} today={today} programmes={programmes} colours={colours} titles={titles} filtered={active > 0} />
      )}
      <Pager page={page} pageSize={PAGE_SIZE} total={total} href={(n) => withQuery("/records", query, { page: n })} />
    </div>
  );
}
