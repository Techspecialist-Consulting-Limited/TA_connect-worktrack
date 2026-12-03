export type Role = "staff" | "executive" | "supervisor";

export const ROLE_LABELS: Record<Role, string> = { staff: "Staff", executive: "Executive", supervisor: "Supervisor" };

/** Where each role lands after signing in. */
export const HOME: Record<Role, string> = { staff: "/", executive: "/overview", supervisor: "/overview" };

/** People who see the whole picture: an executive across the organisation, a supervisor in one department. */
export const OVERSEERS: Role[] = ["executive", "supervisor"];

/** The header's menu: two pages for every role. Profile and sign-out are in the account menu. */
const OVERSIGHT = [
  { href: "/overview", label: "Overview" },
  { href: "/analytics", label: "Analytics & Reports" },
];
export const NAVIGATION: Record<Role, { href: string; label: string }[]> = {
  staff: [
    { href: "/", label: "My Records" },
    { href: "/timesheet", label: "Timesheet" },
  ],
  executive: OVERSIGHT,
  supervisor: OVERSIGHT,
};
