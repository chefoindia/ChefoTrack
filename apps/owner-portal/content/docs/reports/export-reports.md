---
id: reports-export
title: "Export reports as CSV, Excel or PDF"
slug: reports/export-reports
category: reports
order: 50
description: "How to download a ChefoTrack report, what each file format contains, file names, and who is allowed to export."
audience: [owner, admin, supervisor]
module: reports
permissions: [reports.export]
status: available
keywords: [export report, download report, csv, excel, xlsx, pdf report, print attendance, attendance pdf, download attendance, report file, made with chefotrack]
related: [reports/overview, reports/attendance-and-working-hours-reports, troubleshooting/report-export-not-downloading]
reviewed: 2026-12-27
---

Every report on the Reports page can be downloaded with all its rows, in three formats. This article explains each format.

## What it does

The **CSV**, **Excel** and **PDF** buttons at the top right of the Reports page download the report you are looking at, with the same date range, department and employee filters. The download contains every row, not just the first 100 shown in the preview.

## Who can use it

Users with *Export reports & routes* (`reports.export`): the owner, and admins by default. Supervisors do not have it by default; without it the three buttons are not shown. The owner can grant it under **Settings → Role permissions**.

## Where to find it

**Sidebar → Insights → Reports**, buttons **CSV**, **Excel**, **PDF** at the top right.

## Step by step

1. Open **Reports** and choose the report.
2. Set the dates and filters. Check the preview.
3. Click **CSV**, **Excel** or **PDF**. The button shows a spinner while the file is made.
4. When the file is saved, the message "CSV downloaded" (or "XLSX downloaded", "PDF downloaded") appears. The file is in your browser's downloads.

The file is named `chefotrack-<report>-<from>-<to>`, for example `chefotrack-summary-2026-11-01-2026-11-30.xlsx`. Report keys in file names: `attendance`, `summary`, `late`, `overtime`, `breaks`, `zones`, `distance`, `leaves`.

## The formats

| Format | What you get | Best for |
|---|---|---|
| **CSV** | Plain text, a header row and one line per row, UTF-8 (opens correctly in Excel with Odia or Hindi names). Values starting with `=`, `+`, `-` or `@` are prefixed with `'` so spreadsheets do not run them as formulas. | Importing into payroll or Tally-style software |
| **Excel** (.xlsx) | One sheet named "Report". Row 1: company name and report title. Row 2: the time it was generated (in UTC). Row 3: bold, shaded column headings, frozen so they stay visible when you scroll. Column widths are set. | Checking, filtering, adding salary formulas |
| **PDF** | A4 landscape. "ChefoTrack" and your company name at the top, then the report title with the date range and the time it was generated (UTC). A table with a shaded header row; long tables continue on more pages. Each page footer has "Made with ChefoTrack" (a link to track.chefo.in) and "Page 1 of 3". If there are no rows: "No records in this range." | Printing, sending to a client or auditor |

Times inside the reports (In, Out, Start, End) are always in your company time zone. Only the "Generated" line is in UTC.

## Example

A Puri hotel's HR manager downloads **Late arrivals** for December as **PDF** for the monthly staff meeting: `chefotrack-late-2026-12-01-2026-12-26.pdf`, 2 pages, each row a late day with **Late (min)**. For salary deductions, the HR manager also downloads **Attendance summary by employee** as **Excel** and adds a column `=Late*50` for a ₹50 deduction per late day.

## What happens next

Each download is recorded in the **Audit log** as a report export, with the report type and filters.

## Common mistakes

- **Exporting with a wrong filter left on.** The file uses the filters on screen; check the department and employee boxes first.
- **Expecting the preview's 100 rows only.** Downloads include all rows.
- **Looking for the export buttons as a supervisor.** They appear only with `reports.export`.

## Troubleshooting

If nothing downloads, see [Report export does not download](/docs/troubleshooting/report-export-not-downloading).

## Frequently asked questions

### Can I add my logo to report PDFs?

No. Report PDFs show the ChefoTrack name and your company name. Logos and custom designs apply to quotations, invoices and other business documents only.

### Can I remove the "Made with ChefoTrack" line?

No. It is printed on every page of every PDF ChefoTrack makes.
