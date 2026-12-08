# WorkTrack — Product Identity, UI/UX and Information Hierarchy Refinement

## 1. Background and objective

WorkTrack is an existing functional work reporting, timesheet and operational intelligence application.

The application was initially tailored to TA Connect, but it is now being positioned as an independent product that can be deployed to different organisations with similar operational needs.

The application currently supports three roles:

- Staff
- Supervisor
- Executive

This task is a product refinement exercise, not a complete redevelopment.

The main concern following our internal product review is that the application still displays too much information, repeats information unnecessarily, uses unclear terminology and sometimes prioritises information that is not particularly useful to the end user.

We want a more intentional, intuitive and professional product.

The application must help users understand information and make decisions quickly without requiring them to read unnecessary explanations.

Before implementing changes, inspect the existing application, routes, components, design system, calculations and functionality.

Reuse existing components and preserve working functionality wherever possible.

Do not blindly implement this specification without considering usability. Where you identify redundant information, unclear language, inconsistent presentation or unnecessary complexity, proactively improve it within the agreed scope.

---

## 2. Fundamental product principles

Apply the following principles consistently throughout the application.

### KISS — Keep It Simple

Every interaction should be straightforward.

Do not introduce unnecessary pages, navigation items, controls or workflows.

### Onion Approach — Progressive Disclosure

Present the most important information first.

Reveal analytical breakdowns when requested.

Reveal detailed records only when the user chooses to investigate further.

### Relevance

Information should only occupy space when it serves a meaningful purpose.

Do not display cards simply because a calculation exists.

### Information hierarchy

Arrange information according to its importance to the user, not according to database structure or development convenience.

### No unnecessary duplication

If information is already available through another component, do not reproduce the entire component unnecessarily.

### Clear language

Every heading, metric, button and label must communicate a complete and immediately understandable idea.

Short wording is desirable, but clarity must never be sacrificed for brevity.

### Product thinking

Before displaying any information, consider:

- Who needs this information?
- What does it tell them?
- What decision does it support?
- Does it deserve immediate visibility?
- Is it already available somewhere else?
- Can it be presented more clearly?

The overall experience should be simple on the surface and powerful underneath.

---

## 3. Product identity and branding

The product name is WorkTrack.

TA Connect is the organisation currently using the demonstration application. It is not part of the product name.

Remove unnecessary organisation-specific branding from the general application interface.

### Application navigation

Display the WorkTrack logo and product name.

Remove the repeated "TA Connect" text currently displayed beside WorkTrack in the navigation header.

Do not replace it with another repeated product name.

### Organisation branding

Retain organisation-specific branding where it serves a meaningful purpose, including:

- Official timesheets.
- Exported reports.
- Appropriate client logo placement.
- Organisation-specific data and settings.

Where possible, retrieve the organisation name, logo and report branding from a central configuration.

Do not hardcode TA Connect throughout reusable components.

Do not introduce a full multi-tenant administration system as part of this task.

Preserve the existing organisation's database and demonstration data.

---

## 4. Landing page refinement

Improve the existing landing page without turning it into an unnecessarily elaborate marketing website.

The landing page should feel like the entry point to a premium enterprise product.

### Header

Display:

- WorkTrack logo and name.
- Sign in button.

Remove the TA Connect text beside the product name.

### Hero section

Remove the "WorkTrack for TA Connect" text above the main headline.

Retain the headline:

"Work clearly. Decide confidently."

Recommended supporting copy:

"Record daily work, automate timesheets and gain meaningful insights into how your organisation works."

Use a clear primary Sign in button.

Avoid repeatedly mentioning WorkTrack or the organisation name throughout the hero section.

### Dashboard illustration

The current dashboard illustration is outdated.

Replace it with a refined preview reflecting the application's current interface and functionality.

Prefer a management overview preview that demonstrates WorkTrack's ability to provide visibility into staff reporting and team activities.

The preview may include:

- Reports Received.
- Awaiting Reports.
- Hours Worked.
- A small staff activity list.
- A compact work-hours chart.

Do not overcrowd the illustration.

Remove repeated WorkTrack logos and outdated navigation labels inside the preview.

If navigation is visible, use the current navigation terminology.

Use fictional or static demonstration information only. Do not expose live or confidential organisational records on the public landing page.

The illustration must accurately represent the current product experience.

### Feature highlights

Retain three concise feature highlights:

**Daily Reporting**

Capture daily work and staff contributions.

**Automatic Timesheets**

Generate timesheets directly from work records.

**Operational Insights**

Understand team activities and make informed decisions.

Replace the existing "Executive Intelligence" wording with "Operational Insights" because the product now supports supervisors as well as executives.

### Footer

Use a minimal footer.

Display the organisation's logo subtly where appropriate.

Do not unnecessarily repeat the WorkTrack and TA Connect names.

Use the actual approved client logo if available. Do not invent a replacement logo.

### Layout

Review the landing page's width, vertical spacing, hero proportions and typography.

The existing content feels undersized on larger desktop screens, with excessive unused space.

Improve the composition while retaining a clean, minimal appearance.

### Sign-in experience

Preserve the existing slide-in sign-in panel.

The landing page must remain visible behind the panel.

Retain automatic role-based redirection after authentication.

Do not introduce a separate role selector.

---

## 5. Staff navigation and Daily Log

The staff workspace must retain only two main navigation items:

- Daily Log
- Timesheet

Rename "My Records" to "Daily Log" throughout the visible interface, including page titles and relevant navigation references.

Preserve existing historical date navigation.

Do not reintroduce a separate My Records page.

### Daily Log wording

Use the following terminology:

- Programme / Project
- Activity Title
- Work Description
- Hours Spent
- Status
- Work Location
- Outcome / Next Steps
- Attachments
- Save Activity
- Work Summary

Replace:

- "Title" with "Activity Title".
- "Work Entry Status" with "Status".
- "Save Work Entry" with "Save Activity".
- "Daily Work Summary" with "Work Summary".
- "No work entries recorded for this date" with "No activities yet".

Use natural, professional British English.

### Daily Log layout

Preserve the existing two-column layout.

The work reporting form remains on the left.

The work summary remains on the right.

Correct the excessive height of the empty Work Summary panel. It should not stretch unnecessarily to the bottom of the viewport.

Allow its height to adapt naturally to its content.

Preserve all existing work reporting functionality, including:

- Programme selection.
- Work descriptions.
- Activity status.
- Work duration.
- Work location.
- Outcomes and blockers.
- Attachments.
- Editing and deleting.
- Leave recording.
- Date navigation.

Do not introduce unnecessary fields or additional workflow steps.

---

## 6. Dynamic summary card system

This is a mandatory product-wide UI requirement.

Refactor the existing summary card components so they can dynamically display only relevant metrics.

Do not maintain a fixed number of cards simply for symmetry.

### Display rules

Hide optional cards when their values are zero, unavailable or not applicable.

Examples:

- No overtime: hide Overtime.
- No leave: hide Leave.
- No ongoing activities: hide Ongoing Work.
- No blocked activities: hide Blocked Work.
- No outstanding hours: hide Outstanding Hours.
- No awaiting reports: hide Awaiting Reports.

Do not leave empty spaces where hidden cards would have appeared.

The remaining cards should reflow naturally.

Avoid stretching a single remaining card across the entire screen unnecessarily.

### Important zero-value distinction

When no work or reports exist, communicate this through a concise empty state or another meaningful metric.

For example:

"No work reported yet."

A supervisor with ten staff members awaiting reports should see that information, rather than several separate cards containing zero.

Do not hide important operational conditions merely because the associated numerical value is zero.

Do not apply the zero-card rule blindly to detailed tables, timesheet rows or exported reports, where zero may be necessary for completeness.

### Card content

Each standard summary card should contain:

- A clear metric title.
- A prominent value.
- A unit where applicable.

Do not include explanatory paragraphs.

Do not repeat information that is already communicated by another card.

Only include additional context when it is essential to understanding the metric.

Detailed definitions should be available through tooltips or contextual drill-downs.

### Example

Preferred:

Hours Worked
15h

Outstanding Hours
19h

Overtime
2.5h

Avoid:

Total Hours Worked
15h
Reported on 2 days

Overtime Hours
2.5h
Beyond the standard working day

Outstanding Hours
19h
Up to yesterday. Today not included.

Display a shared reporting cut-off once at the appropriate level rather than repeating it across cards.

### Visual design

Maintain:

- Consistent typography.
- Consistent card padding.
- Subtle borders.
- Restrained colours.
- Responsive layouts.
- Clear hover and focus states for interactive cards.

Do not introduce unnecessary decorative icons on every metric.

Use colour to communicate meaning, not decoration.

---

## 7. Main Timesheet page

Refine the existing timesheet without changing its fundamental structure.

### Summary card priority

Use the following order:

1. Hours Worked
2. Outstanding Hours
3. Leave
4. Overtime

Only display applicable, non-zero metrics.

Do not force four cards to appear.

For example, if an employee has worked 160 hours without leave, overtime or outstanding hours, only Hours Worked needs to appear.

If leave and overtime exist, display the relevant additional cards.

Regular Hours does not require a separate summary card because the timesheet table already displays it.

### Wording

Use:

- Hours Worked
- Outstanding Hours
- Leave
- Overtime

Do not display unnecessary supporting sentences.

Do not display "of 8.5 hours expected" beneath Hours Worked when outstanding or remaining hours already communicates the difference.

The calculation details should remain accessible when requested.

### Metric interactions

Where meaningful:

- Clicking Outstanding Hours opens the relevant dates and outstanding-hour breakdown.
- Clicking Leave opens recorded leave details.
- Clicking Overtime opens the dates and hours associated with overtime.
- Clicking Hours Worked can open the relevant work-hour breakdown.

Reuse existing detail components.

### Timesheet table

Preserve:

- Employee information.
- Reporting month.
- Daily dates.
- Regular Hours.
- Overtime.
- Hours Worked.
- Leave.
- Monthly totals.
- Signature sections.
- Existing date interactions.

Keep the L indicator for recorded leave.

Use a soft red background and accessible text contrast.

Clicking L must open the associated leave details.

Preserve the distinction between:

- Non-working days.
- Dates without work reports.
- Recorded leave.
- Upcoming dates.

### Export

Consider consolidating the existing PDF and Excel actions into one Export dropdown.

Options:

- Export Excel
- Print / Save PDF

Preserve both existing export capabilities.

---

## 8. Shared individual details modal

The individual work details modal is shared across Staff, Supervisor and Executive views.

Refine the existing modal rather than developing separate implementations for every role.

Preserve:

- Daily, Weekly and Monthly switching.
- Date and period navigation.
- Work activity details.
- Attachment access.
- Existing analytical drill-down functionality.

Remove scrolling information banners.

Remove unnecessary repeated descriptions and secondary text.

The modal must adapt its information hierarchy to the selected reporting period.

---

## 9. Individual Daily view

The daily view should prioritise the employee's reported work and any matters requiring attention.

### Summary metrics

Use the following priority:

1. Hours Worked
2. Outstanding Hours or Hours Remaining
3. Ongoing Work
4. Blocked Work

Display Overtime and Leave when applicable.

Hide zero-valued optional cards.

Do not display Completed Work as a prominent card. It can be summarised within Work Entries.

### Current-day distinction

For the current reporting day, use Hours Remaining where appropriate.

For elapsed reporting days, use Outstanding Hours.

Do not imply that a staff member is overdue while their reporting day remains open.

### Daily work entries

Display the day's work entries beneath the summary metrics.

Retain:

- Activity title.
- Programme.
- Status.
- Hours worked.
- Attachment indicator.

Reveal complete descriptions, outcomes and blockers when an activity is expanded.

Do not truncate information without providing a clear way to access the full content.

### Remove unnecessary elements

Remove the Top Programme banner from the daily view.

The programme associated with each activity is already visible in the work entries.

For a day on leave, display the relevant leave details instead of an empty work activity summary.

### Permissions

Only display Edit Work Records when the current user has permission to edit the records.

Supervisors and executives reviewing another staff member's records should not automatically receive editing controls.

---

## 10. Individual Weekly view

The Weekly view should help the user understand the week without reading every individual activity.

### Information hierarchy

Display in this order:

1. Relevant summary metrics.
2. Hours Worked by Day.
3. Hours Worked by Programme.
4. Collapsible Work Entries.

### Summary metrics

Prioritise:

- Hours Worked.
- Outstanding Hours.
- Ongoing Work.
- Blocked Work.
- Overtime.
- Leave.

Only display applicable metrics.

Do not display every possible metric by default.

### Hours Worked by Day

Use this exact heading rather than "Daily Hours".

Display a compact chart showing working hours across the selected week.

Clearly distinguish reported days, missing reports, leave, non-working days and future dates where relevant.

Include a concise Days Reported value when useful.

For example:

Days Reported
3 of 5

Do not display unnecessary information such as the highest working day.

A longer working day does not automatically indicate better performance.

Clicking the preview should open the existing detailed analytical view.

### Hours Worked by Programme

Use this exact heading rather than "Programme Hours".

Display a compact visual breakdown showing how the employee's working hours are distributed across programmes.

Include programme names, relevant hours and percentages where useful.

Do not repeat the top programme in a separate banner.

Clicking the card should reveal the detailed programme breakdown and contributing work activities.

### Work Entries

Keep this section collapsed by default.

Display a concise heading and relevant entry count.

When expanded:

- Initially show a maximum of two or three entries.
- Prioritise ongoing and blocked entries where relevant.
- Provide a View All action when additional entries exist.
- Preserve access to full descriptions and attachments.

Do not display the complete weekly activity list before the analytical information.

---

## 11. Individual Monthly view

The Monthly view should focus on understanding the employee's reporting consistency, outstanding hours and work contributions over the month.

### Information hierarchy

Display:

1. Relevant summary metrics.
2. Compact analytical previews.
3. Collapsible Work Entries.

### Summary metrics

Use the same dynamic metric system as the Weekly view.

Hide all irrelevant optional cards.

### Days Reported

Use a compact, clickable preview.

For example:

Days Reported
18 of 20

A small progress visual may be included if useful.

Do not display a full monthly reporting calendar by default.

The main timesheet already provides a complete monthly date grid.

Avoid duplicating it.

When the Days Reported card is clicked, open the existing detailed reporting information or reporting calendar.

Allow the user to investigate:

- Dates reported.
- Dates without reports.
- Leave dates.
- Outstanding hours.
- Individual daily records.

Reuse existing components.

### Hours Worked by Programme

Display a compact programme allocation preview.

Allow the user to open a more detailed breakdown when required.

### Work Patterns

Remove the existing Work Patterns card from the default monthly summary.

Information such as the highest average working day and primary work location is not sufficiently important to occupy prominent space.

Preserve useful work-pattern analysis within a deeper analytical layer where appropriate.

Do not make broad conclusions from insufficient observations.

### Work Entries

Keep the section collapsed by default.

When expanded, initially display two or three relevant entries.

Provide View All and existing filtering capabilities where appropriate.

The user should understand their month before reading individual work descriptions.

---

## 12. Supervisor workspace

Preserve the supervisor's two-page navigation:

- Overview
- Analytics & Reports

This refinement should primarily focus on the Overview page.

Do not introduce additional navigation items.

The supervisor's primary needs are:

- Understand who has reported.
- Understand what staff members are working on.
- Identify reporting gaps.
- Identify ongoing work and challenges.
- Understand team working hours.
- Review individual staff details.

### Page header

Display:

Team Overview

Followed by the team name and team size.

Example:

Programmes · 10 team members

Display the selected reporting period once.

Do not repeat the team name beneath metric cards.

Do not create a separate Team Members summary card when the team size is already visible in the heading.

Preserve Daily, Weekly and Monthly period selection.

---

## 13. Supervisor Daily overview

Prioritise reporting information.

### Summary metrics

Use the following order:

1. Reports Received
2. Awaiting Reports or Missing Reports
3. Hours Worked
4. On Leave

Only display relevant cards.

For example:

Reports Received
7/9

Awaiting Reports
2

Hours Worked
48.5h

On Leave
1

The denominator for Reports Received must exclude staff who are on leave or otherwise not expected to report.

For today's view, use Awaiting Reports.

For elapsed reporting days, use Missing Reports.

Do not unnecessarily present current-day awaiting reports as overdue.

If no staff are on leave, hide On Leave.

If all expected staff have reported, hide Awaiting Reports.

If no reports have been received, provide a concise empty-state message and the applicable awaiting-report count.

### Card interactions

Where appropriate, make the cards useful shortcuts:

- Reports Received filters the staff list to staff who have reported.
- Awaiting Reports filters staff who have not reported today.
- Missing Reports filters applicable historical reporting gaps.
- On Leave filters staff on leave.
- Hours Worked opens the team work-hour breakdown.

Do not add separate pages for these interactions.

---

## 14. Supervisor Daily staff list

Simplify the staff table.

The default columns should be:

- Staff Member
- Hours Worked
- Work Summary

Retain the row action for opening the individual timesheet or staff details.

### Staff Member

Display:

- Profile image or initials.
- Staff name.
- Job title.
- Leave tag when applicable.

### Hours Worked

Display the actual hours reported.

A subtle progress indicator can communicate accounted-for hours against expected hours where useful.

Do not display a progress percentage for staff on leave or non-working days when no work reporting is expected.

Keep the presentation compact.

### Work Summary

This is an important column and must remain.

Display a meaningful snippet of the work reported by the staff member.

For example:

Monitoring data validation
MNH Systems Strengthening · +1 more

Do not display an unnecessarily long description.

Allow the supervisor to access the complete work records by clicking the staff row.

When no work has been reported, display:

- Awaiting Report — for an open current reporting day.
- Not Reported — for an elapsed eligible working day.

For leave-covered days, do not display Awaiting Report or Not Reported.

### Remove redundant columns

Remove the standalone Work Entries column.

Remove the standalone Reporting Status column where the relevant information is already conveyed through Hours Worked and Work Summary.

Preserve the ability to filter staff using reporting status even if that status no longer occupies a separate column.

Do not introduce a separate Leave column.

### Leave indicator

Display a small, muted red Leave tag beside the staff member's name.

Prefer the word Leave over the letter L in a staff list because it is immediately understandable.

The tag must be independently clickable.

Clicking it should open the appropriate leave details.

Clicking the remaining staff row should continue opening the existing individual timesheet.

Ensure the leave-tag interaction does not accidentally trigger the staff-row action.

---

## 15. Supervisor Weekly and Monthly overview

Reduce the existing text-heavy summary cards.

### Primary metrics

Use the following priority:

1. Reports Received
2. Outstanding Hours
3. Hours Worked

Display Overtime and Leave only when present and useful.

Do not force the number of cards to be four, five or six.

### Reports Received

Prefer a straightforward count against the expected number of daily staff reports.

Example:

Reports Received
4/49

A subtle progress bar may be used.

The percentage can be available through a tooltip or detailed breakdown.

Do not use unexplained percentages as the only representation.

Ensure the denominator represents expected daily staff reports, not calendar days, total staff members or activity entries.

Exclude recorded leave and non-working days.

### Remove unnecessary secondary content

Remove previous-period comparisons from the supervisor Overview summary cards.

Remove repetitive supporting descriptions.

Move meaningful historical comparisons to Analytics & Reports.

Preserve the actual analytical functionality.

Do not compare incomplete periods against complete periods without appropriate qualification.

### Weekly and monthly staff list

Use the following default columns:

- Staff Member
- Hours Worked
- Days Reported
- Outstanding Hours

Retain the existing row action.

Use the complete heading Outstanding Hours, not simply Outstanding.

Use Days Reported, not simply Reporting.

For Days Reported, display a meaningful count:

2 of 4 days

An optional progress indicator may accompany the count.

If no reporting days are expected, show an appropriate Not Applicable state.

### Leave presentation

Display leave beside the staff member's name.

For a historical weekly or monthly period, show the relevant leave duration, for example:

1 day leave

3 days leave

Do not simply label the employee On Leave for an entire reporting period when they were only on leave for part of that period.

Clicking the tag should reveal the associated leave dates.

Do not display a dedicated Leave column.

### Additional information

Overtime, activity counts and detailed work descriptions should remain accessible through individual details and analytical drill-downs.

Do not overcrowd the default period-based staff table.

Preserve sorting, search and reporting-status filters.

---

## 16. Mandatory terminology standard

Review all user-facing wording within the affected interfaces.

Use clear, natural, professional British English.

Preferred terminology:

- Daily Log
- Timesheet
- Activity Title
- Work Description
- Hours Spent
- Save Activity
- Work Summary
- Work Entries
- Hours Worked
- Regular Hours
- Outstanding Hours
- Hours Remaining
- Overtime
- Leave
- Ongoing Work
- Blocked Work
- Reports Received
- Awaiting Reports
- Missing Reports
- Not Reported
- Days Reported
- Hours Worked by Day
- Hours Worked by Programme
- Team Members
- View Details
- View All
- Export

Avoid ambiguous or unnecessarily technical wording, including:

- Total Recorded
- Scheduled: 8.5h
- Partially Reported
- Outstanding
- Reporting
- Daily Hours
- Programme Hours
- Staff-days
- Where the time went
- Worth a look
- The day went mostly on
- No Work Report
- Select to view
- The earlier period

Do not shorten a label to the point where its meaning becomes unclear.

For example:

"Outstanding Hours" is better than "Outstanding".

"Days Reported" is better than "Reporting".

"Hours Worked by Programme" is better than "Programme Hours".

Review wording proactively beyond these examples.

Do not use different terminology for the same calculation in different areas of the application.

---

## 17. Mandatory business rules

Preserve the existing business logic and verify that the new presentation does not introduce calculation errors.

### Leave

Recorded leave must never contribute to:

- Outstanding Hours.
- Missing Reports.
- Expected reporting days.
- Incomplete reporting.

Leave must not inflate:

- Hours Worked.
- Regular Hours.
- Overtime.
- Programme contributions.

Calculate leave separately.

Changing the visual presentation of leave must not change its treatment in the database or analytical calculations.

### Outstanding Hours

Calculate outstanding hours independently for each employee and eligible elapsed working day.

Outstanding Hours = MAX(0, Expected Reporting Hours − Hours Worked)

Expected Reporting Hours must exclude hours covered by valid leave.

Overtime on one date must not cancel outstanding hours on another date.

Excess hours from one employee must not cancel outstanding hours belonging to another employee.

Future working days must not count as outstanding.

Preserve the configured reporting cut-off.

### Reporting

A day with a valid work report counts as a reported day, even if the employee has not reported all their expected working hours.

Days Reported and hours accounted for are different measurements.

Do not confuse activity entries with daily reports.

An employee recording three activities on one date has reported one working day, not three reporting days.

### Activity status

Ongoing Work and Blocked Work represent the relevant recorded activities.

Do not interpret completed activity records as completed programmes or verified staff productivity.

### Consistency

Ensure that all calculations remain consistent across:

- Daily Log.
- Timesheet.
- Individual Daily, Weekly and Monthly summaries.
- Supervisor Overview.
- Existing executive views.
- Analytics.
- PDF and Excel exports.

---

## 18. Design and interaction standards

Maintain the existing premium, Linear-inspired design direction.

Use:

- Inter typography.
- Existing indigo accent.
- Neutral backgrounds.
- Subtle borders.
- Consistent spacing.
- Compact, readable tables.
- Premium centred modals.
- Clear calendar controls.
- Consistent dropdown components.
- Meaningful hover and focus states.
- Responsive layouts.

Avoid:

- Excessive empty space.
- Oversized empty panels.
- Unnecessarily large cards.
- Decorative icons on every metric.
- Repeated information.
- Scrolling information banners.
- Text-heavy metric cards.
- Unclear chart headings.
- Excessive status indicators.
- Unnecessary columns.
- Fixed card counts.
- Unnecessary visual complexity.

Clickable cards and rows must communicate that they are interactive.

Preserve accessible keyboard navigation, focus handling and readable colour contrast.

Maintain the Onion Approach when opening deeper analytical information.

Do not stack an uncontrolled number of modals.

Preserve selected dates, filters and scroll positions when returning from deeper information layers.

---

## 19. Reusable component requirements

Avoid implementing these refinements independently on every page.

Where appropriate, centralise:

- Metric card rendering.
- Dynamic card visibility.
- Metric ordering.
- Reporting terminology.
- Leave tags.
- Reporting progress indicators.
- Period selectors.
- Individual timesheet details.
- Collapsible work-entry previews.
- Analytical preview cards.
- Modal navigation.
- Empty states.

Follow the existing application's architecture and naming conventions.

Do not introduce unnecessary abstractions or new dependencies simply for the sake of refactoring.

The same metric should behave consistently wherever it appears.

---

## 20. Scope boundaries

This iteration covers:

- WorkTrack product identity.
- Public landing page.
- Sign-in presentation.
- Staff navigation.
- Daily Log.
- Main Timesheet.
- Shared individual Daily, Weekly and Monthly details.
- Supervisor Daily, Weekly and Monthly Overview.
- Shared component and terminology refinements.

Do not undertake a complete executive interface redesign yet.

However, shared components used by the executive must remain functional and consistent.

Preserve the existing Executive Overview and Analytics & Reports capabilities until the next dedicated review.

Do not introduce:

- New administration pages.
- New HR functionality.
- New leave approval workflows.
- New navigation items.
- Unrequested reporting modules.
- A full multi-tenant management system.

Preserve all existing staff, supervisor and executive accounts, permissions, work records, leave records, attachments, programmes and reporting data.

Do not regenerate demonstration data.

---

## 21. Implementation sequence

### Phase 1 — Application review

Inspect the existing screens and shared components.

Identify redundant wording, information, cards and columns.

Identify any existing calculation or permission inconsistencies relevant to this refinement.

### Phase 2 — Product branding

Update the navigation branding, landing page, dashboard illustration and organisation configuration.

### Phase 3 — Shared summary components

Implement dynamic metric visibility, consistent ordering, simplified card content and adaptive layouts.

### Phase 4 — Staff experience

Rename My Records to Daily Log.

Improve wording, layout and empty states.

Refine the main Timesheet summary.

### Phase 5 — Individual detail views

Refine Daily, Weekly and Monthly information hierarchy.

Move analytical previews above work entries.

Implement collapsible work-entry previews.

Remove repetitive banners and duplicated calendars.

### Phase 6 — Supervisor Overview

Simplify summary metrics.

Refine Daily, Weekly and Monthly tables.

Introduce contextual leave tags.

Preserve reporting filters and individual drill-down functionality.

### Phase 7 — Quality assurance

Test the affected functionality, calculations, permissions and responsive layouts.

Review the application visually from the perspective of an actual staff member and supervisor.

---

## 22. Acceptance criteria

The implementation is complete when:

- The product is consistently identified as WorkTrack.
- Unnecessary TA Connect branding has been removed.
- The landing page preview reflects the current application.
- The staff navigation contains Daily Log and Timesheet.
- Summary cards hide irrelevant zero-valued metrics.
- Remaining cards reflow naturally.
- Summary cards contain clear titles and meaningful values without unnecessary explanations.
- Daily detail views prioritise relevant metrics and work activities.
- Weekly and Monthly analytical previews appear before detailed work entries.
- Weekly and Monthly work entries are collapsed by default.
- Expanded work-entry previews initially show no more than three records.
- The Monthly summary does not duplicate the full timesheet calendar.
- Detailed reporting calendars remain accessible when requested.
- Supervisor team size and team name are not unnecessarily repeated.
- Supervisor Daily tables retain meaningful work summaries.
- Redundant Work Entries and Reporting Status columns are removed from the default Daily staff table.
- Weekly and Monthly tables use clear column headings.
- Leave is displayed contextually beside staff names rather than in a separate column.
- Leave tags open the correct leave details.
- Leave is excluded from Outstanding Hours and Missing Reports.
- Reporting coverage uses the correct eligible reporting denominator.
- Current-day reporting is distinguished from historical reporting gaps.
- Existing activity records, attachments, leave and timesheet exports continue to work.
- Role permissions remain correct.
- Existing Executive functionality remains operational.
- No unnecessary pages or new navigation items have been introduced.

---

## 23. Final implementation expectation

Do not approach this task as a mechanical list of UI changes.

Approach it as a professional product refinement exercise.

Evaluate the interface from the perspective of the person using it.

If you identify additional confusing wording, unnecessary information, duplicated components or poor information hierarchy within the affected screens, resolve those issues where doing so is consistent with this specification.

Do not introduce speculative features or silently change established business rules.

At the end, provide:

- A concise summary of the changes.
- Screenshots of the refined landing page.
- Screenshots of the Daily Log and Timesheet.
- Screenshots of the individual Daily, Weekly and Monthly detail views.
- Screenshots of the supervisor Daily, Weekly and Monthly Overview.
- Any additional usability improvements identified and implemented.
- Calculation and permission tests performed.
- Any unresolved issues or decisions requiring further review.

Do not claim functionality has been completed until it has been implemented and tested.

The objective is not simply to make WorkTrack visually attractive.

The objective is to make WorkTrack intuitive, functional, reliable and genuinely helpful.

**Show what matters. Reveal what is needed. Remove what adds no value.**
