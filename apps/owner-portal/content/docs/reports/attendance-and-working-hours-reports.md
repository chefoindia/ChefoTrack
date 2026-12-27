---
id: reports-attendance-working-hours
title: "Attendance, working-hour, late, overtime and break reports"
slug: reports/attendance-and-working-hours-reports
category: reports
order: 30
description: "Every column of the Attendance register, Attendance summary by employee, Late arrivals, Overtime and Breaks reports, and exactly how worked hours, late minutes, overtime and day status are calculated."
audience: [owner, admin, supervisor]
module: reports
permissions: [reports.view]
status: available
keywords: [attendance register, attendance summary, monthly attendance, working hours report, worked hours, total hours, late arrivals, late coming report, overtime report, OT hours, break report, absent report, absence, half day, present days, incomplete, muster roll, salary attendance]
related: [reports/overview, reports/export-reports, reports/leave-zone-and-distance-reports, troubleshooting/report-wrong-hours]
reviewed: 2026-12-27
---

These five reports come from the daily attendance records that check-in, check-out and breaks create. This article explains every column and how each figure is worked out, so you can trust the numbers you pay salaries on.

## What it does

| Report | Rows included |
|---|---|
| **Attendance register** | Every attendance record in the range, one per employee per day, sorted by date. |
| **Late arrivals** | Only records marked late. |
| **Overtime** | Only records with overtime above zero. |
| **Attendance summary by employee** | One row per employee, with totals for the range. Employees with no records show zeros. |
| **Breaks** | Every break that started in the range. |

## Who can use it

Anyone with *View reports* (`reports.view`): the owner, admins and supervisors (own team) by default. Downloading needs *Export reports & routes* (`reports.export`).

## Where to find it

**Sidebar → Insights → Reports**, then choose the report on the left.

<!-- screenshot: /reports | Attendance register preview with Status, In, Out, Worked, Break, Late and OT columns -->
![Screenshot of the Reports page in the ChefoTrack Owner portal](/docs-assets/portal/reports.webp "Reports — shown with an example company")

## Columns: Attendance register, Late arrivals, Overtime

The three reports have the same columns.

| Column | What it shows | How it is calculated |
|---|---|---|
| **Date** | The attendance date | The shift's date in company time. A night shift that ends after midnight stays on the day it started. |
| **Emp ID** | Employee code | — |
| **Name**, **Department** | From the employee profile | Current department, not the one on that day. |
| **Status** | present, late, half day, absent, on leave, holiday, weekly off, pending, incomplete | See [Day status](#day-status). |
| **In**, **Out** | Check-in and check-out time | Company time zone. Blank if missing. |
| **Worked** | Hours:minutes worked | (Check-out − check-in) − break time − off-duty time. Off-duty time is the gap between checking out and checking in again on the same day. For a day still open, it is counted up to now. |
| **Break** | Hours:minutes on break | Sum of all breaks of that day. A break not yet ended counts up to check-out (or up to now if the day is open). |
| **Late (min)** | Minutes late | Minutes from shift start to check-in, filled only when the day is late. |
| **OT** | Overtime hours:minutes | Only if overtime is switched on in Attendance rules: worked time − the **overtime after** limit (default 9:00). Blank when zero or when overtime is off. Calculated at check-out. |
| **Check-in zone** | Zone the employee was in at check-in | Blank if not inside a zone or zones are off. |
| **Flags** | Warnings recorded on the day | Shown as codes: `mock_location` (fake GPS app), `poor_accuracy` (GPS worse than the company limit), `outside_zone`, `non_working_day` (worked on a weekly off or holiday), `auto_closed_missing_checkout` (no check-out, closed by ChefoTrack), `manual` (entered or changed by staff). |

### When is a day late?

A day is late when check-in is later than **shift start + grace minutes**. The grace comes from the employee's shift (default 10 minutes); if the day has no shift grace, the **late after** minutes from Settings → Attendance rules are used. **Late (min)** counts from the shift start, not from the end of the grace. An employee with no shift is never marked late.

Example: shift 9:30, grace 10 minutes. Check-in at 9:38 is on time. Check-in at 9:52 is late, and **Late (min)** shows 22.

### Day status

When the employee checks out, the status is set from the worked time and Settings → Attendance rules:

| Worked time | Status |
|---|---|
| At least the **full day** minutes (default 8:00) | **present**, or **late** if the check-in was late |
| At least the **half day** minutes (default 4:00), or at least the **minimum working** minutes (default 4:00) | **half day** (even if late) |
| Less than that | **absent** |

While the day is still open the status is **present** or **late**. Other statuses:

- **incomplete**: the employee never checked out. ChefoTrack closes the day automatically after the **auto check-out** limit (default 16 hours after check-in) at the last time the phone was seen or the shift end, whichever is earlier, and adds the `auto_closed_missing_checkout` flag. Worked time is counted up to that closing time.
- **absent**, **on leave**, **holiday**, **weekly off** for days with no check-in: ChefoTrack writes these once the day is over, by an hourly check that looks at the previous day. Approved full-day leave gives *on leave*; a company holiday gives *holiday*; a non-working day of the employee's shift (or the company's weekly off days if there is no shift) gives *weekly off*; otherwise *absent*. Today's missing employees do not appear until tomorrow. Only active employees get these records, and employees added less than a day ago are skipped.
- **pending**: a record without check-in for a day not yet finished.

## Columns: Attendance summary by employee

| Column | How it is calculated |
|---|---|
| **Present** | Days with status present **or** late. |
| **Late** | Days marked late, whatever the final status (a late half day counts here too). |
| **Half day** | Days with status half day. |
| **Absent** | Days with status absent. |
| **Leave** | Days with status on leave (approved full-day leave). Half-day leave is not counted here. |
| **Incomplete** | Days closed automatically without check-out. |
| **Worked (h:m)** | Sum of worked time of all days in the range. |
| **OT (h:m)** | Sum of overtime. |

Holidays and weekly offs are not counted in any column. The summary adds up the figures saved on each record, so a day that is still open counts the worked time saved at the last check-in, break or check-out, not the live figure.

Example for one employee over a week: Mon 8:20 present, Tue 8:05 late (late by 22 min), Wed 4:30 half day, Thu absent, Fri 9:40 present with overtime on (9:40 − 9:00 = 0:40 OT). Summary: Present 3, Late 1, Half day 1, Absent 1, Worked 8:20 + 8:05 + 4:30 + 9:40 = 30:35, OT 0:40.

## Columns: Breaks

| Column | What it shows |
|---|---|
| **Date** | Date the break started, company time |
| **Emp ID**, **Name** | Employee |
| **Type** | lunch, tea, personal or your own break types |
| **Start**, **End** | Times; End shows "open" if the break has not ended |
| **Minutes** | Length of the break. 0 while the break is still open. |

Breaks exist only if the **Breaks** feature is on.

## Example

Konark Facility Services (housekeeping, 60 staff) pays overtime above 9 hours. HR opens **Overtime** for 1–30 November and filters **Department: Housekeeping**. Each row shows a day with overtime; for Bijay Mallick on 14 Nov: In 7:55, Out 18:30, Break 0:45, Worked 9:50, OT 0:50 (10:35 between in and out − 0:45 break = 9:50; 9:50 − 9:00 = 0:50).

## Common mistakes

- **Expecting OT with overtime switched off.** OT is calculated only when **Overtime** is on in Attendance rules, and only for days closed after it was turned on.
- **Reading Present as "days attended".** Half days and incomplete days are separate columns.
- **Checking today's absentees in the register.** Absent records for today are written after the day ends.
- **Changing Attendance rules and expecting old days to change.** Status and overtime are calculated when the day is closed (or corrected). Old days keep their figures.

## Troubleshooting

See [Report shows zero or wrong hours](/docs/troubleshooting/report-wrong-hours).

## Frequently asked questions

### Is there an early-departure column?

No. ChefoTrack records early departures on the attendance record, but no report shows them.

### Can I get the summary in days instead of hours?

The summary counts days per status and hours worked. There is no payable-days column; calculate it in Excel, for example Present + (Half day × 0.5) + Leave.
