import { ChevronRight } from "lucide-react";

const PEOPLE = [
  { initials: "NA", name: "Ngozi Adamu", hours: 8.5, work: "Monitoring data validation", programme: "Health Systems", more: 1 },
  { initials: "TB", name: "Tunde Bakare", hours: 6, work: "Facility visit report", programme: "Programme Delivery", more: 0 },
  { initials: "HM", name: "Halima Musa", hours: 0, work: "", programme: "", more: 0 },
];
const WEEK = [["Mon", 71], ["Tue", 74], ["Wed", 68], ["Thu", 72], ["Fri", 49]] as const;

/**
 * A miniature of the team overview, drawn for the landing page with invented people and figures.
 * Nothing here is read from the organisation's records.
 */
export function ProductPreview() {
  const most = Math.max(...WEEK.map(([, value]) => value));
  return (
    <figure className="preview">
      <div role="img" aria-label="A team overview: seven of nine reports received, two awaited, 48.5 hours worked, each person's work and the week's hours.">
        <div className="preview-window" aria-hidden="true">
          <div className="preview-bar">
            <span className="is-current">Overview</span>
            <span>Analytics &amp; Reports</span>
          </div>
          <div className="preview-body">
            <div className="preview-title">
              <strong>Team Overview</strong>
              <span>Wednesday</span>
            </div>
            <div className="preview-figures">
              <div><span>Reports Received</span><strong>7/9</strong></div>
              <div><span>Awaiting Reports</span><strong>2</strong></div>
              <div><span>Hours Worked</span><strong>48.5h</strong></div>
            </div>
            <div className="preview-rows">
              {PEOPLE.map((person) => (
                <div key={person.name}>
                  <i>{person.initials}</i>
                  <span className="preview-name">{person.name}</span>
                  <span className="preview-hours">
                    <b>{person.hours}h</b>
                    <span><u style={{ width: `${(person.hours / 8.5) * 100}%` }} /></span>
                  </span>
                  <span className="preview-work">
                    {person.work ? (
                      <><strong>{person.work}</strong><em>{person.programme}{person.more ? `, +${person.more} more` : ""}</em></>
                    ) : <em>Awaiting Report</em>}
                  </span>
                  <ChevronRight size={14} />
                </div>
              ))}
            </div>
            <div className="preview-chart">
              <strong>Hours Worked by Day</strong>
              <div>
                {WEEK.map(([day, value], index) => (
                  <span key={day}>
                    <b style={{ height: `${(value / most) * 100}%`, animationDelay: `${250 + index * 90}ms` }} />
                    <em>{day}</em>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </figure>
  );
}
