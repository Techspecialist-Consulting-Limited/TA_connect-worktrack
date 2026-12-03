import { ChevronLeft, ChevronRight, NotebookPen, X } from "lucide-react";
import Link from "next/link";
import { addMonths } from "@/lib/calendar";
import { addDays, longDate } from "@/lib/dates";
import { hours, hoursValue, monthName, plural, shortDate } from "@/lib/format";
import { one, withQuery, type Query } from "@/lib/params";
import { weekdayFigures, locationFigures, type Input } from "@/lib/reporting/analytics";
import { datesFor, drillFor, TABS, weekdayName, type Drill, type Tab } from "@/lib/reporting/person";
import type { Schedule } from "@/lib/schedule";
import { leaveDays, type LeavePeriod } from "@/lib/leave";
import { LOCATION_LABELS, STATUS_LABELS, type Activity, type Programme } from "@/lib/work-log";
import { Avatar } from "../Avatar";
import { BarList, ColumnChart, type Column } from "../analytics/Charts";
import { hourAxis } from "../analytics/parts";
import { Layer } from "../ui/Layer";
import { EmptyState, Panel } from "../ui/Page";
import { ActivityList } from "../work/ActivityList";
import { MonthHeat, SplitBar } from "../ui/visuals";
import { FocusScroll } from "./FocusScroll";
import { MiniColumns, MiniDots, MiniSplit, ViewCard } from "./Previews";
import { Ticker } from "./Ticker";

const TAB_LABEL: Record<Tab, string> = { day: "Daily", week: "Weekly", month: "Monthly" };
const PERIOD: Record<Tab, string> = { day: "day", week: "week", month: "month" };

/** What a card can be narrowed to. Each lives in the address, so a narrowed view can be reloaded or shared. */
const FOCUS = ["fp", "fs", "fl", "fw"] as const;
/** How many activities a week or month shows before the rest is asked for. */
const FIRST = 6;

/** A chart that waits behind a small card: what it says in brief, its picture, and the chart itself. */
interface View {
  id: string;
  title: string;
  lines: string[];
  mini: React.ReactNode;
  body: React.ReactNode;
}

/**
 * The second layer: one person's day, week or month. It opens with the hours and a few plain
 * facts, then the activities. Charts wait below as small cards that open over this one, and
 * everything shown can be chosen: the activities narrow to exactly what was chosen.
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
  /** Where the person can change the day, shown only to them. */
  editHref?: string;
  /** The person's recorded leave. */
  leave?: LeavePeriod[];
}) {
  const drill = drillFor(activities, tab, date, schedule, today, leaveDays(leave).get(person.id));
  const dates = datesFor(tab, date);
  // Every move closes an open chart, so a choice made inside one is seen at once.
  const href = (changes: Record<string, string | null>) => withQuery(path, query, { view: null, ...changes });
  const cleared = { fp: null, fs: null, fl: null, fw: null, all: null };
  const here = (day: string, to: Tab = tab) => href({ day, tab: to, ...cleared });

  // What the card is narrowed to, and the link that toggles each choice.
  const focus = { fp: one(query, "fp"), fs: one(query, "fs"), fl: one(query, "fl"), fw: one(query, "fw") };
  const toggle = (key: (typeof FOCUS)[number], value: string) => href({ [key]: focus[key] === value ? null : value, all: null });
  const narrowed = FOCUS.some((key) => focus[key]);
  const place = (a: Activity) => (a.location ? LOCATION_LABELS[a.location] : "Not specified");
  const shown = drill.activities.filter((a) =>
    (!focus.fp || a.programmeId === focus.fp) && (!focus.fs || a.status === focus.fs) && (!focus.fl || place(a) === focus.fl) && (!focus.fw || weekdayName(a.workDate) === focus.fw));
  const chips = [
    focus.fp ? { key: "fp", text: drill.programmes.find((p) => p.id === focus.fp)?.name ?? "Programme" } : null,
    focus.fs ? { key: "fs", text: STATUS_LABELS[focus.fs as keyof typeof STATUS_LABELS] ?? focus.fs } : null,
    focus.fl ? { key: "fl", text: focus.fl } : null,
    focus.fw ? { key: "fw", text: `${focus.fw}s` } : null,
  ].filter((c): c is { key: (typeof FOCUS)[number]; text: string } => Boolean(c));

  const stepFrom = tab === "day" ? addDays(date, -1) : tab === "week" ? addDays(dates[0], -7) : addMonths(date, -1);
  const stepTo = tab === "day" ? addDays(date, 1) : tab === "week" ? addDays(dates[0], 7) : addMonths(date, 1);
  const stepToStarts = tab === "month" ? `${stepTo.slice(0, 7)}-01` : stepTo;
  const canGoOn = stepToStarts <= today;
  const title = tab === "day" ? longDate(date) : tab === "week" ? `${shortDate(dates[0])} to ${shortDate(dates.at(-1)!)}` : monthName(date.slice(0, 7));
  const programmeLink = (id: string) => toggle("fp", id);
  const { completed, inProgress } = drill.statuses;
  const headlineLink = (to: NonNullable<Drill["headlines"][number]["to"]>) =>
    to.day ? here(to.day, "day") : href({ ...(to.programme ? { fp: to.programme } : {}), ...(to.status ? { fs: to.status } : {}) });
  const day = drill.days[0];
  const over = drill.total.overtime > 0;
  const gapClass = tab === "day" && day.leave ? "fact-leave" : over ? "fact-over" : drill.total.unreported > 0 ? "fact-gap" : "fact-clear";
  const totalNote: React.ReactNode = tab === "day"
    ? (day.leave ? "On Leave" : day.expected ? `Scheduled: ${hours(day.expected)}` : "Not a working day")
    : drill.total.expected
      ? <>Scheduled: {hours(drill.total.expected)}<br />Reporting Coverage: {drill.daysReported} of {drill.daysExpected} days</>
      : `No scheduled hours this ${PERIOD[tab]} yet`;
  const dayOnLeave = tab === "day" && day.leave > 0;
  const gapNote: React.ReactNode = dayOnLeave ? "Scheduled hours covered by leave" : tab === "day" && !day.expected ? "Not a working day"
    : over ? "Beyond the scheduled hours"
    : drill.total.unreported > 0
      ? <>Scheduled hours without a work report{tab !== "day" && drill.missingDates.length ? <><br />{plural(drill.missingDates.length, "day")} with no work report</> : null}</>
      : "All scheduled hours reported";
  const gapBox = (
    <>
      <dt>{dayOnLeave ? "Leave Hours" : over ? "Overtime Hours" : "Outstanding Hours"}</dt>
      <dd className="num">{hoursValue(dayOnLeave ? day.leave : over ? drill.total.overtime : drill.total.unreported)}<small>h</small></dd>
      <dd className="fact-sub">{gapNote}</dd>
    </>
  );
  // A gap in the hours leads to the first day without a report.
  const gapLink = tab !== "day" && !over && drill.missingDates.length ? here(drill.missingDates[0], "day") : null;

  const views: View[] = tab === "week"
    ? weekViews({ drill, colours, here, programmeLink, focus: focus.fp })
    : tab === "month"
      ? monthViews({ drill, colours, person, activities, schedule, today, programmes, here, programmeLink, focus: focus.fp, weekdayLink: (name) => toggle("fw", name), placeLink: (name) => toggle("fl", name) })
      : [];
  const open = views.find((v) => v.id === one(query, "view"));
  const everything = one(query, "all") === "1";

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
        footer={editHref ? <Link className="btn btn-primary" href={editHref}>{day.leave && tab === "day" ? "View Leave" : drill.activities.length ? "Edit Work Records" : "Add Work Record"}</Link> : undefined}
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

        <Ticker items={drill.headlines.map((line) => ({ label: line.label, text: line.text, href: line.to ? headlineLink(line.to) : undefined }))} />
        <dl className="facts facts-day" aria-label={`${TAB_LABEL[tab]} Work Summary`}>
          <div className="fact fact-hours">
            <dt>Hours Worked</dt>
            <dd className="num">{hoursValue(drill.total.actual)}<small>h</small></dd>
            <dd className="fact-sub">{totalNote}</dd>
          </div>
          {([["completed", "Completed Work Entries", completed], ["in_progress", "Ongoing Work Entries", inProgress]] as const).map(([status, label, count]) => (
            <Link key={status} className={`fact fact-${status}`} href={toggle("fs", status)} scroll={false} aria-current={focus.fs === status ? "true" : undefined} aria-disabled={count === 0 ? "true" : undefined}>
              <dt>{label}</dt>
              <dd className="num">{count}</dd>
              <dd className="fact-sub">{count ? "Select to view" : "None"}</dd>
            </Link>
          ))}
          {gapLink ? (
            <Link className={`fact ${gapClass}`} href={gapLink} scroll={false}>{gapBox}</Link>
          ) : (
            <div className={`fact ${gapClass}`}>{gapBox}</div>
          )}
        </dl>

        <FocusScroll on={narrowed ? FOCUS.map((key) => focus[key] ?? "").join("|") : ""}>
          <section className="drill-activities" aria-label="Work Entries">
            {narrowed ? (
              <div className="focus-bar">
                <span className="muted small">Showing {shown.length} of {plural(drill.activities.length, "work entry", "work entries")}</span>
                {chips.map((c) => (
                  <Link key={c.key} className="focus-chip" href={href({ [c.key]: null })} scroll={false} aria-label={`Remove ${c.text}`}>
                    {c.text} <X size={13} aria-hidden="true" />
                  </Link>
                ))}
                <Link className="focus-clear" href={href(cleared)} scroll={false}>Clear Filters</Link>
              </div>
            ) : null}
            <Detail
              drill={drill}
              shown={narrowed || everything || tab === "day" ? shown : shown.slice(0, FIRST)}
              total={shown.length}
              colours={colours}
              narrowed={narrowed}
              more={!narrowed && !everything && tab !== "day" && shown.length > FIRST ? href({ all: "1" }) : null}
            />
          </section>
        </FocusScroll>

        {views.length ? (
          <section className="views" aria-label="Management Insights">
            {views.map((v) => (
              <ViewCard key={v.id} href={href({ view: v.id })} title={v.title} lines={v.lines}>{v.mini}</ViewCard>
            ))}
          </section>
        ) : null}
      </Layer>

      {open ? (
        <Layer close={["view"]} back={title} closeAll={[...close, ...FOCUS, "all", ...(closeAll ?? [])]} size="card" title={open.title} subtitle={`${title}, ${person.fullName}`}>
          {open.body}
        </Layer>
      ) : null}
    </>
  );
}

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
    empty: day.state === "leave" ? "On Leave" : day.state === "future" ? "Upcoming" : "No Work Report",
    standard: day.expected || undefined,
    href: day.upcoming ? undefined : here(day.date, "day"),
  }));
  const longest = [...drill.days].sort((a, b) => b.actual - a.actual)[0];
  const slices = drill.programmes.map((p) => ({ label: p.name, minutes: p.minutes, colour: colours[p.id] ?? "#7c8091", href: programmeLink(p.id), active: focus === p.id }));
  const top = drill.programmes[0];
  return [
    {
      id: "days",
      title: "Daily Work Hours",
      lines: [longest?.actual ? `Highest Daily Hours: ${longest.weekday}, ${hours(longest.actual)}` : "No hours reported yet", `Reporting Coverage: ${drill.daysReported} of ${drill.daysExpected} days`],
      mini: <MiniColumns values={drill.days.map((d) => d.actual)} standard={Math.max(...drill.days.map((d) => d.expected), 0)} />,
      body: drill.total.actual || drill.missingDates.length ? (
        <div className="view-body">
          <p className="muted small">Select a day to view its work. The line marks the scheduled day.</p>
          <ColumnChart label="Daily Work Hours this week" columns={columns} series={series.length ? series : [{ name: "Hours", colour: "var(--accent)" }]} format={hourAxis} axis={hourAxis} unit={60} />
        </div>
      ) : <EmptyState title="No work reported this week" />,
    },
    {
      id: "programmes",
      title: "Programme Allocation",
      lines: top ? [`Top Programme: ${top.name}, ${Math.round((top.minutes / Math.max(drill.total.actual, 1)) * 100)}%`, `Programmes Supported: ${drill.programmes.length}`] : ["No hours reported yet"],
      mini: <MiniSplit slices={slices} />,
      body: (
        <div className="view-body">
          <p className="muted small">Select a programme to view its activities.</p>
          <SplitBar slices={slices} />
        </div>
      ),
    },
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
  const weekdays = weekdayFigures(input, range).filter((d) => d.minutes);
  const longest = Math.max(...weekdays.map((d) => d.average ?? 0), 1);
  const longestDay = [...weekdays].sort((a, b) => (b.average ?? 0) - (a.average ?? 0))[0];
  const places = locationFigures(input, range).filter((l) => l.minutes);
  const topPlace = [...places].sort((a, b) => b.minutes - a.minutes)[0];
  const slices = drill.programmes.map((p) => ({ label: p.name, minutes: p.minutes, colour: colours[p.id] ?? "#7c8091", href: programmeLink(p.id), active: focus === p.id }));
  const top = drill.programmes[0];
  const short = drill.days.filter((d) => d.state === "recorded" && d.expected > 0 && d.actual < d.expected).length;
  return [
    {
      id: "calendar",
      title: "Reporting Calendar",
      lines: [`Reporting Coverage: ${drill.daysReported} of ${drill.daysExpected} days`, `Below Scheduled Hours: ${plural(short, "day")}`],
      mini: <MiniDots days={drill.days} />,
      body: (
        <div className="view-body">
          <p className="muted small">Select a day to view its work.</p>
          <MonthHeat days={drill.days} blocked={drill.blockedDates} href={(d) => here(d, "day")} />
        </div>
      ),
    },
    {
      id: "programmes",
      title: "Programme Allocation",
      lines: top ? [`Top Programme: ${top.name}, ${Math.round((top.minutes / Math.max(drill.total.actual, 1)) * 100)}%`, `Programmes Supported: ${drill.programmes.length}`] : ["No hours reported yet"],
      mini: <MiniSplit slices={slices} />,
      body: (
        <div className="view-body">
          <p className="muted small">Select a programme to view its activities.</p>
          <SplitBar slices={slices} />
        </div>
      ),
    },
    {
      id: "patterns",
      title: "Work Patterns",
      lines: [longestDay ? `Highest Average: ${longestDay.name}, ${hours(Math.round(longestDay.average ?? 0))}` : "No hours reported", topPlace ? `Main Work Location: ${topPlace.name}, ${Math.round((topPlace.share ?? 0) * 100)}%` : "No work location reported"],
      mini: <MiniColumns values={weekdays.map((d) => d.average ?? 0)} />,
      body: (
        <div className="view-body drill-patterns">
          <div>
            <h3 className="drill-sub">Average Daily Hours by Weekday</h3>
            <BarList rows={weekdays.map((d) => ({ key: d.name, label: d.name, share: (d.average ?? 0) / longest, value: <strong>{hours(Math.round(d.average ?? 0))}</strong>, href: weekdayLink(d.name) }))} empty="No hours reported" />
          </div>
          <div>
            <h3 className="drill-sub">Work Location</h3>
            <BarList rows={places.map((l) => ({ key: l.name, label: l.name, share: l.share, value: <><strong>{Math.round((l.share ?? 0) * 100)}%</strong> {hours(l.minutes)}</>, href: placeLink(l.name) }))} empty="No work location reported" />
          </div>
        </div>
      ),
    },
  ];
}

function Detail({ drill, shown, total, colours, narrowed, more }: { drill: Drill; shown: Activity[]; total: number; colours: Record<string, string>; narrowed: boolean; more: string | null }) {
  if (!drill.activities.length) {
    return drill.tab === "day" ? <Panel><EmptyState icon={<NotebookPen size={22} />} title="No work reported" /></Panel> : null;
  }
  if (!shown.length) return <Panel><EmptyState title="No matching work entries" /></Panel>;
  return (
    <Panel title="Work Entries" note={narrowed ? undefined : plural(total, "work entry", "work entries")}>
      <ActivityList activities={shown} colours={colours} />
      {more ? <Link className="drill-more" href={more} scroll={false}>Show All {total} Work Entries</Link> : null}
    </Panel>
  );
}
