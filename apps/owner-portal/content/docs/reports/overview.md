---
id: reports-overview
title: "Reports: overview, filters and permissions"
slug: reports/overview
category: reports
order: 10
description: "The eight workforce reports in ChefoTrack, what each one lists, the date, department and employee filters, the preview, and who can view and export them."
audience: [owner, admin, supervisor]
module: reports
permissions: [reports.view, reports.export]
status: available
keywords: [reports, report, attendance report, monthly report, staff report, late report, overtime report, break report, zone report, distance report, leave report, working hours report, analytics, filter report, date range, MIS report, raport]
related: [reports/attendance-and-working-hours-reports, reports/leave-zone-and-distance-reports, reports/export-reports, reports/dashboard-analytics, troubleshooting/report-wrong-hours, troubleshooting/report-export-not-downloading]
reviewed: 2026-12-27
---

The Reports page turns your attendance, break, zone, location and leave records into tables you can preview on screen and download. This article lists every report and how to filter them.

```video
title: Run and download a report
src: /docs-assets/video/run-report.mp4
captions: /docs-assets/video/run-report.vtt
poster: /docs-assets/video/run-report.webp
duration: 0:27
transcript: Open Reports and pick a report on the left.
Choose the period: a preset or your own From and To dates.
Narrow it to a department or one employee if you need to.
Download it as CSV, Excel or PDF with one click.
The Attendance register shows every person, every day.
```

## What it does

You pick a report on the left, choose a date range, and optionally a department and an employee. The table appears on the right (the first 100 rows). With export access you download the full table as **CSV**, **Excel** or **PDF**.

## Why use it

For salary, compliance and client billing you need records outside the app: who came, when, for how long, who was late, who did overtime, who was on leave, how far field staff travelled.

## Who can use it

| Role | View reports | Download |
|---|---|---|
| Company owner | Yes | Yes |
| Admin | Yes (`reports.view`, on by default) | Yes (`reports.export`, on by default) |
| Supervisor | Yes (`reports.view`, on by default), for their own team only | No by default (`reports.export` is off for supervisors) |
| Accountant, Manager | No by default | No |

The owner can change these under **Settings → Role permissions**. A supervisor's reports include only the employees assigned to them; choosing another employee gives "This employee is not assigned to you."

## Where to find it

**Sidebar → Insights → Reports**.

<!-- screenshot: /reports | Reports page with the report list on the left, date range, department and employee filters, and the CSV, Excel and PDF buttons -->
![Screenshot of the Reports page in the ChefoTrack Owner portal](/docs-assets/portal/reports.webp "Reports — shown with an example company")

## The reports

| Report (as listed) | One row per | Main use | Details |
|---|---|---|---|
| **Attendance register** | Employee per day with an attendance record | Daily in/out, hours, late minutes, overtime | [Attendance and working-hour reports](/docs/reports/attendance-and-working-hours-reports) |
| **Attendance summary by employee** | Employee | Monthly totals: present, late, half days, absent, leave, hours | Same article |
| **Late arrivals** | Late day | Who came late and by how much | Same article |
| **Overtime** | Day with overtime | Overtime hours for pay | Same article |
| **Breaks** | Break | Break type, start, end, minutes | Same article |
| **Zone visits** | Zone enter or exit event | Visits to offices, sites and customer locations | [Leave, zone and distance reports](/docs/reports/leave-zone-and-distance-reports) |
| **Distance travelled** | Employee per tracked day | Kilometres for travel allowance | Same article |
| **Leaves** | Leave request | Leave taken, pending and rejected | Same article |

There is no task report, SOP report, absence-only report or early-departure report. Absent days appear in the **Attendance register** (status "absent") and are counted in the **Attendance summary**. A single employee's route for a day can be downloaded as CSV from **Location history**. Financial reports for Quotation & Billing are a separate page (**Business → Financial reports**).

## Filters

| Filter | What it does | Default |
|---|---|---|
| From – To dates | The date range. Dates after today cannot be picked. | Last 7 days, ending today |
| **Today**, **Last 7 days**, **Last 30 days**, **This month** | Quick ranges ending today | — |
| **All departments** | Only employees in one department | All |
| **All employees** | Only one employee | All |

Limits:

- At most **93 days** per report ("Choose 93 days or fewer."). The start date cannot be after the end date.
- **Distance travelled** covers at most **31 days** ("Distance reports cover at most 31 days.").
- Dates are calendar days in your company's time zone. For the Attendance register, Late arrivals, Overtime and the Summary, the date is the attendance date (the shift's date, so a night shift that ends after midnight belongs to the day it started).
- Employees are those not deleted, in any status (active, invited, suspended, inactive), so you can still report on someone who has left.

## Step by step

1. Open **Reports**.
2. Click a report on the left, for example **Attendance summary by employee**.
3. Click **This month**, or set the From and To dates.
4. Choose a department or an employee if needed.
5. Read the preview. The heading shows the range and the number of rows; if there are more than 100, it says "showing the first 100".
6. Click **CSV**, **Excel** or **PDF** to download all rows. See [Export reports](/docs/reports/export-reports).

## Example

Manoj Panda, owner of a 40-person security agency in Bhubaneswar, needs November figures for salary. Manoj opens **Attendance summary by employee**, sets 1 Nov to 30 Nov, leaves **All departments**, and checks the preview: Subhash Patra shows Present 24, Late 3, Half day 1, Absent 1, Leave 2, Worked 205:40, OT 6:15. Manoj clicks **Excel** and sends the file to the company accountant.

## Common mistakes

- **Choosing a long range for Distance travelled.** It stops at 31 days.
- **Reading the preview as the whole report.** Only the first 100 rows are shown; the download has all rows.
- **Expecting today's open days to be final.** Days still open show worked time up to now.

## Troubleshooting

- "No data for this period": widen the range or clear the department or employee filter.
- Hours look wrong: see [Report shows zero or wrong hours](/docs/troubleshooting/report-wrong-hours).
- Download does not start: see [Report export does not download](/docs/troubleshooting/report-export-not-downloading).

## Frequently asked questions

### Can I schedule a report to be e-mailed every month?

No. Reports are generated when you open or download them.

### Can I choose which columns appear?

No. Each report has fixed columns. Download as Excel or CSV and hide columns there.

### Are reports saved?

No. Each download is made fresh from the current records. Every download is recorded in the Audit log.
