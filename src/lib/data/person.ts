import "server-only";
import { addDays } from "../dates";
import { weekOf } from "../reporting/person";
import { monthDates } from "../reporting/timesheet";
import type { Activity } from "../work-log";
import { getActivities, withAttachments } from "./records";

/**
 * One person's records for what the cards may show: the month, and the week and month of a
 * chosen day, which can fall in another month.
 */
export async function personRecords(userId: string, month: string, day?: string): Promise<Activity[]> {
  const edges = [`${month}-01`, monthDates(month).at(-1)!];
  if (day) {
    const week = weekOf(day);
    edges.push(`${day.slice(0, 7)}-01`, monthDates(day.slice(0, 7)).at(-1)!, week[0], week.at(-1)!);
  }
  edges.sort();
  return withAttachments(await getActivities({ userIds: [userId], from: addDays(edges[0], 0), to: edges.at(-1) }));
}
