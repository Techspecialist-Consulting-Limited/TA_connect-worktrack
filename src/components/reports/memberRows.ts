/** A person's figures with what a staff list shows beside them: job title, picture and leave. */
import type { Person } from "@/lib/data/records";
import { plural } from "@/lib/format";
import type { LeavePeriod } from "@/lib/leave";
import type { Schedule } from "@/lib/schedule";
import type { PersonFigures } from "@/lib/reporting/analytics";
import type { Range } from "@/lib/reporting/period";
import type { MemberRow } from "./MemberTable";

export function memberRows(figures: PersonFigures[], people: Person[], leave: LeavePeriod[], schedule: Schedule, range: Range, today: string, href: (id: string) => string): MemberRow[] {
  const byId = new Map(people.map((p) => [p.id, p]));
  const to = range.to < today ? range.to : today;
  return figures.map((p) => {
    const periods = leave.filter((l) => l.userId === p.person.id && l.startDate <= to && l.endDate >= range.from);
    return {
      figures: p,
      jobTitle: byId.get(p.person.id)?.jobTitle ?? "",
      avatarUrl: byId.get(p.person.id)?.avatarUrl ?? null,
      href: href(p.person.id),
      leave: p.leaveDays && periods.length ? { label: `${plural(p.leaveDays, "day")} leave`, periods, schedule, today } : undefined,
    };
  });
}
