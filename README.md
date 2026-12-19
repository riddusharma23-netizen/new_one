# Smt. Champi Devi Inter College

The public website for Smt. Champi Devi Inter College, built with Next.js.

## Run locally

```bash
npm.cmd install
copy .env.example .env
npm.cmd run dev
```

Open `http://localhost:3000`.

## MySQL setup with XAMPP

1. Start Apache and MySQL from the XAMPP Control Panel.
2. Import `database/full_database.sql` using phpMyAdmin, or run:

```bash
mysql -u root < database/full_database.sql
```

The included `.env.example` uses XAMPP's default MySQL host, port, and root user with no password. Copy it to `.env` and adjust it if your XAMPP MySQL settings differ. The database name is `cdic`. This single SQL file contains the complete schema, safe idempotent upgrades, default configuration, and initial seed data.

The timetable schema is upgraded automatically when the timetable APIs run. Existing assignments default to Theory Class; practical assignments are stored in the same versioned timetable and are included when a version is published.

Change the development admin password and replace `AUTH_SECRET` with a unique random value before production use. The seed login is `admin@champidevi.local` / `Admin@12345`.

## Student results

The results feature uses the existing MySQL database and one normalized schema migration:

- `result_sessions` stores available academic sessions.
- `result_batches` groups and publishes results by class and session.
- `result_students` stores one student result per roll number, class, and session.
- `result_marks` stores each subject mark by exam and cascades with its student record.
- `result_subject_config` and `result_settings` hold subject maxima and calculation rules.

All result tables and subject configurations for Classes 1–12 are included directly in
`database/full_database.sql`. Import or re-run that single SQL file to apply them safely:

```bash
mysql -u root < database/full_database.sql
```

Use the existing `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` (or `DB_PASS`),
and `DB_NAME` environment variables; no additional credentials are required.
The importer reads the first worksheet of each `.xlsx` file, validates the
three-exam subject layout, and calculates totals from individual marks. It runs
in dry-run mode unless `--apply` is specified. Existing students are never
overwritten: identical records are skipped as already imported, and records
with conflicting data are reported and skipped. Invalid marks are reported
with worksheet row and column and that student is skipped. Source totals,
percentages, and result labels that disagree with the subject marks are
reported as warnings.

Preview all source files first:

```powershell
node scripts/import-student-results.mjs --session 2025-26 `
  --file "C:\path\to\Class_6_Results_English (2).xlsx" `
  --file "C:\path\to\Class_6_Results_English (3).xlsx" `
  --file "C:\path\to\Class_7_Results_English (1).xlsx" `
  --file "C:\path\to\Class_8_Results_English_Headings.xlsx"
```

After checking the counts and issue list, run the same command with `--apply`.
The duplicate Class 6 workbook is deduplicated by class and roll number. The
import is transactional, writes student marks in batches, and leaves each
result batch unpublished until an administrator explicitly publishes it.
Import history and publication status are available through the existing
admin Results page.

The public results form uses `POST /api/results/check` with the following JSON
fields. It only returns results from batches that an administrator has
published:

```json
{
  "studentName": "Demo Student",
  "rollNo": "601",
  "class": "6",
  "session": "2025-26"
}
```

`GET /api/results` remains as a legacy lookup endpoint backed by the older
results tables; the current public results form does not use it. Sample legacy
lookup rows are commented in `database/full_database.sql`.

Example request to the current endpoint from PowerShell:

```powershell
curl.exe -X POST "http://localhost:3000/api/results/check" `
  -H "Content-Type: application/json" `
  -d '{\"studentName\":\"Demo Student\",\"rollNo\":\"601\",\"class\":\"6\",\"session\":\"2025-26\"}'
```

Sample result inserts can be uncommented in `database/full_database.sql` if needed for testing.

The result page follows the supplied A4 school report-card format. **Download Result PDF** opens the browser print dialog; choose **Save as PDF** to download the one-page portrait report.

## Production deployment

This is a server-rendered Next.js application because its API routes and MySQL connection must run on a Node.js host. Do not deploy it as a static export.

```bash
npm.cmd run lint
npm.cmd run build
npm.cmd run start
```

The application serves the admin panel at `/admin/login`. Admin APIs are protected by the signed `cdic_session` cookie; public APIs only return active or published content.

## Verification

```bash
npm.cmd run lint
npm.cmd run build
```
