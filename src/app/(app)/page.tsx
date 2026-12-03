import type { Metadata } from "next";
import { StaffDay } from "@/components/work/StaffDay";
import { requirePage } from "@/lib/auth/session";
import { dayFigures } from "@/lib/calc";
import { getLeavePeriods } from "@/lib/data/leave";
import { getActivities, getProgrammes, getSchedule, recentTitles, withAttachments } from "@/lib/data/records";
import { greeting, isDateKey, lagosHour, lagosToday } from "@/lib/dates";
import { periodOn } from "@/lib/leave";
import { programmeColours } from "@/lib/programme-colours";

export const metadata: Metadata = { title: "My Records" };

export default async function WorkTrackPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const viewer = await requirePage("staff");
  const today = lagosToday();
  const asked = (await searchParams).date ?? "";
  const date = isDateKey(asked) && asked <= today ? asked : today;
  const [records, programmes, titles, schedule, leave] = await Promise.all([
    getActivities({ from: date, to: date, userIds: [viewer.id] }),
    getProgrammes(),
    recentTitles(viewer.id),
    getSchedule(),
    getLeavePeriods([viewer.id]),
  ]);
  const activities = await withAttachments(records);
  const total = activities.reduce((sum, a) => sum + a.durationMinutes, 0);
  return (
    <StaffDay
      key={date}
      greeting={`${greeting(lagosHour())}, ${viewer.fullName.split(" ")[0]}`}
      date={date}
      today={today}
      figures={dayFigures(total, date, schedule, Boolean(periodOn(leave, date)))}
      activities={activities}
      programmes={programmes}
      colours={programmeColours(programmes)}
      titles={titles}
      leave={leave}
      schedule={schedule}
    />
  );
}
