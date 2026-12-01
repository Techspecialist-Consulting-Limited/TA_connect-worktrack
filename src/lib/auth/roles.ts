export type Role = "staff" | "executive";

export const ROLE_LABELS: Record<Role, string> = { staff: "Staff", executive: "Executive" };

/** Where each role lands after signing in. */
export const HOME: Record<Role, string> = { staff: "/", executive: "/overview" };

export const NAVIGATION: Record<Role, { href: string; label: string }[]> = {
  staff: [
    { href: "/", label: "WorkTrack" },
    { href: "/records", label: "My Records" },
    { href: "/timesheet", label: "Timesheet" },
  ],
  executive: [
    { href: "/overview", label: "Overview" },
    { href: "/analytics", label: "Analytics" },
    { href: "/timesheets", label: "Timesheets" },
  ],
};
