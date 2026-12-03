"use client";

import { MonthStepper } from "../ui/DatePicker";
import { useAddress } from "../ui/Layer";

/** Moves an open card to another month. */
export function MonthSwitch({ month, thisMonth }: { month: string; thisMonth: string }) {
  const go = useAddress();
  return <MonthStepper month={month} thisMonth={thisMonth} onChange={(next) => go({ month: next })} />;
}
