# TA Connect WorkTrack — project instructions

A web application for a client bid demonstration: staff record daily work, timesheets are generated from it, executives review it and analyse it.

- Scope baseline: [docs/BRIEF_v0.3.txt](docs/BRIEF_v0.3.txt). It supersedes earlier requirement documents. No modules or scope beyond it.
- Presentation and interaction (owner, 2026-12-01): [docs/UI_REFINEMENT_BRIEF_v0.4.txt](docs/UI_REFINEMENT_BRIEF_v0.4.txt). It governs how things look and behave on screen; business rules stay as built, and conflicts are raised, not silently changed.
- Assessment and build order: [docs/ASSESSMENT_AND_PLAN.md](docs/ASSESSMENT_AND_PLAN.md).
- Status (2026-12-01): steps 1 to 5 built, and the 0.4 interface refinement applied and tested (screenshots in `docs/screenshots/ui-0.4/`). Timesheet review and sign-off not built. Awaiting the owner's review. Nothing committed or pushed. See [README.md](README.md) and [docs/DEMO_STORY.md](docs/DEMO_STORY.md).
- Storage (owner, 2026-12-01): PostgreSQL on this computer, including attached files, for the laptop demo; and, on the owner's later instruction the same day, Neon (database plus private bucket `uploads`, settings in `.env`) for a hosted copy. See README "Neon". Never test writes on the Neon production branch: use a temporary branch and delete it.
- Demo data comes from the owner (made with ChatGPT to [docs/DATA_REQUEST.md](docs/DATA_REQUEST.md)) in `demo-data/`; the seed script imports it. Do not generate a separate storyline.
- The owner may be running `npm run dev` (port 3200, database 54339). Test browser changes against a separate database and port; never write test records into the owner's copy.

## Interface

- Tokens and shared styles: `src/app/globals.css`. Shared pieces: `src/components/ui/` (page, cards, filters, dropdown, calendar, menu, window, pills). Use them; do not style a page on its own.
- Sign-in is a card centred on the screen that arrives from the right, over the dimmed landing page (owner, 2026-12-01; replaces the brief's side drawer).
- One scrollbar at a time, slim and without arrows; the page behind an open window does not scroll; nothing scrolls sideways except a wide table in its own box (owner, 2026-12-01).
- No browser-drawn pickers: no `<select>`, date or month inputs.
- Reporting figures come before normal and overtime hours (owner).
- Each page shows the most important thing first (owner, 2026-12-01): "Worth a look" opens the Analytics overview; blocked work leads the daily overview; most missing reports lead the staff table.
- No notice anywhere in the app or its documents that the data is made up or a demonstration (owner, 2026-12-01).
- Charts are the project's own (`src/components/analytics/Charts.tsx`): a tooltip, a table view, and "no value" drawn differently from zero. Programme colours are fixed in `src/lib/programme-colours.ts`.

## Rules

- Separate from TechSpecialist's WorkTrack (`../work-track`): reuse its code by copying; never edit it from here, connect to its database or storage, or copy its client names, staff names, documents or Git history.
- Isolated demo database, file storage and credentials. Made-up people and records only; no patient or beneficiary data.
- No secrets in the repository. No push or deployment without the owner's approval.
- Every figure comes from stored records through one calculation service. No hardcoded numbers or pretend actions.
- Do not invent TA Connect's logo, policies or internal assignments; mark unconfirmed assumptions.
