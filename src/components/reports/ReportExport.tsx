"use client";

import { FileSpreadsheet, FileText, FileDown } from "lucide-react";
import { useState } from "react";
import { DEFAULT_SECTIONS, SECTIONS, SECTION_KEYS, type Section } from "@/lib/reporting/report";
import { Modal } from "../ui/Modal";

/**
 * Generate Report: the scope and filters on screen, the sections wanted and the format. The file
 * is made on the server from the same figures, and only within what the viewer may see.
 */
export function ReportExport({ params, period, scope, staff, programme, teams, label = "Generate Report", primary }: {
  /** The address entries that set the report's scope: period, dates, team, staff, programme. */
  params: Record<string, string>;
  period: string;
  scope: string;
  staff?: string;
  programme?: string;
  /** Whether teams are compared, so Team Comparison may be included. */
  teams: boolean;
  label?: string;
  primary?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const offered = SECTION_KEYS.filter((key) => teams || key !== "teams");
  const [chosen, setChosen] = useState<Set<Section>>(() => new Set(DEFAULT_SECTIONS.filter((key) => offered.includes(key))));
  const [format, setFormat] = useState<"pdf" | "excel">("pdf");

  const generate = () => {
    const query = new URLSearchParams(Object.entries(params).filter(([, v]) => v));
    query.set("sections", offered.filter((key) => chosen.has(key)).join(","));
    if (format === "pdf") window.open(`/report?${query.toString()}`, "_blank", "noopener");
    else {
      // A download, not a page: the browser saves the file and stays here.
      const link = document.createElement("a");
      link.href = `/api/analytics/export?${query.toString()}`;
      link.download = "";
      link.click();
    }
    setOpen(false);
  };
  const toggle = (key: Section) => setChosen((current) => {
    const next = new Set(current);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    return next;
  });

  return (
    <>
      <button type="button" className={primary ? "btn btn-primary" : "btn"} onClick={() => setOpen(true)}><FileDown size={16} aria-hidden="true" /> {label}</button>
      {open ? (
        <Modal
          title={label}
          size="form"
          onClose={() => setOpen(false)}
          footer={
            <>
              <button type="button" className="btn" onClick={() => setOpen(false)}>Cancel</button>
              <button type="button" className="btn btn-primary" disabled={!chosen.size} onClick={generate}>Generate {format === "pdf" ? "PDF" : "Excel"}</button>
            </>
          }
        >
          <dl className="export-scope">
            <div><dt>Reporting Period</dt><dd>{period}</dd></div>
            <div><dt>Scope</dt><dd>{scope}</dd></div>
            {staff ? <div><dt>Staff Member</dt><dd>{staff}</dd></div> : null}
            {programme ? <div><dt>Programme</dt><dd>{programme}</dd></div> : null}
          </dl>
          <fieldset className="export-sections">
            <legend>Report Sections</legend>
            <div className="export-checks">
              {offered.map((key) => (
                <label key={key} className="check">
                  <input type="checkbox" checked={chosen.has(key)} onChange={() => toggle(key)} />
                  <span>{SECTIONS[key]}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="export-format">
            <legend>Export Format</legend>
            <div className="format-options">
              <label className="format-option">
                <input type="radio" name="format" checked={format === "pdf"} onChange={() => setFormat("pdf")} />
                <FileText size={18} aria-hidden="true" />
                <span><strong>PDF</strong><span>Formatted for meetings and printing</span></span>
              </label>
              <label className="format-option">
                <input type="radio" name="format" checked={format === "excel"} onChange={() => setFormat("excel")} />
                <FileSpreadsheet size={18} aria-hidden="true" />
                <span><strong>Excel</strong><span>Structured sheets for further analysis</span></span>
              </label>
            </div>
          </fieldset>
        </Modal>
      ) : null}
    </>
  );
}
