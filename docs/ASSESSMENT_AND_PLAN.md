# TA Connect WorkTrack: repository assessment and plan

1 December 2026. Responds to [the brief, v0.3](BRIEF_v0.3.txt). Written before building; what is built now is recorded in the [README](../README.md).

Source assessed: WorkTrack, commit `e388700` (Next.js 16, React 19, Drizzle and Postgres, Auth.js, Tailwind 4, exceljs). The same stack is kept.

## 1. What can be reused

| Brief area | WorkTrack today | Plan |
|---|---|---|
| Daily work logging | Hourly start and end slots, breaks, overtime flags | **New record model:** date, programme, title, description, minutes, status, location, outcome, blocker. Reuse form patterns, confirmation cards and audit |
| Attachments | Private storage, 10 MB limit, type checks, authorised downloads | Reuse; add the 5-file limit, replace and upload progress |
| Sign-in | Microsoft Entra only; the test sign-in is blocked in production builds | **New:** password sign-in for seeded accounts, and password change |
| Roles | Staff, HR, Chairman, administrator, owner | Staff and Executive only |
| My Records | Exists | Adapt |
| Profile | Name, photo, job title | Add staff ID, department, email, programmes, password |
| Timesheet | **None** (only a list export to Excel) | New calculation service, monthly grid, XLSX with formulas, PDF through a print layout |
| Review and sign-off | Review exists on tasks, not on timesheets | New if wanted; build last |
| Executive Overview | Team board and a day view per person | Closest match; adapt |
| Analytics | Grouped reports, filters, drill-down, XLSX, CSV, print | Keep filters, grouping, drill-down and export; add trends, comparisons, coverage and charts |
| Forecasts, insights, heatmap | **None** | New |

Not carried over: administration, invitations, Help & Support, teams and tasks, breaks, the timer, Microsoft integrations, mobile APIs, earlier migrations, backup and transition scripts. From the analytics: overlapping-time and break measures, client views and labels for older records.

Reused largely as it is: the local development database and file storage, the guard that refuses the live database, Lagos time handling, notification cards.

## 2. Approach

- **New project, same stack, clean database schema.** The brief asks to reuse existing entities. WorkTrack's tables are built around time slots, teams, tasks and 27 migrations of history, so one clean schema is safer and simpler. Reusable code is copied in.
- **Isolated:** own folder and Git repository without WorkTrack's history, own database and ports so both apps can run, own secrets. No live data, client names or staff names are copied. Nothing is pushed without approval.
- One calculation service feeds the screens, analytics, timesheets and exports, with tests for the brief's examples.

## 3. Build order

| Step | Delivers |
|---|---|
| 1 Foundation | Project, schema, made-up data (36 staff, several months of records), password sign-in, both navigation shells |
| 2 Staff | Daily page, log, edit and delete, attachments, My Records, profile |
| 3 Executive Overview | Reporting status for all staff, filters, person drawer with evidence |
| 4 Timesheets | Monthly view for both roles, XLSX, print or PDF |
| 5a Analytics | Organisation, time, staff and programme figures, drill-down, export |
| 5b Analytics | Forecasts, insights, heatmap, review and sign-off |
| 6 Finish | Acceptance tests, phone layouts, demo rehearsal, README |

If time is short, 5b waits. Anything unfinished is listed as unfinished, not shown as a placeholder.

## 4. Mismatches and open items

1. The visual reference mentioned in the brief has not been received. The brief's written layout will be followed.
2. No logo has been supplied. A text wordmark will be used unless TA Connect's website logo is approved for the demo.
3. Programme names need checking. The public site also links primary health care and rotavirus programmes that are not in the brief's list; EMBRACE and TEAM-OB/NEO were not among the programme page links seen.
4. The timesheet workbook has total formulas that point at the wrong columns, and it holds a named person's details. Only the layout is used.
5. A demo run on this computer needs nothing more. A demo link on the internet needs a new database, file storage and hosting account.

## 5. Defaults used unless changed

- Any past date can be edited; future dates are refused.
- Overtime is calculated per person per day. Programme and location views show recorded hours only.
- Today counts toward actual hours but not toward forecast rates or reporting gaps.
- Forecasts need 5 completed working days and at least 60% reporting coverage (the 60% is a proposal; the brief sets no figure).
