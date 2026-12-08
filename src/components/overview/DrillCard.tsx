import { CalendarOff, ChevronLeft, ChevronRight, NotebookPen, X } from "lucide-react";
import Link from "next/link";
import { addMonths } from "@/lib/calendar";
import { addDays, longDate } from "@/lib/dates";
import { hours, mediumDate, monthName, plural, shortDate } from "@/lib/format";
import { leaveDays, leaveSpan, periodOn, type LeavePeriod } from "@/lib/leave";
import { one, withQuery, type Query } from "@/lib/params";
import { locationFigures, weekdayFigures, type Input } from "@/lib/reporting/analytics";
import { DETAIL_ORDER, visibleMetrics, type MetricKey } from "@/lib/reporting/metrics";
import { datesFor, drillFor, TABS, weekdayName, type Drill, type Tab } from "@/lib/reporting/person";
import type { Schedule } from "@/lib/schedule";
import { LOCATION_LABELS, STATUS_LABELS, type Activity, type Programme } from "@/lib/work-log";
import { Avatar } from "../Avatar";
import { BarList, ColumnChart, type Column } from "../analytics/Charts";
import { hourAxis } from "../analytics/parts";
import { Layer } from "../ui/Layer";
import { EmptyState, MetricCard, Metrics, Panel } from "../ui/Page";
import { MonthHeat, SplitBar } from "../ui/visuals";
import { ActivityList } from "../work/ActivityList";
import { FocusScroll } from "./FocusScroll";
import { ProgrammeShares, ViewCard, WeekColumns } from "./Previews";

const TAB_LABEL: Record<Tab, string> = { day: "Daily", week: "Weekly", month: "Monthly" };
const PERIOD: Record<Tab, string> = { day: "day", week: "week", month: "month" };

/** What a card can be narrowed to. Each lives in the address, so a narrowed view can be reloaded or shared. */
const FOCUS = ["fp", "fs", "fl", "fw"] as const;
/** How many work entries a week or month shows before the rest are asked for. */
const FIRST = 3;
/** Fewer reported days than this say nothing reliable about a person's pattern of work. */
const PATTERN_DAYS = 10;
const ATTENTION = { blocked: 0, in_progress: 1, completed: 2 } as const;

/** A breakdown that waits behind a small card. */
interface View {
  id: string;
  title: string;
  summary: string;
  preview: React.ReactNode;
  body: React.ReactNode;
}

/**
 * The second layer: one person's day, week or month. A day leads with its figures and its work.
 * A week or month leads with figures and two pictures; the work entries are folded away until
 * asked for. Everything chosen narrows the entries to exactly what was chosen.
 */
export function DrillCard({ person, date, tab, activities, schedule, today, programmes, colours, path, query, close, editHref, leave = [], back, closeAll }: {
  /** The card beneath, for the Back button, and every entry of the stack, for Close All. */
  back?: string;
  closeAll?: string[];
  person: { id: string; fullName: string; jobTitle: string; department: string | null; avatarUrl: string | null };
  date: string;
  tab: Tab;
  /** Everything recorded by the person across the periods that may be shown. */
  activities: Activity[];
  schedule: Schedule;
  today: string;
  programmes: Programme[];
  colours: Record<string, string>;
  path: string;
  query: Query;
  /** The address entries this card adds, removed when it closes. */
  close: string[];
  /** Where the person can change the day, given only to the person whose work it is. */
  editHref?: string;
  /** The person's recorded leave. */
  leave?: LeavePeriod[];
}) {
  const drill = drillFor(activities, tab, date, schedule, today, leaveDays(leave).get(person.id));
  const dates = datesFor(tab, date);
  // Every move closes an open breakdown, so a choice made inside one is seen at once.
  const href = (changes: Record<string, string | null>) => withQuery(path, query, { view: null, ...changes });
  const cleared = { fp: null, fs: null, fl: null, fw: null, all: null };
  const here = (day: string, to: Tab = tab) => href({ day, tab: to, ...cleared });

  // What the card is narrowed to, and the link that toggles each choice.
  const focus = { fp: one(query, "fp"), fs: one(query, "fs"), fl: one(query, "fl"), fw: one(query, "fw") };
  const toggle = (key: (typeof FOCUS)[number], value: string) => href({ [key]: focus[key] === value ? null : value, all: null });
  const narrowed = FOCUS.some((key) => focus[key]);
  const place = (a: Activity) => (a.location ? LOCATION_LABELS[a.location] : "Not specified");
  const matching = drill.activities.filter((a) =>
    (!focus.fp || a.programmeId === focus.fp) && (!focus.fs || a.status === focus.fs) && (!focus.fl || place(a) === focus.fl) && (!focus.fw || weekdayName(a.workDate) === focus.fw));
  const chips = [
    focus.fp ? { key: "fp", text: drill.programmes.find((p) => p.id === focus.fp)?.name ?? "Programme" } : null,
    focus.fs ? { key: "fs", text: STATUS_LABELS[focus.fs as keyof typeof STATUS_LABELS] ?? focus.fs } : null,
    focus.fl ? { key: "fl", text: focus.fl } : null,
    focus.fw ? { key: "fw", text: `${focus.fw}s` } : null,
  ].filter((c): c is { key: (typeof FOCUS)[number]; text: string } => Boolean(c));
  const everything = one(query, "all") === "1";
  // Folded away, a week or month would show these first: blocked, then ongoing, then the latest.
  const first = [...matching].sort((a, b) => ATTENTION[a.status] - ATTENTION[b.status] || b.workDate.localeCompare(a.workDate)).slice(0, FIRST);

  const stepFrom = tab === "day" ? addDays(date, -1) : tab === "week" ? addDays(dates[0], -7) : addMonths(date, -1);
  const stepTo = tab === "day" ? addDays(date, 1) : tab === "week" ? addDays(dates[0], 7) : addMonths(date, 1);
  const canGoOn = (tab === "month" ? `${stepTo.slice(0, 7)}-01` : stepTo) <= today;
  const title = tab === "day" ? longDate(date) : tab === "week" ? `${shortDate(dates[0])} to ${shortDate(dates.at(-1)!)}` : monthName(date.slice(0, 7));

  const day = drill.days[0];
  const onLeaveToday = tab === "day" ? periodOn(leave, date) : undefined;
  const programmeLink = (id: string) => toggle("fp", id);
  const views: View[] = tab === "week"
    ? weekViews({ drill, colours, here, programmeLink, focus: focus.fp })
    : tab === "month"
      ? monthViews({ drill, colours, person, activities, schedule, today, programmes, here, programmeLink, focus: focus.fp, weekdayLink: (name) => toggle("fw", name), placeLink: (name) => toggle("fl", name) })
      : [];
  const open = views.find((v) => v.id === one(query, "view"));

  // A day still open has hours remaining; only a day already over has outstanding hours.
  const metrics = visibleMetrics({
    worked: drill.total.actual,
    remaining: tab === "day" && date === today ? Math.max(day.expected - day.actual, 0) : 0,
    outstanding: drill.total.unreported,
    ongoing: drill.statuses.inProgress,
    blocked: drill.statuses.blocked,
    overtime: drill.total.overtime,
    leave: drill.total.leaveTaken,
  }, DETAIL_ORDER);
  const timeView = views[0]?.id;
  const metricLink = (key: MetricKey) =>
    key === "ongoing" ? toggle("fs", "in_progress") : key === "blocked" ? toggle("fs", "blocked") : timeView ? href({ view: timeView }) : undefined;

  const list = (items: Activity[]) => <ActivityList activities={items} colours={colours} context={tab === "day" ? undefined : Object.fromEntries(items.map((a) => [a.id, shortDate(a.workDate)]))} />;
  const filters = narrowed ? (
    <div className="focus-bar">
      <span className="muted small">Showing {matching.length} of {drill.activities.length}</span>
      {chips.map((c) => (
        <Link key={c.key} className="focus-chip" href={href({ [c.key]: null })} scroll={false} aria-label={`Remove ${c.text}`}>
          {c.text} <X size={13} aria-hidden="true" />
        </Link>
      ))}
      <Link className="focus-clear" href={href(cleared)} scroll={false}>Clear Filters</Link>
    </div>
  ) : null;

  return (
    <>
      <Layer
        close={[...close, ...FOCUS, "view", "all"]}
        back={back}
        closeAll={closeAll}
        size="drill"
        title={title}
        subtitle={`${person.fullName}, ${person.jobTitle}`}
        leading={<Avatar name={person.fullName} url={person.avatarUrl} size={44} />}
        footer={editHref ? <Link className="btn btn-primary" href={editHref}>{onLeaveToday ? "View Leave" : drill.activities.length ? "Edit Work Records" : "Add Activity"}</Link> : undefined}
      >
        <div className="drill-bar">
          <nav className="toggle" aria-label="Period">
            {TABS.map((t) => (
              <Link key={t} href={here(date, t)} scroll={false} aria-current={tab === t ? "true" : undefined}>{TAB_LABEL[t]}</Link>
            ))}
          </nav>
          <span className="drill-step">
            <Link className="btn btn-icon btn-small" href={here(stepFrom)} scroll={false} aria-label={`Previous ${PERIOD[tab]}`}><ChevronLeft size={16} aria-hidden="true" /></Link>
            {canGoOn ? (
              <Link className="btn btn-icon btn-small" href={here(stepTo)} scroll={false} aria-label={`Next ${PERIOD[tab]}`}><ChevronRight size={16} aria-hidden="true" /></Link>
            ) : (
              <button type="button" className="btn btn-icon btn-small" disabled aria-label={`Next ${PERIOD[tab]}`}><ChevronRight size={16} aria-hidden="true" /></button>
            )}
          </span>
        </div>

        {metrics.length && !onLeaveToday ? (
          <Metrics className="metrics-compact">
            {metrics.map((m) => (
              <MetricCard key={m.key} label={m.label} value={m.value} unit={m.unit} tone={m.key === "outstanding" ? "warn" : m.key === "worked" ? "accent" : undefined} href={metricLink(m.key)} />
            ))}
          </Metrics>
        ) : null}

        {views.length ? (
          <section className="views" aria-label="Breakdown">
            {views.map((v) => <ViewCard key={v.id} href={href({ view: v.id })} title={v.title} summary={v.summary}>{v.preview}</ViewCard>)}
          </section>
        ) : null}

        <FocusScroll on={narrowed ? FOCUS.map((key) => focus[key] ?? "").join("|") : ""}>
          <section className="drill-activities" aria-label="Work Entries">
            {filters}
            {onLeaveToday ? (
              <LeaveSummary period={onLeaveToday} schedule={schedule} />
            ) : !drill.activities.length ? (
              <Panel>
                <EmptyState
                  icon={<NotebookPen size={22} />}
                  title={tab !== "day" ? `No work reported this ${PERIOD[tab]}` : !day.expected ? "Non-working day" : date < today ? "Not reported" : "No work reported yet"}
                />
              </Panel>
            ) : !matching.length ? (
              <Panel><EmptyState title="No matching work entries" /></Panel>
            ) : tab === "day" ? (
              <Panel title={`Work Entries (${matching.length})`}>{list(matching)}</Panel>
            ) : (
              <details className="panel entries" open={narrowed || everything || undefined}>
                <summary><ChevronRight size={16} aria-hidden="true" /> Work Entries ({matching.length})</summary>
                {list(narrowed || everything ? matching : first)}
                {!narrowed && !everything && matching.length > FIRST ? <Link className="drill-more" href={href({ all: "1" })} scroll={false}>View All</Link> : null}
              </details>
            )}
          </section>
        </FocusScroll>
      </Layer>

      {open ? (
        <Layer close={["view"]} back={title} closeAll={[...close, ...FOCUS, "all", ...(closeAll ?? [])]} size="card" title={open.title} subtitle={`${title}, ${person.fullName}`}>
          {open.body}
        </Layer>
      ) : null}
    </>
  );
}

function LeaveSummary({ period, schedule }: { period: LeavePeriod; schedule: Schedule }) {
  const span = leaveSpan(period.startDate, period.endDate, schedule);
  return (
    <Panel>
      <div className="leave-summary">
        <span className="pill pill-leave"><CalendarOff size={14} aria-hidden="true" /> On Leave</span>
        <dl>
          <div><dt>Start Date</dt><dd>{mediumDate(period.startDate)}</dd></div>
          <div><dt>End Date</dt><dd>{mediumDate(period.endDate)}</dd></div>
          <div><dt>Leave Duration</dt><dd>{plural(span.workingDays, "working day")}</dd></div>
          <div><dt>Hours Covered</dt><dd>{hours(span.minutes)}</dd></div>
        </dl>
      </div>
    </Panel>
  );
}

const slicesOf = (drill: Drill, colours: Record<string, string>, programmeLink: (id: string) => string, focus: string | undefined) =>
  drill.programmes.map((p) => ({ label: p.name, minutes: p.minutes, colour: colours[p.id] ?? "#7c8091", href: programmeLink(p.id), active: focus === p.id }));

const programmeView = (slices: ReturnType<typeof slicesOf>): View => ({
  id: "programmes",
  title: "Hours Worked by Programme",
  summary: slices.length ? slices.map((s) => `${s.label} ${hours(s.minutes)}`).join(", ") : "No hours reported",
  preview: <ProgrammeShares slices={slices} />,
  body: (
    <div className="view-body">
      <p className="muted small">Select a programme to view its work entries.</p>
      <SplitBar slices={slices} />
    </div>
  ),
});

const reportedText = (drill: Drill) => (drill.daysExpected ? `${drill.daysReported} of ${plural(drill.daysExpected, "working day")}` : "Not Applicable");

function weekViews({ drill, colours, here, programmeLink, focus }: {
  drill: Drill;
  colours: Record<string, string>;
  here: (day: string, to?: Tab) => string;
  programmeLink: (id: string) => string;
  focus: string | undefined;
}): View[] {
  const series = drill.programmes.map((p) => ({ name: p.name, colour: colours[p.id] ?? "#7c8091" }));
  const columns: Column[] = drill.days.map((day) => ({
    key: day.date,
    tick: day.weekday,
    title: shortDate(day.date),
    values: day.state === "missing" || day.state === "future" || day.state === "leave" ? null : drill.programmes.map((p) => drill.byDay.get(day.date)?.get(p.id) ?? 0),
    empty: day.state === "leave" ? "On Leave" : day.state === "future" ? "Upcoming" : "Not Reported",
    standard: day.expected || undefined,
    href: day.upcoming ? undefined : here(day.date, "day"),
  }));
  return [
    {
      id: "days",
      title: "Hours Worked by Day",
      summary: `Days Reported: ${reportedText(drill)}`,
      preview: (
        <>
          <WeekColumns days={drill.days} />
          <span className="view-card-figure">Days Reported <strong className="num">{reportedText(drill)}</strong></span>
        </>
      ),
      body: (
        <div className="view-body">
          <p className="muted small">Select a day to view its work. The line marks the expected day.</p>
          <ColumnChart label="Hours Worked by Day this week" columns={columns} series={series.length ? series : [{ name: "Hours", colour: "var(--accent)" }]} format={hourAxis} axis={hourAxis} unit={60} />
        </div>
      ),
    },
    programmeView(slicesOf(drill, colours, programmeLink, focus)),
  ];
}

function monthViews({ drill, colours, person, activities, schedule, today, programmes, here, programmeLink, focus, weekdayLink, placeLink }: {
  drill: Drill;
  colours: Record<string, string>;
  person: { id: string; fullName: string; department: string | null };
  activities: Activity[];
  schedule: Schedule;
  today: string;
  programmes: Programme[];
  here: (day: string, to?: Tab) => string;
  programmeLink: (id: string) => string;
  focus: string | undefined;
  weekdayLink: (name: string) => string;
  placeLink: (name: string) => string;
}): View[] {
  const range = { from: drill.days[0].date, to: drill.days.at(-1)!.date };
  const input: Input = { people: [{ id: person.id, fullName: person.fullName, department: person.department }], records: activities, programmes, schedule, today };
  const enough = drill.daysReported >= PATTERN_DAYS;
  const weekdays = enough ? weekdayFigures(input, range).filter((d) => d.minutes) : [];
  const longest = Math.max(...weekdays.map((d) => d.average ?? 0), 1);
  const places = enough ? locationFigures(input, range).filter((l) => l.minutes) : [];
  return [
    {
      id: "calendar",
      title: "Days Reported",
      summary: reportedText(drill),
      preview: (
        <>
          <span className="view-card-big num">{drill.daysExpected ? <>{drill.daysReported} of {drill.daysExpected} <small>{drill.daysExpected === 1 ? "working day" : "working days"}</small></> : "Not Applicable"}</span>
          {drill.daysExpected ? <span className="meter"><i style={{ width: `${(drill.daysReported / drill.daysExpected) * 100}%` }} /></span> : null}
        </>
      ),
      body: (
        <div className="view-body">
          <p className="muted small">Select a day to view its work.</p>
          <MonthHeat days={drill.days} blocked={drill.blockedDates} href={(d) => here(d, "day")} />
          {enough ? (
            <details className="patterns">
              <summary><ChevronRight size={16} aria-hidden="true" /> Work Patterns</summary>
              <div className="drill-patterns">
                <div>
                  <h3 className="drill-sub">Average Hours Worked by Weekday</h3>
                  <BarList rows={weekdays.map((d) => ({ key: d.name, label: d.name, share: (d.average ?? 0) / longest, value: <strong>{hours(Math.round(d.average ?? 0))}</strong>, href: weekdayLink(d.name) }))} empty="No hours reported" />
                </div>
                <div>
                  <h3 className="drill-sub">Work Location</h3>
                  <BarList rows={places.map((l) => ({ key: l.name, label: l.name, share: l.share, value: <><strong>{Math.round((l.share ?? 0) * 100)}%</strong> {hours(l.minutes)}</>, href: placeLink(l.name) }))} empty="No work location reported" />
                </div>
              </div>
            </details>
          ) : null}
        </div>
      ),
    },
    programmeView(slicesOf(drill, colours, programmeLink, focus)),
  ];
}
