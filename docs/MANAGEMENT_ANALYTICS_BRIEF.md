# WorkTrack — Phase 2: Management Experience, Analytics and Reporting Refinement

## 1. Objective

Refine the executive workspace and the analytical experience shared between supervisors and executives.

WorkTrack must evolve from a work-reporting application that displays information into a reliable management decision-support tool.

The objective is not to introduce more features, charts, cards or pages. It is to improve how existing information is prioritised, presented, interpreted and accessed.

Apply the established permanent project guardrails in CLAUDE.md throughout this task.

Think proactively. Identify issues beyond those explicitly listed in this specification, particularly misleading analytics, unnecessary information, unclear terminology, duplicated functionality and poor information hierarchy.

Do not mechanically implement instructions without considering the end user's needs.

## 2. Scope and preservation of previous work

This is a continuation of the previous product refinement exercise.

The previous implementation direction already covered:

- Independent WorkTrack branding.
- Landing page and sign-in experience.
- Staff Daily Log.
- Staff Timesheet.
- Individual Daily, Weekly and Monthly summaries.
- Supervisor Overview.
- Dynamic summary cards.
- Contextual leave indicators.
- Consistent terminology.
- Permanent product and engineering guardrails.

Do not unnecessarily revisit, redesign or replace these areas.

Inspect their current implementation and reuse their components.

The scope of this phase is:

- Executive Overview.
- Executive team and staff lists.
- Shared team details modal.
- Supervisor Analytics & Reports.
- Executive Analytics & Reports.
- Analytical insights and warnings.
- Chart presentation and interactions.
- Forecasting presentation and reliability.
- Report generation.
- Shared analytical calculations and validation.

Preserve existing functionality, records, accounts, attachments, permissions and business rules.

Do not regenerate demonstration data.

---

## 3. Navigation and page responsibilities

Retain the existing two-page management navigation for both supervisors and executives:

- Overview
- Analytics & Reports

Do not introduce additional main navigation items or standalone pages.

### Overview

The Overview page answers:

"What is happening?"

It provides immediate visibility into staff reporting, team activities, working hours and relevant operational conditions.

### Analytics & Reports

The Analytics & Reports page answers:

"What does the information tell us?"

It provides meaningful analysis, comparisons, trends, work distribution, reported challenges, forecasts and report generation.

Do not turn the Overview into another analytics dashboard.

Do not simply reproduce the Overview inside Analytics & Reports with additional charts underneath it.

---

## 4. Shared management design principles

Apply the existing dynamic information visibility and progressive disclosure rules.

### Summary cards

Each card should generally contain:

- A clear title.
- A prominent value.
- A unit, where applicable.

Remove unnecessary supporting descriptions.

Display shared context once instead of repeating it across multiple cards.

Hide optional cards when their values are zero, unavailable or not applicable.

Do not force a fixed number of cards.

Avoid stretching a single card unnecessarily across the entire page.

Distinguish zero from unavailable and not applicable.

Where zero communicates an important operational condition, present it meaningfully.

For example, zero reports received when 36 reports are expected must not be hidden in a way that suggests there is no reporting problem.

### Analytical sections

Do not display empty analytical sections.

Examples:

- No overtime: hide the Overtime Analysis preview.
- No leave: hide the Leave preview.
- No reported blockers: hide the blocker section.
- No reliable forecast: hide the forecast preview.
- No meaningful management insights: hide the Management Insights section.
- No work activity data: do not display empty programme charts or activity distributions.

Maintain appropriate access to detailed analytical functionality where users may still need it.

### Information hierarchy

Use three levels:

1. Essential information.
2. Compact analytical previews.
3. Detailed supporting records.

Users should be able to understand the situation before opening detailed information.

---

## 5. Executive Overview

The executive Overview must remain team-first.

### Page heading

Use:

Organisation Overview

Display the organisation's team and staff count once beneath the heading.

Example:

6 teams · 36 staff

Do not display separate Total Teams and Total Staff summary cards.

Display the selected reporting period once.

Retain Daily, Weekly and Monthly selection and the associated calendar controls.

### Teams and Staff switch

Retain the existing Teams / Staff segmented control.

Teams must be the default view.

Staff provides organisation-wide individual visibility using the same refined staff list available to supervisors.

Do not introduce separate routes for these views.

---

## 6. Executive Daily Overview

The Daily view should communicate the organisation's current reporting situation.

### Summary metric priority

1. Reports Received
2. Awaiting Reports or Missing Reports
3. Hours Worked
4. On Leave

Display additional relevant information, such as overtime or reported blockers, only where it serves an immediate management need.

Do not overcrowd the Overview.

Example:

Reports Received: 24/35

Awaiting Reports: 11

Hours Worked: 157.5h

On Leave: 1

These figures are illustrative. All production metrics must be calculated from actual records.

Use Awaiting Reports for an open reporting day.

Use Missing Reports for elapsed reporting days.

Do not present current-day awaiting reports as overdue.

If nobody is on leave, hide the On Leave card.

If everyone has reported, hide the Awaiting Reports card.

### Daily team table

Use the following default columns:

- Team
- Reports Received
- Hours Worked

Retain a row action for opening the team details.

Within the Team cell, display:

- Team name.
- Supervisor name.
- Team size.
- Contextual leave indicator when applicable.

Example:

Programmes

Ibrahim Danladi · 10 staff

1 on leave

Do not create separate columns for Supervisor, Team Members and On Leave.

Display Reports Received as a count against expected daily reports.

Example:

6 of 9

A subtle progress indicator may accompany the count.

Make outstanding or awaiting report counts accessible through the reporting metric, contextual filters or drill-downs.

Preserve search and sorting.

Clicking a team opens its details modal.

Clicking a leave indicator opens the relevant leave details.

---

## 7. Executive Weekly and Monthly Overview

Weekly and Monthly views should prioritise reporting consistency and the amount of work reported.

### Summary metric priority

1. Reports Received
2. Outstanding Hours
3. Hours Worked

Display Overtime and Leave conditionally.

Do not display unnecessary previous-period comparisons on the Overview.

Example:

Reports Received: 20/179

Outstanding Hours: 1,365h

Hours Worked: 69h

Overtime: 2.5h

Leave: 1 day

Display the reporting cut-off once where necessary.

### Team table

Use the following default columns:

- Team
- Reports Received
- Hours Worked
- Outstanding Hours

Combine the supervisor name, team size and relevant leave information within the Team cell.

For longer periods, use contextual leave durations rather than implying the entire team is currently on leave.

Example:

1 day of leave

Reports Received must represent the number of eligible daily staff reports received against the number expected.

Do not confuse this with the number of individual employees who have reported at least once.

Allow sorting by:

- Team name.
- Reports Received.
- Reporting rate.
- Hours Worked.
- Outstanding Hours.

Reporting-rate comparisons should account for differences in team size.

Do not interpret the largest outstanding-hour total as evidence of the worst-performing team.

---

## 8. Executive Staff view

Reuse the existing refined supervisor staff-list components.

Provide an organisation-wide staff view with a team filter.

### Daily columns

- Staff Member
- Hours Worked
- Work Summary

Display the team and job title as secondary information where appropriate.

Retain meaningful work-summary snippets.

Example:

Monitoring data validation

MNH Systems Strengthening · +1 more

For staff without records, use Awaiting Report or Not Reported according to the selected date.

For staff on leave, display the contextual Leave tag.

### Weekly and Monthly columns

- Staff Member
- Hours Worked
- Days Reported
- Outstanding Hours

Display leave beside the staff member's name.

Do not create unnecessary additional columns.

Preserve search, sorting, filtering and individual timesheet drill-down.

---

## 9. Shared team details modal

The existing team details modal contains too much information and currently behaves like a complete analytics dashboard inside a pop-up.

Refactor it into a compact team summary.

The executive should understand a team's situation without scrolling through every available analytical component.

Reuse the same team-level analytical components available to supervisors.

### Header

Display:

- Team name.
- Supervisor.
- Number of team members.
- Reporting period controls.
- Close or back action.

Do not repeat the reporting period throughout the modal.

### Daily view

Prioritise:

- Reports Received.
- Awaiting Reports or Missing Reports.
- Hours Worked.
- On Leave, when applicable.
- Genuine issues requiring attention.

Provide a concise team member list with work-summary snippets.

Do not display long-term forecasts or historical analytical sections inside a single-day view by default.

### Weekly and Monthly views

Use this information hierarchy:

1. Essential summary metrics.
2. Requires Attention, when applicable.
3. Hours Worked by Programme.
4. Hours Worked by Day or another suitable time grouping.
5. Collapsible Team Members section.

Provide additional analytical previews only when meaningful.

Use compact chart previews rather than full analytical dashboards.

### Team Members

Remove the unnecessary separation between Staff Contributions and Team Members where both communicate substantially the same information.

Use one Team Members section.

For longer reporting periods, keep the section compact or collapsed by default.

When expanded, display a concise preview and provide View All when additional records exist.

Retain individual staff drill-downs.

### Export

Preserve Export Team Report.

Ensure the exported report reflects the selected team, period and relevant filters.

### Modal interactions

Preserve:

- Daily, Weekly and Monthly switching.
- Period navigation.
- Individual timesheet access.
- Leave details.
- Work activity details.
- Attachment access.
- Authorised report exports.

Use a controlled modal navigation structure.

Maintain the user's selected dates, filters and context when returning from deeper layers.

---

## 10. Shared Analytics & Reports architecture

Do not build independent analytical systems for supervisors and executives.

Use shared:

- Metric calculations.
- Metric cards.
- Reporting breakdowns.
- Chart components.
- Programme analysis.
- Activity analysis.
- Reporting alerts.
- Insight generation.
- Forecasting services.
- Report generation.
- Drill-down components.

The presentation should adapt to the user's role and authorised scope.

A supervisor sees their assigned team.

An executive sees the organisation and can narrow the scope to an individual team.

When an executive selects a single team, the available analytical information must reconcile with what that team's supervisor sees for the same reporting period and filters.

Do not duplicate calculation logic across role-specific pages.

---

## 11. Supervisor Analytics & Reports

The supervisor's Analytics & Reports page should focus on understanding the team's work rather than repeating the team member list already available on Overview.

### Page controls

Retain:

- Daily, Weekly, Monthly and Custom reporting periods.
- Appropriate calendar navigation.
- Filters.
- Generate Report.

Display the team name and size once.

The supervisor must not be able to select or access an unauthorised team.

### Summary metrics

Prioritise:

1. Reports Received.
2. Outstanding Hours.
3. Hours Worked.
4. Blocked Work.
5. Ongoing Work.
6. Overtime.
7. Leave.

Only display applicable metrics.

Do not force all seven cards into the interface.

Prioritise the most important cards and move additional information into its relevant analytical preview where appropriate.

Completed work can remain within Activity Status.

### Page hierarchy

Arrange the page as follows:

1. Key Metrics.
2. Requires Attention.
3. Work Hours Trend.
4. Hours Worked by Programme.
5. Activity Status.
6. Management Insights, when meaningful.
7. Further analytical details.

Move the large Staff Contributions table away from the default page layout.

Staff Contributions should be accessible through a compact entry point or relevant drill-down.

### Further analysis

Provide contextual access to:

- Staff Contributions.
- Detailed work activities.
- Reporting breakdowns.
- Overtime Analysis.
- Leave Analysis.
- Forecast Working Hours.
- Historical comparisons.

Do not display all these components as large sections by default.

---

## 12. Executive Analytics & Reports

The executive page should focus on organisation-level analysis.

### Page controls

Retain:

- Daily, Weekly, Monthly and Custom reporting periods.
- Calendar navigation.
- Filters.
- Generate Report.

Allow filtering by:

- Team.
- Staff member.
- Programme.
- Other meaningful existing filters.

Use a compact filter interface.

Display active filters clearly and provide a simple way to remove them.

Do not make the executive repeatedly configure filters across different charts.

### Summary metrics

Use the established reporting-first metric hierarchy.

Display:

- Reports Received.
- Outstanding Hours.
- Hours Worked.

Display Overtime, Leave and other important metrics conditionally.

Do not display every possible metric simultaneously.

### Page hierarchy

Arrange the executive analytics as follows:

1. Key Metrics.
2. Requires Attention.
3. Team Comparison.
4. Hours Worked by Programme.
5. Work Hours Trend.
6. Activity Status.
7. Management Insights.
8. Further Analysis.

Team Comparison must appear prominently.

Do not position a large individual Staff Contributions table above Team Comparison.

### Further Analysis

Retain access to:

- Staff Contributions.
- Overtime Analysis.
- Leave Analysis.
- Forecast Working Hours.
- Detailed Activity Records.
- Reporting Details.
- Historical comparisons.

Use compact entry points and contextual drill-downs.

Hide sections that do not provide useful information for the selected scope.

---

## 13. Requires Attention — Correct the analytical logic

This is a critical improvement.

The current application mixes genuine operational concerns with ordinary analytical observations.

Refactor the insight-generation logic, not just the presentation.

### Genuine issues

Requires Attention should contain evidence-supported conditions that may require follow-up.

Examples:

- Missing daily work reports from elapsed reporting days.
- Outstanding hours requiring reconciliation.
- Repeated missing reports.
- Reported blocked activities.
- Documented recurring blockers.
- Workload concerns supported by sufficient data and appropriate criteria.

Do not automatically treat overtime, programme allocation or changes in the share of reported hours as problems.

### Consolidate related issues

Avoid displaying several warnings about the same reporting condition.

For example, missing reports and recurring reporting gaps may be consolidated into one item with access to the affected staff and dates.

Use a compact list rather than large text-heavy warning cards.

Show the most important issues first.

When numerous issues exist, display a short prioritised preview with access to all relevant issues.

Do not artificially limit or conceal critical conditions.

### Correct contradictory messages

The current Communications weekly modal displays:

- Zero reports received.
- Four expected reports.
- 34 outstanding hours.

It also displays:

"Nothing requires attention in this period."

These messages contradict one another.

The absence of a recurring reporting-gap pattern does not mean that there are no outstanding reports.

Ensure basic reporting gaps remain visible even when a recurring-gap threshold has not been reached.

Do not show a reassuring empty state that contradicts the underlying data.

### Current-day reporting

Do not generate overdue warnings for staff whose reporting period remains open.

Awaiting Reports is normal operational information until the configured reporting cut-off.

### Historical scope

Do not silently replace selected-period insights with insights from the past four weeks.

If Daily is selected, the default information must relate to the selected day.

Historical context may be available through a separately identified period comparison or detailed view.

### No unsupported conclusions

Missing reports do not establish employee absence.

Blocked work records do not establish that an entire programme is blocked.

Ongoing work does not automatically mean overdue work.

Hours worked do not establish productivity.

Use appropriate, factual wording.

---

## 14. Management Insights — Make analytics genuinely useful

Separate Management Insights from Requires Attention.

Management Insights should communicate meaningful observations that can support a management decision.

Do not generate insights simply because a numerical threshold has been crossed.

Before displaying an insight, assess:

- Whether sufficient data exists.
- Whether reporting completeness supports the observation.
- Whether comparison periods are comparable.
- Whether absolute values support the percentage change.
- Whether the observation is meaningful.
- Whether the information is already obvious from an existing chart.
- Whether the insight could be misunderstood.

### Distinguish hours from share of hours

The existing supervisor screenshot shows the heading:

"More Hours on TEAM-OB/NEO"

However, the underlying values show:

Previous period: 52.5h, representing 14% of reported hours.

Current period: 3.5h, representing 30% of reported hours.

The actual reported hours decreased, while their percentage share increased.

The heading is therefore misleading.

Do not describe an increase in percentage share as an increase in hours.

If the observation is sufficiently reliable and useful, distinguish the two measurements accurately.

If it does not provide meaningful decision-making value, suppress the insight entirely.

### Programme concentration

Do not classify a programme receiving a large proportion of working hours as a problem without an established allocation target or another relevant basis.

A programme may legitimately receive the largest share of organisational effort.

### Insight presentation

Use:

- A concise, descriptive heading.
- One meaningful observation.
- Essential numerical context.
- Access to supporting records.

Avoid long paragraphs, repetitive category labels and unnecessary warning colours.

Prefer View Records or View Details rather than View Evidence.

Do not generate speculative recommendations or invent explanations for observed changes.

---

## 15. Reporting completeness and analytical confidence

This is an additional mandatory analytical safeguard.

The usefulness of analytics depends on the completeness of the underlying reporting data.

The current demonstration screenshots contain periods where only 6% or 11% of expected reports have been received.

Such data can establish how much work was reported.

It cannot reliably establish how much work was actually performed across the organisation.

### Required behaviour

Continue displaying accurate recorded hours, activity counts and reporting gaps.

Suppress or qualify conclusions about changes in workload, programme priorities and work patterns when reporting is insufficient.

Do not suggest that a reduction in reported working hours automatically means a reduction in actual work.

Provide a concise contextual data-quality indication when it materially affects interpretation.

Example:

Limited reporting data

3 of 50 expected reports received.

Avoid displaying this warning repeatedly across every chart.

Where the Reports Received metric already communicates the issue, provide the limitation through an appropriate shared analytical context.

### Comparisons

Do not compare a partially elapsed month against an entire previous month as though both represent equivalent periods.

Use comparable elapsed periods or clearly identify differences.

Consider working days, recorded leave, team size and reporting completeness.

Use percentage-point changes when comparing rates.

Do not calculate misleading percentage changes from a zero baseline.

If a reliable comparison cannot be made, do not display the comparison.

---

## 16. Team Comparison

Team Comparison is a primary executive analytical component.

Use one interactive chart with a metric selector rather than multiple separate charts.

### Available comparison metrics

Where supported by the existing data, include:

- Reporting Rate.
- Hours Worked.
- Outstanding Hours.
- Overtime.
- Leave.
- Ongoing Work.
- Blocked Work.
- Average Hours per Staff Member.

Use Reporting Rate as the recommended default for comparing reporting consistency.

Display received and expected report counts alongside the rate.

Example:

Programmes

4 of 49 reports · 8%

### Chart design

Use clearly aligned horizontal bars.

All teams should share a consistent scale for the selected metric.

Do not divide teams into unrelated visual scales that make comparison difficult.

Display the units clearly.

Provide team size where relevant.

Clicking a team opens its team details.

When the filters select only one team, hide the cross-team comparison or replace it with meaningful team-level analysis.

Do not display a comparison chart containing only one team unnecessarily.

### Analytical interpretation

Do not treat working-hour totals as productivity rankings.

Do not compare teams unfairly because of different team sizes, schedules or leave availability.

Preserve raw totals where useful, but provide suitable normalised comparisons.

Do not invent performance scores or employee rankings.

---

## 17. Hours Worked by Programme

Retain this analytical component.

Use the exact descriptive heading:

Hours Worked by Programme

Display a compact visual breakdown containing:

- Programme name.
- Reported working hours.
- Percentage share where useful.

Additional information, including contributors and individual activities, should be available on demand.

Do not display the same top-programme observation in a separate banner.

Hide programmes with no reported hours from the default chart.

Retain access to complete programme information through detailed views or filters.

Use consistent programme colours throughout the application.

Clicking a programme should reveal:

- Total reported hours.
- Contributing teams or staff members.
- Relevant work activities.
- Outcomes.
- Reported blockers.
- Attachments, where authorised.

Do not infer programme success or progress from hours worked.

---

## 18. Work Hours Trend

Improve the current chart's readability and analytical usefulness.

The existing disconnected horizontal expected-hours indicators are difficult to interpret.

Use a clear visual comparison between reported working hours and expected working hours.

Consider grouped bars, background capacity bars or another appropriate, readable chart design.

### Chart titles and period behaviour

For Daily:

Use Hours Worked by Staff Member or Hours Worked by Team, depending on the selected scope.

Do not display an artificial hourly trend when the application does not capture hourly activity timestamps.

For Weekly:

Use Hours Worked by Day.

For Monthly:

Use Hours Worked by Day or Hours Worked by Week.

For Custom periods:

Select an appropriate aggregation based on the length of the period.

### Chart requirements

Distinguish:

- Regular Hours.
- Overtime.
- Expected Hours.
- Missing reports.
- Non-working days.
- Leave-adjusted working capacity.
- Upcoming dates.

Avoid unnecessary chart complexity.

Use clear date labels, units and tooltips.

Do not present upcoming dates as missing reports.

Ensure chart totals reconcile with summary metrics.

Calculate regular hours and overtime at the individual employee and daily level before aggregation.

Do not infer team overtime simply by subtracting aggregate expected hours from aggregate reported hours.

A team can have overtime and outstanding hours simultaneously.

Provide a detailed table view when required.

---

## 19. Activity Status

Use the descriptive heading:

Activity Status

Display a compact visual distribution of:

- Completed.
- Ongoing.
- Blocked.

Use counts as the primary values.

Include percentages when useful.

Hide zero-valued categories from the compact preview where this does not misrepresent the distribution.

Retain all relevant categories within detailed analysis and filters.

Use a compact segmented bar or another meaningful visual.

Do not introduce an oversized chart for a small number of categories.

Clicking a status opens the corresponding filtered work activities.

Prioritise reported blocked and ongoing work where appropriate.

Do not imply that completed activity records represent completed programmes or verified employee performance.

---

## 20. Staff Contributions

Remove the large default Staff Contributions table from the top of both analytical pages.

Provide a compact, accessible entry point.

Clicking Staff Contributions should open a detailed view.

### Default detailed columns

- Staff Member.
- Hours Worked.
- Days Reported.
- Outstanding Hours.

Use contextual leave tags.

Provide additional analytical columns or metric selection only when requested.

Relevant additional measurements may include:

- Programme contributions.
- Overtime.
- Ongoing Work.
- Blocked Work.
- Completed activities.

Preserve search, filtering, sorting and individual staff drill-downs.

Do not rank employees by productivity based solely on hours or activity counts.

---

## 21. Reporting details and outstanding hours

Remove the standalone Reporting Coverage section from the default analytical page where it repeats the summary metrics.

Make detailed reporting information accessible through Reports Received.

The detailed view should provide:

- Expected Reports.
- Reports Received.
- Missing Reports.
- Relevant staff and dates.
- Recorded leave exclusions.

Outstanding Hours should open its corresponding breakdown.

Show the employee, dates and relevant hours.

Do not reproduce the same detailed reporting table in multiple sections.

Allow users to investigate and export relevant records.

---

## 22. Overtime and leave analysis

Display these analytical previews only when applicable.

Overtime Analysis should help management understand:

- Additional hours worked.
- Staff or teams contributing overtime.
- Relevant dates.
- Changes over comparable periods.
- Possible workload pressure, where supported by the data.

Do not classify all overtime as excessive.

Leave Analysis should communicate recorded leave and its impact on expected reporting capacity.

Leave must not be presented as a negative performance indicator.

Reuse existing leave details and contextual tags.

Do not introduce HR or leave approval functionality.

---

## 23. Forecasting

Preserve useful forecasting capabilities, but improve their reliability and presentation.

Do not display an empty forecasting card containing a lengthy explanation every time insufficient data exists.

Only display a forecast preview when a meaningful estimate can be produced.

Retain an appropriate access point to forecasting details, including a concise unavailable state where necessary.

### Forecast requirements

Verify the existing forecasting methodology and minimum-data requirements.

The current 60% reporting threshold should be reviewed, not blindly treated as proof that a forecast is reliable.

Consider:

- Historical data availability.
- Reporting completeness.
- Comparable working periods.
- Working schedules.
- Recorded future leave.
- Variability in reported hours.
- The forecast horizon.

Clearly identify projected values as estimates.

Distinguish historical reported hours from future projections.

Do not forecast employee productivity, programme completion or project success without suitable supporting data.

If the available data does not support reliable forecasting, do not fabricate an estimate.

If the existing forecast methodology cannot be confidently validated, preserve it only with appropriate limitations or suppress unreliable output pending review.

---

## 24. Report generation

Use one shared report-generation experience across management roles.

Do not introduce a separate report builder page.

### Generate Report modal

Inherit the selected:

- Reporting period.
- Team or organisation scope.
- Staff filter.
- Programme filter.
- Other relevant active filters.

Display the selected report context clearly.

Do not require users to re-enter information they have already selected.

### Report types

Provide two straightforward default options.

Management Summary:

- Essential metrics.
- Relevant team or staff comparisons.
- Programme hours.
- Genuine issues requiring attention.
- Meaningful management insights.
- Relevant trends.

Detailed Report:

- Complete analytical breakdowns.
- Staff contributions.
- Reporting details.
- Outstanding hours.
- Programme contributions.
- Activity records.
- Relevant overtime and leave details.

Provide optional section customisation through an advanced configuration only where useful.

### Export formats

Preserve:

- PDF.
- Excel.

### Report quality

PDF reports should be professionally formatted and suitable for management meetings.

Excel reports should contain structured, usable data.

Include:

- Organisation name and approved branding.
- Report title.
- Selected period.
- Report scope.
- Applicable filters.
- Reporting cut-off.
- Generation date.
- Important analytical limitations where applicable.

Do not include empty report sections in a management summary.

Preserve necessary zero values in detailed reports and reconciliation tables.

All exported information must reconcile with the relevant on-screen figures.

Enforce report and attachment permissions at the backend.

---

## 25. Terminology standard

Use clear, natural, professional British English.

Use:

- Organisation Overview
- Team Overview
- Reports Received
- Expected Reports
- Awaiting Reports
- Missing Reports
- Reporting Rate
- Days Reported
- Hours Worked
- Outstanding Hours
- Hours Remaining
- Overtime
- Leave
- Ongoing Work
- Blocked Work
- Activity Status
- Hours Worked by Programme
- Hours Worked by Day
- Hours Worked by Week
- Team Comparison
- Staff Contributions
- Requires Attention
- Management Insights
- Reported Blockers
- Overtime Analysis
- Forecast Working Hours
- View Records
- View Details
- Generate Report

Avoid:

- Total Recorded
- Outstanding
- Reporting
- Staff-days
- Programme Effort
- Programme Concentration as an automatic warning
- Unqualified Programme Allocation Increase
- More Hours when only percentage share increased
- No Work Report
- The earlier period
- View Evidence
- Technical forecasting terminology without a meaningful purpose

Do not shorten wording until it becomes ambiguous.

Review all user-facing headings, chart labels, tooltips, buttons, notifications and exports.

---

## 26. Mandatory calculation and consistency checks

Preserve the established WorkTrack business rules.

Do not introduce new calculation rules without identifying the reason and obtaining approval where required.

### Reports Received

Count distinct eligible employee reporting days.

Multiple activities recorded by one employee on the same day must not count as multiple daily reports.

Use consistent numerator and denominator eligibility.

For a current-day overview, measure reporting progress against staff expected to report that day.

For elapsed-period reporting metrics, use eligible elapsed reporting days.

Do not mix reports from an open current day into a denominator that excludes that day.

If current-day hours are included in another metric, distinguish the scope clearly.

### Leave

Recorded leave must never contribute to:

- Outstanding Hours.
- Missing Reports.
- Expected reporting days.
- Incomplete reporting.

Exclude valid leave-covered scheduled hours from expected reporting hours.

Track leave separately from actual work, regular hours and overtime.

### Outstanding Hours

Calculate outstanding hours independently for each employee and eligible elapsed working day.

Do not allow overtime on one day to cancel another day's outstanding hours.

Do not allow one employee's excess hours to cancel another employee's outstanding hours.

Do not include future dates or open reporting days in overdue calculations.

### Programme filters

Programme filters must affect programme-related activity and working-hour calculations appropriately.

Do not calculate programme-specific outstanding hours using the employee's entire working schedule unless expected programme allocations exist.

Clearly identify the scope of reporting metrics or display Not Applicable when a valid calculation cannot be made.

### Team and organisation aggregation

Calculate organisation totals from unique underlying records.

Do not double-count employees, work activities or leave records.

Use weighted reporting rates based on expected and received reports, not an unweighted average of team percentages.

Preserve historical team membership rules where supported by the existing system.

---

## 27. Investigate existing discrepancies

The screenshots supplied during review show two different December summaries for the Programmes team.

Earlier Supervisor Overview:

- Expected Reports: 49.
- Reports Received: 4.
- Hours Worked: 20h.
- Outstanding Hours: 374h.
- Leave: 1 day.
- Overtime: 2.5h.

Later Supervisor Analytics:

- Expected Reports: 50.
- Reports Received: 3.
- Hours Worked: 11.5h.
- Outstanding Hours: 388.5h.
- No leave displayed.
- No overtime displayed.

This may be caused by changes to demonstration records or differences in filters. Do not assume it is a calculation defect without investigation.

Verify the source of the difference.

Ensure the following interfaces produce identical totals when using the same authorised scope, data, period, filters and reporting cut-off:

- Supervisor Overview.
- Supervisor Analytics & Reports.
- Executive Overview.
- Executive Analytics & Reports.
- Team details modal.
- Individual details.
- Timesheets.
- PDF exports.
- Excel exports.

Do not modify demonstration records merely to make the screenshots match.

---

## 28. UI/UX quality

Maintain the established Linear-inspired WorkTrack design system.

Prioritise:

- Clear information hierarchy.
- Professional typography.
- Appropriate content widths.
- Consistent spacing.
- Compact, readable charts.
- Meaningful visual distinctions.
- Refined centred modals.
- Accessible dropdowns and calendars.
- Responsive layouts.
- Clear hover and focus states.

Avoid:

- Excessive empty space.
- Large empty analytical cards.
- Excessive summary metrics.
- Oversized charts.
- Unnecessary warning indicators.
- Repeated information.
- Text-heavy cards.
- Unnecessary icons.
- Uncontrolled modal stacking.
- Inconsistent terminology.

Do not replace an overloaded dashboard with another overloaded dashboard.

Use progressive disclosure.

---

## 29. Implementation sequence

### Phase 1 — Audit

Read the existing project guardrails and relevant documentation.

Inspect the management pages, shared components, analytical services, filters, insight-generation logic, calculations and export functionality.

Identify existing issues and reusable functionality.

### Phase 2 — Analytical integrity

Verify and centralise calculations.

Correct misleading insights, reporting inconsistencies, period comparisons and unsupported warning logic.

Establish reliable visibility conditions for analytical components.

### Phase 3 — Shared management components

Refine:

- Dynamic metric cards.
- Reporting indicators.
- Team and staff lists.
- Analytical previews.
- Requires Attention.
- Management Insights.
- Shared detail modals.

### Phase 4 — Executive Overview

Implement the refined Daily, Weekly and Monthly presentations.

Simplify team and staff lists.

Refine the shared team details modal.

### Phase 5 — Supervisor and Executive Analytics

Implement the role-specific information hierarchy.

Refine charts, comparisons and analytical interactions.

Move detailed records into contextual drill-downs.

### Phase 6 — Reports and forecasts

Refine the shared report-generation experience.

Verify forecast reliability and presentation.

Test PDF and Excel consistency.

### Phase 7 — Quality assurance

Inspect the actual rendered application.

Test all relevant role-based workflows, reporting periods, filters, calculations, permissions and exports.

Do not conclude the task based only on successful compilation.

---

## 30. Acceptance criteria

The implementation is complete when:

- Executive Overview is team-first and easy to understand.
- Daily, Weekly and Monthly views present relevant information.
- Unnecessary team and staff table columns have been removed.
- Leave appears contextually.
- Team details modals are concise and useful.
- Supervisor and executive analytics share consistent calculations.
- Team Comparison appears prominently for executives.
- Work Hours Trend is meaningful and readable.
- Programme hours accurately represent recorded contributions.
- Staff Contributions no longer dominates the default analytics page.
- Irrelevant zero-valued cards and empty analytical sections are hidden.
- Genuine operational issues appear under Requires Attention.
- Ordinary observations are not incorrectly presented as warnings.
- Misleading percentage and programme-hour insights are corrected.
- Analytical conclusions account for reporting completeness.
- Current-day reporting is not incorrectly classified as overdue.
- Leave never contributes to reporting gaps or outstanding hours.
- Forecasts are appropriately qualified or suppressed when unreliable.
- Detailed information remains accessible.
- Filters behave consistently.
- PDF and Excel exports reconcile with on-screen values.
- Backend role permissions are enforced.
- Existing staff and supervisor functionality remains intact.
- No unnecessary pages have been introduced.

---

## 31. Required test scenarios

Test the application using realistic conditions, including:

- Start of a working day with no reports.
- Current day with partial reporting.
- Fully reported working day.
- Elapsed day without reports.
- Staff on leave.
- A team where all staff are on leave.
- Overtime and outstanding hours within the same team.
- A period with no overtime or leave.
- Activities reported as blocked.
- A period with no activity records.
- Low reporting completeness.
- A programme's percentage share increasing while actual hours decrease.
- Teams of different sizes.
- A partially elapsed month.
- Custom reporting periods.
- Programme-only filtering.
- Executive filtering to one team.
- Insufficient forecasting data.
- PDF and Excel reconciliation.
- Unauthorized access attempts.

Add or update appropriate automated regression tests for critical analytical calculations and permission boundaries.

---

## 32. Final implementation expectations

Follow the permanent CLAUDE.md guardrails.

Approach this as a professional product refinement exercise.

Identify additional usability, analytical and technical problems within the agreed scope.

Resolve minor, safe and reversible issues independently.

Raise meaningful concerns about business rules, scope, permissions, data integrity or unreliable calculations before making significant changes.

Do not introduce speculative features.

Do not repeat previously completed work unnecessarily.

At completion, provide a concise summary covering:

- What changed.
- Important additional improvements identified.
- Analytical issues corrected.
- Shared components reused or refined.
- Tests performed and their results.
- Screenshots of the affected management interfaces.
- Any unresolved concerns or decisions requiring review.

Do not provide an unnecessarily lengthy technical implementation report.

The objective is to make WorkTrack a reliable management decision-support product, not a dashboard containing every available piece of information.

Show what matters. Reveal what is needed. Remove what adds no value.
