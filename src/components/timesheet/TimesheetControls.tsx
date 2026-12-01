"use client";

import { Download, Printer } from "lucide-react";
import { useRouter } from "next/navigation";
import { MonthStepper } from "../ui/DatePicker";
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
        <>
          <button type="button" className="btn" onClick={() => window.print()}><Printer size={16} aria-hidden="true" /> Print or save PDF</button>
          <a className="btn btn-primary" href={download}><Download size={16} aria-hidden="true" /> Download Excel</a>
        </>
      ) : null}
    </>
  );
}
