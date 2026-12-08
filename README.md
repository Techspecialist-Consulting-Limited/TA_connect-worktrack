# TA Connect WorkTrack (demonstration)

Staff record daily work and leave on the Daily Log and see their Timesheet. Supervisors (their own team) and executives (every team) have two pages: Overview (daily, weekly or monthly; executives see teams first, with a switch to staff) and Analytics & Reports (one page: figures, Requires Attention, team comparison for executives, hours worked by programme and over time, activity status, Management Insights, and further analysis on request: staff contributions, activity records, reporting details, overtime, leave, forecast and historical comparison). Clicking opens centred windows that stack: a team's report, a figure's breakdown, a person's monthly timesheet, then a day, week or month. Reports are generated as PDF (print to PDF) or Excel for the period, team, staff member and programme chosen. All people and records are made up. It runs on this computer, or against a Neon database and file storage.

## Run it

Needs Node.js 24 and PostgreSQL 17.

| Command | What it does |
|---|---|
| `npm install` | Install packages (first time) |
| `npm run setup` | Create the database and load `demo-data/` (safe to repeat; never overwrites) |
| `npm run demo` | Build and run as it should be presented, at http://localhost:3200 |
| `npm run dev` | Run for development, same address |
| `npm run stop` | Stop the database |
| `npm run demo:reset -- --confirm` | Delete the demonstration database and load the files again |

The first page is the public landing page; **Sign in** opens a card in the middle of it.

Sign-ins are written to `demo-logins.txt` (not committed): a featured staff account, the executive, and one shared password for the other staff accounts. A reset keeps the same passwords.

Use only one of `demo` or `dev` at a time.

## Neon

A second, hosted copy: PostgreSQL and a private file bucket (`uploads`, declared in `neon.ts`) in the Neon project `worktrack-TA-connect`. Settings are in `.env` (from `neon env pull`, never committed). The laptop demo is unaffected: it uses `.env.local`, which takes precedence.

| Command | What it does |
|---|---|
| `neon login`, then `neon env pull` | Fetch the settings on a new computer |
| `neon deploy` | Create the services declared in `neon.ts` |
| `npm run neon:setup` | Create the tables; load `demo-data/` only into an empty database |
| `npm run neon:start` | Build and run here against Neon, at http://localhost:3300 |

- The app uses `DATABASE_URL` (pooled) through `pg`; setup scripts use `DATABASE_URL_UNPOOLED`. It accepts no other hosted database.
- With the Neon database, attached files are kept in object storage; on a laptop, in PostgreSQL. Downloads always go through the app, which checks who is asking.
- Sign-ins are the same as in `demo-logins.txt`.

### Vercel

Pushing `main` deploys to https://ta-connect-worktrack.vercel.app.

Set `DATABASE_URL`, `AWS_ENDPOINT_URL_S3`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` (from `.env`) and a new `AUTH_SECRET`. Run the functions in Cleveland (`cle1`), next to the database. Vercel accepts requests up to 4.5 MB by default, so larger attachments (the app allows 10 MB) will fail there until uploads go straight to storage or the limit is lowered.

## Data

`demo-data/staff.csv` and `demo-data/work_logs.csv`, supplied by the owner (the request they were made from is in [docs/DATA_REQUEST.md](docs/DATA_REQUEST.md)). 36 staff, 1 executive, records from 1 October to 1 December 2026. The sample documents attached to records are generated at load time. The import checks every row and stops at any problem.

The records end on **1 December 2026**. On a later date, "today" shows no reports until some are added.

## Checks

```
npm run typecheck
npm run lint
npm test
```

The database tests create and remove their own database and are skipped when PostgreSQL is not running.

## How figures are worked out

Per person per date, in `src/lib/calc.ts`: Regular Hours = hours worked up to the day's expected hours; Overtime = above them; Outstanding Hours = below them. Totals add up the daily results. Scheduled day: Monday to Thursday 8.5 hours, Friday 6, weekend 0 (stored in the `settings` table).

- Leave: a day of recorded leave expects 0 hours. Screens and reports show Leave Taken in working days; the timesheet keeps leave hours. Expected reporting hours = scheduled hours less leave. Leave never counts as Hours Worked, programme hours or overtime, and a person on leave is not a missing report. Reporting Coverage = reported eligible working days / eligible working days (N/A when there are none).

- Coverage, standard and unreported hours cover completed days; today is excluded.
- Overview and Analytics follow the period chosen; reports and exports use the same one. Summary cards with a zero value are not shown (`src/lib/reporting/metrics.ts`).
- With a programme chosen, only recorded time is shown for it; overtime and coverage are N/A.
- Month-end projection: recorded to date plus the average completed working day for each working day left, less recorded future leave. Needs at least 4 people, 5 completed working days and 60% reporting.
- Requires Attention and Management Insights follow fixed rules in `src/lib/reporting/management.ts` and `insights.ts`. Periods that were not reported alike are not compared.

## Interface

Follows [docs/PRODUCT_REFINEMENT_BRIEF.md](docs/PRODUCT_REFINEMENT_BRIEF.md), [docs/MANAGEMENT_ANALYTICS_BRIEF.md](docs/MANAGEMENT_ANALYTICS_BRIEF.md) and the decisions in [CLAUDE.md](CLAUDE.md). Screenshots: `docs/screenshots/refinement/` and `docs/screenshots/management/`. Uses the browser's popover and dialog features, so use a current Edge, Chrome, Firefox or Safari (tested in Edge only). Dates are chosen from the calendar, by mouse or keyboard.

## Assumptions to confirm with TA Connect

Programme names and structure; staff assignments; the standard day (especially Friday); overtime policy; timesheet reviewer and sign-off; reporting deadlines; retention and security. The reporting, comparison and forecast thresholds are proposals.

## Not built

- Timesheet confirmation and executive review (the brief ranks it secondary). Signature lines are left blank.
- PDF is saved through the browser's print window; there is no separate PDF file export.
- The PDF report is a print-ready page saved through the browser's print dialog (Save as PDF); no PDF library is added.
- No TA Connect logo or visual reference was supplied; a text wordmark is used.
- Public holidays are not known to the system. Leave is generic (no leave types, requests or approval); the TA Connect workbook's leave classifications are not used yet.
