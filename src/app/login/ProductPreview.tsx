import { CircleCheck, CircleDashed, Paperclip } from "lucide-react";
import { BrandMark } from "@/components/Brand";

/**
 * A miniature of the product, drawn for the landing page with invented figures. It shows the
 * idea the product rests on: the day's work, and the timesheet that fills from it.
 */
export function ProductPreview() {
  // An example working month: hours for each day, 0 for weekends.
  const days = [8.5, 8.5, 6, 0, 0, 8.5, 8.5, 8.5, 9.5, 6, 0, 0, 8.5, 8];
  return (
    <figure className="preview">
      <div role="img" aria-label="WorkTrack: a day with two work entries adding up to eight and a half hours, and a monthly timesheet filled from the records." className="preview-art">
        <div className="preview-window" aria-hidden="true">
          <div className="preview-bar">
            <BrandMark size={18} />
            <strong>WorkTrack</strong>
            <span className="is-current">WorkTrack</span>
            <span>My Records</span>
            <span>Timesheet</span>
          </div>
          <div className="preview-body">
            <div className="preview-title">
              <strong>Wednesday’s work</strong>
              <span>Log work</span>
            </div>
            <div className="preview-figures">
              <div><span>Hours Worked</span><strong>8.5h</strong><i><b /></i></div>
              <div><span>Standard</span><strong>8.5h</strong></div>
              <div><span>Overtime</span><strong>0h</strong></div>
            </div>
            <div className="preview-rows">
              <div>
                <span><strong>Training materials review</strong><em>Programme delivery</em></span>
                <span className="pill pill-done"><CircleCheck size={12} />Completed</span>
                <b>5h</b>
                <Paperclip size={13} />
              </div>
              <div>
                <span><strong>Quarterly report drafting</strong><em>Internal operations</em></span>
                <span className="pill pill-progress"><CircleDashed size={12} />Ongoing</span>
                <b>3.5h</b>
                <span />
              </div>
            </div>
          </div>
        </div>
        <div className="preview-sheet" aria-hidden="true">
          <div><strong>Monthly timesheet</strong><span>Filled from the records</span></div>
          <ol>
            {days.map((value, index) => (
              <li key={index} className={value ? (index === days.length - 1 ? "is-new" : undefined) : "is-off"}>
                <span>{index + 1}</span>
                <b>{value || ""}</b>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </figure>
  );
}
