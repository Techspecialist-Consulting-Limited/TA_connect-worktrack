"use client";

import { Printer, X } from "lucide-react";
import { useEffect } from "react";

/** Opens the print dialog once the report has drawn, so it can be saved as a PDF. */
export function PrintActions() {
  useEffect(() => {
    const timer = setTimeout(() => window.print(), 600);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div className="print-actions no-print">
      <button type="button" className="btn btn-primary" onClick={() => window.print()}><Printer size={16} aria-hidden="true" /> Save as PDF</button>
      <button type="button" className="btn" onClick={() => window.close()}><X size={16} aria-hidden="true" /> Close</button>
    </div>
  );
}
