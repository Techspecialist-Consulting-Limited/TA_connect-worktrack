"use client";

import { Download, FileSpreadsheet, Printer } from "lucide-react";
import { useRouter } from "next/navigation";
import { MonthStepper } from "../ui/DatePicker";
import { Menu } from "../ui/Menu";
import { Select } from "../ui/Select";

export function TimesheetControls({ path, month, thisMonth, staffId, people, download }: {
  path: string;
  month: string;
  thisMonth: string;
  staffId?: string;
  people?: { id: string; fullName: string }[];
  download?: string;
}) {
  const router = useRouter();
  const go = (next: string, staff = staffId) => router.replace(`${path}?month=${next}${staff && people ? `&staff=${staff}` : ""}`, { scroll: false });
  return (
    <>
      {people && staffId ? (
        <Select
          searchable
          label="Staff member"
          className="sheet-person"
          value={staffId}
          options={[{ value: "", label: "All staff" }, ...people.map((p) => ({ value: p.id, label: p.fullName }))]}
          onChange={(next) => go(month, next)}
        />
      ) : null}
      <MonthStepper month={month} thisMonth={thisMonth} onChange={(next) => go(next)} />
      {download ? (
        <Menu
          label="Export"
          text={<><Download size={16} aria-hidden="true" /> Export</>}
          items={[
            { label: "Export Excel", icon: <FileSpreadsheet size={15} aria-hidden="true" />, onSelect: () => window.location.assign(download) },
            { label: "Print / Save PDF", icon: <Printer size={15} aria-hidden="true" />, onSelect: () => window.print() },
          ]}
        />
      ) : null}
    </>
  );
}
