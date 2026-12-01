"use client";

import { useRouter } from "next/navigation";
import { withQuery, type Query } from "@/lib/params";
import { DayStepper } from "../ui/DatePicker";
import { Modal } from "../ui/Modal";

export function OverviewDate({ date, today, query }: { date: string; today: string; query: Query }) {
  const router = useRouter();
  return <DayStepper date={date} today={today} onChange={(next) => router.replace(withQuery("/overview", query, { date: next === today ? null : next, staff: null }), { scroll: false })} />;
}

/** One person's day, opened beside the overview. The list, its filters and its place stay as they were. */
export function PersonDrawer({ name, role, leading, date, today, query, footer, children }: {
  name: string;
  role: string;
  leading: React.ReactNode;
  date: string;
  today: string;
  query: Query;
  footer: React.ReactNode;
  children: React.ReactNode;
}) {
  const router = useRouter();
  return (
    <Modal size="drawer" title={name} subtitle={role} leading={leading} footer={footer} onClose={() => router.replace(withQuery("/overview", query, { staff: null }), { scroll: false })}>
      <div className="drawer-date">
        <DayStepper date={date} today={today} onChange={(next) => router.replace(withQuery("/overview", query, { date: next === today ? null : next }), { scroll: false })} />
      </div>
      {children}
    </Modal>
  );
}
