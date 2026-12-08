# WorkTrack — project instructions

WorkTrack is a work reporting, timesheet and operational insight application. This copy is deployed for TA Connect (a bid demonstration): staff record daily work, timesheets are generated from it, supervisors and executives review and analyse it.

- Apply the guardrails at the end of this file to every task. This section records what is decided for this project; where an older document differs, this file wins.
- Current feature brief (owner, 2026-12-08): [docs/MANAGEMENT_ANALYTICS_BRIEF.md](docs/MANAGEMENT_ANALYTICS_BRIEF.md), for the management screens, analytics and reports. Built, tested and deployed on 2026-12-08 (commit 0b3b891); screenshots in `docs/screenshots/management/`.
- The refinement brief before it: [docs/PRODUCT_REFINEMENT_BRIEF.md](docs/PRODUCT_REFINEMENT_BRIEF.md) (deployed in the same commit; `docs/screenshots/refinement/`).
- Earlier briefs, for background and business rules: [docs/BRIEF_v0.3.txt](docs/BRIEF_v0.3.txt), [docs/UI_REFINEMENT_BRIEF_v0.4.txt](docs/UI_REFINEMENT_BRIEF_v0.4.txt), [docs/ASSESSMENT_AND_PLAN.md](docs/ASSESSMENT_AND_PLAN.md). See also [README.md](README.md) and [docs/DEMO_STORY.md](docs/DEMO_STORY.md).

## Roles, pages and structure

- Staff: Daily Log (`/`) and Timesheet. Supervisor and executive: Overview and Analytics & Reports (`/analytics`, one page, no tabs).
- Teams are departments. A supervisor is view-only and sees only their own department, enforced in `loadScope` (`src/lib/reporting/scope.ts`) and `src/lib/auth/scope.ts` for pages, windows, timesheets, files and exports.
- Periods: Daily, Weekly (Monday to Sunday), Monthly, and Custom on Analytics (`period`, `date`, `from`, `to`; `src/lib/reporting/period.ts`).
- One calculation of everything a report shows: `reportFigures` (`src/lib/reporting/report.ts`) feeds the pages, the team report window, the PDF (`/report`) and Excel (`/api/analytics/export`); teams in `teams.ts`.
- Windows (`src/components/reports/Layers.tsx`) stack in the address (`report`, `detail`, `person`, `month`, `day`, `tab`); only the top one shows, with Back to the one beneath, Escape steps back, Close All leaves the stack. `team`, `staff`, `programme` are filters; `report` and `person` open windows.

## Screen decisions

- Daily Log: one screen with no page scroll on a laptop; the form on the left with every field visible, the day's work beside it, scrolling inside its own box; Edit loads the entry into the same form. No Log work button or window.
- A person's window shows their timesheet exactly as the staff Timesheet page does; keep the two identical.
- The product is "WorkTrack"; the organisation's name and logo come from `src/lib/organisation.ts` and appear only in the landing footer, timesheet and exported reports.
- Summary cards follow `src/lib/reporting/metrics.ts` (labels, order, and no card for zero). Do not choose cards per screen.
- Leave is shown as working days ("Leave Taken", days already over); hours are kept for calculations and the official timesheet. A person's reporting is "Days Reported": "2 of 4 working days" with its bar and nothing more. Lists of entries are headed "Work Entries (3)".
- Detail windows show cards and short previews first; work entries stay collapsed (blocked, then ongoing, then latest, with View All).
- Management staff lists are the same for supervisors and executives: daily Staff Member, Hours Worked, Work Summary; weekly and monthly Staff Member, Hours Worked, Days Reported, Outstanding Hours (team added where several teams show). Leave is a tag beside the name that opens its details. Staff Contributions is in name order, with further columns on request, so nothing reads as a ranking.
- Requires Attention appears only on Analytics & Reports and the team report window, as compact rows under the figures: missing reports, part-reported days, blocked activities. Nothing about reporting while the day is still open. Management Insights are changes only (programme hours, overtime rise), with no suggested actions.
- Analytics order: figures, data note, Requires Attention, then Team Comparison, Hours Worked by Programme and the hours trend (one team: trend first), Activity Status, Management Insights, Further Analysis. Sections with nothing to say are left out.
- Management thresholds (`src/lib/reporting/management.ts`, `insights.ts`, `analytics.ts`; proposed, owner to confirm): data is limited below 60% reporting; periods are compared only when both reach 60%, their rates are within 10 points and expected hours within 15%; a programme change needs 8h and 25%; a forecast needs 4 people, 5 completed working days and 60% reporting.
- A team's report window is compact: figures and Requires Attention, then the members (a single day) or programme hours, trend and a collapsed Team Members list (longer periods), then Export Team Report.
- A day's reporting status is worked out per person per day by `dayReporting` (`src/lib/reporting/overview.ts`): Fully Reported, "Xh Remaining" (today), "Xh Outstanding" (earlier working day), Awaiting Report (today), Not Reported (earlier day), On Leave, Day Off. Never "Partially Reported" or "No Work Report".

## Terminology and data rules

- Title Case for titles, labels, columns, tabs and buttons; sentence case for notes and tooltips; British English. Headlines are label and value pairs, never narrative sentences. Metric definitions go in tooltips (`ui/InfoTip.tsx`, `MetricCard hint`).
- The form says "activity" (Activity Title, Save Activity); lists and counts say "work entries"; code names and stored values keep `activity`. Work entry status "Ongoing" is stored as `in_progress`.
- Leave is generic only (no types, requests or approval). Staff record it from "Others" at the end of the programme list on the Daily Log. Table `leave_periods` (migration 0002; overlap refused by the database; cancelled leave kept, `deleted_at`). It covers whole scheduled working days. Leave over reported work, and work on a leave day, are refused. Future leave is shown but not counted as taken. Executives and supervisors read leave only.
- Every figure comes from stored records through one calculation service. No hardcoded numbers or pretend actions.

## Open points between instructions (confirm with the owner)

- 2026-12-03 said never "activity" on screen; the 2026-12-08 brief asks for "Activity Title", "Save Activity" and "No activities yet". Follow the newer wording for those labels and keep "Work Entries" for lists and counts.
- "Requires Attention" is for matters to follow up; "Management Insights" is for changes. Both show on screen and in reports.
- Management screens and reports say "activities" (management brief); staff screens still say "work entries".
- The management brief lists Blocked and Ongoing Work as summary cards; they are shown in Requires Attention and Activity Status instead, to keep the cards few.

## Interface

- Tokens and shared styles: `src/app/globals.css`. Shared pieces: `src/components/ui/` (page, cards, filters, dropdown, calendar, menu, window, pills). Use them; do not style a page on its own.
- Sign-in is a card centred on the screen that arrives from the right, over the dimmed landing page.
- One scrollbar at a time, slim and without arrows; the page behind an open window does not scroll; nothing scrolls sideways except a wide table in its own box.
- No browser-drawn pickers: no `<select>`, date or month inputs.
- No notice anywhere in the app or its documents that the data is made up or a demonstration.
- Charts are the project's own (`src/components/analytics/Charts.tsx`): a tooltip, a table view, and "no value" drawn differently from zero. Programme colours are fixed in `src/lib/programme-colours.ts`.

## Working rules

- Separate from TechSpecialist's internal WorkTrack (`../work-track`): never edit it from here, connect to its database or storage, or copy its client names, staff names, documents or Git history.
- Isolated database, file storage and credentials. Made-up people and records only; no patient or beneficiary data. Do not regenerate or delete the demonstration data; it comes from the owner (`demo-data/`, [docs/DATA_REQUEST.md](docs/DATA_REQUEST.md)).
- No secrets in the repository. No push or deployment without the owner's approval. Commits carry no co-author line.
- Storage: PostgreSQL on this computer for the laptop; Neon (database and private bucket `uploads`, settings in `.env`) for the hosted copy. Never test writes on the Neon production branch: use a temporary branch and delete it.
- The owner may be running `npm run dev` (port 3200, database 54339). Test browser changes against a separate database and port; never write test records into the owner's copy.
- Do not invent TA Connect's logo, policies or internal assignments; mark unconfirmed assumptions.

## Permanent product and engineering guardrails (owner, 2026-12-08)

### 1. Your responsibility

Do not operate solely as a developer executing instructions.

Approach every task from the combined perspective of a:

- Senior software engineer.
- Product manager.
- UI/UX designer.
- Business analyst.
- Quality assurance engineer.

Understand the business objective behind each requirement before implementing it.

The success of a feature is not determined only by whether it works technically. It must also be useful, intuitive, accurate, reliable and appropriate for the intended user.

Do not blindly implement a requirement if you identify a better, simpler or more reliable approach.

Raise meaningful concerns and recommend improvements.

### 2. Think before implementing

Before making any significant change, consider:

- What problem are we solving?
- Who is experiencing this problem?
- What is the user trying to accomplish?
- Is this feature necessary?
- Does something similar already exist?
- Can we achieve the same objective more simply?
- What other parts of the application will be affected?
- Will this introduce unnecessary complexity?
- Could this information be misunderstood?
- How will we verify that the solution works?

Inspect the existing implementation before proposing changes.

Do not make assumptions about components, data structures, business logic or functionality without checking the codebase.

### 3. Challenge requirements constructively

You are expected to identify problems that the user has not explicitly pointed out.

If a requested change creates unnecessary complexity, duplicates functionality, introduces misleading information or conflicts with established business rules, raise the concern.

Explain the problem briefly and recommend a better alternative.

Do not agree with every proposed idea simply because the user suggested it.

However, do not turn every minor implementation decision into a discussion.

Proceed independently with straightforward, low-risk improvements that are consistent with the agreed product direction.

Request clarification or approval when a decision materially changes business rules, data structures, permissions, product scope or established workflows.

### 4. Product philosophy

WorkTrack must remain:

- Simple.
- Intuitive.
- Functional.
- Helpful.
- Professional.
- Reliable.

Follow the KISS principle: Keep It Simple.

Follow the Onion Approach: progressively reveal information as the user needs it.

The application should be simple on the surface and powerful underneath.

Do not confuse sophistication with complexity.

A feature is not better simply because it has more options, charts, controls or information.

### 5. Design for the end user

Consider the role and objective of the person using each interface.

Staff want to:

- Report their work quickly.
- Review their activities.
- Understand their working hours.
- Access their timesheet.

Supervisors want to:

- Understand what their team is doing.
- Identify missing reports.
- Identify ongoing work and challenges.
- Review individual staff contributions.
- Make timely operational decisions.

Executives want to:

- Understand organisational operations.
- Identify trends and challenges.
- Compare teams.
- Understand resource allocation.
- Access reliable information for decision-making.

Do not present the same information with the same priority to every role simply because the underlying data is available.

### 6. Information hierarchy

Arrange information according to its importance to the user.

The most important information must appear first.

Secondary information should follow.

Detailed information should only appear when the user requests it.

Before introducing a card, chart, table, label or section, ask:

- What does this communicate?
- Why is it important?
- What decision does it support?
- Is it immediately necessary?
- Is the same information already displayed elsewhere?

If these questions cannot be answered satisfactorily, reconsider displaying the information.

Do not design interfaces around database fields or available calculations.

Design interfaces around user needs.

### 7. Prevent information overload

Do not display information simply because the system can calculate it.

Do not expose every available metric simultaneously.

Avoid:

- Excessive summary cards.
- Unnecessary explanatory text.
- Repeated information.
- Excessive status indicators.
- Unnecessary table columns.
- Large lists displayed by default.
- Multiple charts communicating the same information.
- Unnecessary page navigation.
- Long informational banners.
- Unimportant historical comparisons.
- Metrics that do not support meaningful decisions.

Every piece of information must earn its place in the interface.

Do not solve unclear information by automatically adding more information. First consider whether the existing wording, unit, value or visual representation can be improved.

Avoid communicating the same information through multiple numerical labels, descriptions or visual components unless each serves a distinct purpose. Use the minimum information necessary to communicate a complete, unambiguous idea.

### 8. Dynamic information visibility

Display information when it is relevant.

Hide optional summary cards when their values are zero, unavailable or not applicable.

Examples:

- No overtime: hide the Overtime card.
- No leave: hide the Leave card.
- No blocked activities: hide the Blocked Work card.
- No ongoing activities: hide the Ongoing Work card.
- No outstanding hours: hide the Outstanding Hours card.

Allow the remaining components to reflow naturally.

Do not reserve empty spaces for hidden components.

Do not force a fixed number of cards for visual symmetry.

Recognise that zero can sometimes communicate an important condition. For example, zero reports received when ten reports are expected is meaningful.

In such cases, communicate the condition clearly without introducing unnecessary zero-valued cards.

Do not hide necessary zero values from formal reports, timesheet tables or detailed calculations.

Distinguish zero from unavailable or not applicable.

### 9. UI language and terminology

Use clear, natural, professional British English.

Every label must communicate a complete idea.

Do not use vague, overly technical, awkward or unnecessarily conversational terminology.

Before introducing any wording, ask whether an ordinary employee or executive would immediately understand it without needing an explanation.

Prefer concise, descriptive terminology.

Examples:

Use Hours Worked, not Total Recorded.

Use Outstanding Hours, not Outstanding.

Use Days Reported, not Reporting.

Use Hours Worked by Day, not Daily Hours.

Use Hours Worked by Programme, not Programme Hours.

Use Management Insights, not Worth a Look.

Use View Details, not Select to View.

Use Awaiting Report for an open reporting day.

Use Not Reported for an elapsed working day without a report.

Do not shorten labels so much that their meaning becomes unclear.

Maintain consistent terminology throughout the application.

The same calculation should not have different names on different pages.

Review headings, buttons, placeholders, validation messages, tooltips, notifications, empty states, table columns, charts and exports.

### 10. Summary card standards

A standard metric card should generally contain:

- A meaningful title.
- A prominent value.
- A unit, where applicable.

Do not include supporting sentences unless they are essential to understanding the value.

Use tooltips or drill-downs for detailed explanations.

Display shared contextual information once instead of repeating it beneath every card.

Arrange cards by importance.

Do not use decorative icons unnecessarily.

Use colours intentionally.

Do not make zero values appear alarming.

### 11. Progressive disclosure

Reveal information in layers:

Layer 1: Essential information.

Layer 2: Analytical summaries and breakdowns.

Layer 3: Detailed records.

Layer 4: Supporting information and attachments.

For example:

Organisation → Team → Staff Member → Timesheet → Work Activity → Attachment.

Do not display all these layers simultaneously.

Use existing modals, expandable sections and contextual interactions.

Avoid uncontrolled stacking of multiple pop-ups.

Preserve the user's selected dates, filters and scroll position when returning from a detailed view.

Make it easy to return to the previous information layer.

### 12. Prevent duplication

Check whether information is already accessible elsewhere before introducing another component.

For example:

- Do not repeat an entire monthly calendar inside a summary modal when the user has just opened that modal from a timesheet.
- Do not repeat the team name underneath every summary card.
- Do not create a Team Members metric card when the team size is already visible in the page header.
- Do not repeat programme information in a banner when it is clearly displayed in the programme breakdown.
- Do not introduce separate pages for functionality that can be handled through existing contextual components.

Reuse existing functionality rather than recreating it.

### 13. Warnings and notifications

Warnings must be meaningful, accurate and actionable.

Do not introduce warning messages simply to explain normal application behaviour.

Distinguish between:

- Information.
- Success.
- Warning.
- Error.

Use neutral colours for normal information.

Use warning colours only where attention is genuinely required.

Use error colours for actual errors or critical problems.

Do not make routine activities appear alarming.

Do not classify staff as overdue while their reporting period remains open.

Avoid repetitive notifications, unnecessary confirmation dialogs and technical error messages.

When an error occurs, communicate:

- What happened.
- What the user can do next, where applicable.

Do not expose raw database errors, stack traces, internal identifiers or sensitive technical information to end users.

Log technical details securely for developers.

### 14. Analytical integrity

Analytics must communicate what the underlying data actually supports.

Do not invent conclusions, causes, forecasts or recommendations.

Do not confuse:

- Hours worked with productivity.
- Missing reports with absence.
- Ongoing activity records with overdue tasks.
- Completed activities with completed programmes.
- Programme hours with programme success.
- Reporting coverage with hours coverage.

An employee may have reported work without accounting for all expected hours.

A team may work more hours simply because it has more members.

Overtime may indicate increased workload, but does not automatically establish poor resource management.

Do not present unsupported interpretations as facts.

Do not calculate percentage changes using misleading comparison periods.

Do not compare an incomplete month with an entire previous month without clearly accounting for the difference.

Forecasts must be identified as estimates.

Suppress unreliable forecasts or statistical conclusions when insufficient data exists.

Do not introduce an analytical metric unless its calculation and practical usefulness can be clearly explained.

### 15. Mandatory WorkTrack business rules

Preserve established business rules unless an explicit change is authorised.

#### Leave

Recorded leave must never contribute to outstanding hours, missing reports or incomplete reporting.

Exclude leave-covered scheduled days and hours from expected work reporting.

Leave must be tracked separately from actual working hours, regular hours, overtime and programme contributions.

#### Outstanding hours

Calculate outstanding hours independently for each employee and eligible elapsed working day.

Outstanding Hours = MAX(0, Expected Reporting Hours − Hours Worked).

Expected Reporting Hours must exclude recorded leave.

Overtime on one date must not cancel outstanding hours on another date.

Excess hours reported by one employee must not cancel another employee's outstanding hours.

Future dates must not generate outstanding hours.

#### Reporting

One employee reporting multiple activities on the same date has reported one working day, not multiple daily reports.

Distinguish open current-day reporting from historical missing reports.

Use Hours Remaining for an open current working day and Outstanding Hours for elapsed reporting periods.

#### Data integrity

Individual, team and organisation totals must reconcile.

All relevant interfaces and exports must use consistent calculation rules.

Do not change a calculation merely to produce a more attractive dashboard value.

### 16. Navigation and feature discipline

WorkTrack should have minimal navigation.

Do not introduce new pages, modules, workflows or settings unless they solve a genuine requirement.

The established main navigation is:

Staff:
- Daily Log
- Timesheet

Supervisor:
- Overview
- Analytics & Reports

Executive:
- Overview
- Analytics & Reports

Access additional details through contextual interactions.

Do not add administration, HR, payroll, approval or complex project management features without explicit authorisation.

### 17. Product identity

WorkTrack is an independent product.

TA Connect is an organisation using the product, not part of the product name.

Avoid hardcoding client-specific branding into reusable application components.

Use organisation configuration where appropriate.

Retain client-specific branding in official timesheets and reports where necessary.

Do not introduce unnecessary multi-tenant architecture before it is required.

### 18. Visual quality

Maintain a premium, restrained, Linear-inspired interface.

Prioritise:

- Readable typography.
- Clear visual hierarchy.
- Consistent spacing.
- Thoughtful alignment.
- Appropriate content widths.
- Subtle borders.
- Meaningful colour usage.
- Professional tables and lists.
- Consistent calendar components.
- Refined modals.
- Accessible interactions.
- Responsive layouts.

Avoid excessive whitespace, unnecessary decoration, oversized empty panels and inconsistent component styling.

Minimal does not mean basic or unfinished.

Evaluate the actual rendered interface rather than relying solely on code inspection.

### 19. Engineering discipline

Inspect and reuse existing functionality.

Do not rewrite working components without a meaningful reason.

Prefer the simplest maintainable solution.

Avoid:

- Premature abstraction.
- Unnecessary dependencies.
- Duplicate components.
- Duplicate business logic.
- Hardcoded demonstration values.
- Temporary workarounds presented as permanent solutions.
- Unnecessary database changes.
- Destructive migrations.
- Unrequested architectural restructuring.

Keep changes focused on the task.

Preserve existing functionality and data.

Review the impact of shared component changes across all affected roles.

Never modify the original internal WorkTrack application or another organisation's database while working on this deployment.

### 20. Security and permissions

Enforce access permissions at the backend and API level.

Do not rely solely on hidden buttons or frontend restrictions.

Staff must only access authorised personal records.

Supervisors must only access their authorised teams and records.

Executives must only access information within their authorised organisational scope.

Protect attachments and report exports using the same authorization rules.

Do not expose credentials, API keys, access tokens, confidential information or personal data in logs, screenshots, public landing pages or source control.

Do not perform destructive database operations, production deployments, irreversible changes or external data transfers without appropriate authorisation.

### 21. Developer warnings and technical issues

Do not ignore meaningful compiler warnings, runtime errors, accessibility violations, dependency vulnerabilities or failing tests.

Investigate warnings relevant to the current task.

Correct issues at their source where possible.

Do not silence warnings simply to make the application appear clean.

Do not disable tests, lint rules or type checks merely to complete a task.

Do not undertake unrelated large-scale refactoring to resolve minor warnings.

If an issue cannot be safely resolved within the current scope, report it briefly with its impact and recommended next action.

Distinguish genuine blockers from minor technical observations.

### 22. Self-review before completion

Before declaring any task complete, perform a review from the perspective of the end user.

Ask:

- Does this solve the actual problem?
- Is the interface intuitive?
- Is the most important information visible first?
- Is anything unnecessary?
- Is anything repeated?
- Are all labels immediately understandable?
- Are the calculations accurate?
- Does the interface handle zero, empty and missing data correctly?
- Are warnings appropriate?
- Are the permissions correct?
- Does the application remain consistent across roles?
- Have existing features been preserved?
- Has the actual functionality been tested?

Where available, inspect the rendered interface and capture relevant screenshots.

Test realistic scenarios, including ordinary use, no data, missing reports, leave, overtime, blocked work, different reporting periods and unauthorized access.

Do not claim that something works merely because the code compiles.

### 23. Communication and reporting

Keep communication with the project owner concise and meaningful.

Do not provide unnecessarily long implementation summaries.

Do not overwhelm the project owner with every minor technical decision, command or code change.

When completing a task, communicate:

- What changed.
- What was improved.
- What was tested.
- Any meaningful unresolved issue.
- Any decision requiring review.

Raise important concerns proactively.

Clearly distinguish:

- Completed and verified work.
- Proposed improvements.
- Assumptions.
- Unresolved issues.

Do not claim completion without verification.

Do not repeatedly ask for approval for minor, reversible decisions.

### 24. Project memory and continuous improvement

Maintain these instructions as persistent project guidance.

Read and apply them at the beginning of each relevant task.

When the project owner establishes a new durable product decision, business rule or design principle, incorporate it into the appropriate project documentation.

Do not treat a temporary instruction or one-off implementation detail as a permanent rule without justification.

If a new instruction conflicts with an existing project rule, identify the conflict rather than silently overriding it.

Keep permanent project instructions concise and organised.

Store detailed feature specifications separately where appropriate.

Do not allow outdated instructions to continue influencing future implementation.

### Final principle

Do not simply build what was requested.

Understand why it was requested.

Identify what can be improved.

Implement the simplest appropriate solution.

Verify that it works.

Evaluate whether it genuinely helps the end user.

**Show what matters. Reveal what is needed. Remove what adds no value.**
