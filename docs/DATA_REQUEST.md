Create demonstration data for a work-reporting application. Generate it with code and give me two downloadable CSV files (UTF-8, header row, text containing commas in double quotes): staff.csv and work_logs.csv.

All people and activities must be invented. Do not use real TAConnect staff names. No patient or beneficiary information.

staff.csv
Columns: staff_id, full_name, email, role, job_title, department, programmes
- 36 rows with role Staff, plus 1 row with role Executive.
- staff_id: TAC-D001 to TAC-D036 for staff, TAC-E001 for the executive.
- email: unique, ending @demo.taconnect.test
- department: Programmes, Monitoring and Evaluation, Finance, Grants and Partnerships, Operations or Communications. Empty for the executive.
- programmes: one to three of the programme names below, separated by semicolons. Empty for the executive.
- The first staff member is Amara Okafor, Programme Officer, department Programmes.

Programme names (use these exactly):
EMBRACE
TEAM-OB/NEO
MNH Systems Strengthening (Borno and Gombe)
RMNCHN Innovations & Health Reform Acceleration
Support to Safe Motherhood Unit - FMOH
Group Antenatal Care (G-ANC)
Internal Operations

work_logs.csv
Columns: staff_id, work_date, programme, title, description, duration_minutes, status, location, outcome, blocker, attachment_name
- Dates 2026-10-01 to 2026-11-30, format YYYY-MM-DD. Staff only.
- One row per activity, 1 to 3 activities per person per working day.
- Normal day: Monday to Thursday 510 minutes, Friday 360 minutes. Weekend work is rare.
- duration_minutes: multiples of 15. A person's total for one date never exceeds 1440.
- status: In progress, Completed or Blocked.
- location: Office, Field, Remote, Other, or empty.
- outcome: optional, one sentence.
- blocker: required when status is Blocked, otherwise empty.
- attachment_name: usually empty; on about 5% of rows an invented file name ending .pdf or .csv.
- Make it realistic: some missing days, some overtime and short days, a few blocked activities, and varied wording.
- November should tell a believable month: more EMBRACE work than in October, a field visit to Gombe in the second week, facility data arriving late in the third week, and extra Monitoring and Evaluation hours in the last week.

Also add rows dated 2026-12-01:
- Amara Okafor: "Programme implementation review", EMBRACE, 210 minutes, Completed, 1 attachment; and "Monitoring data validation", MNH Systems Strengthening (Borno and Gombe), 180 minutes, In progress, with an attachment.
- About half of the other staff have one activity that day.

Before giving me the files, check that every staff_id and programme name matches, no required field is empty and no date is outside the ranges above.
