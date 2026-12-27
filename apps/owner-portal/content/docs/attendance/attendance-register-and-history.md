---
id: attendance-register-history
title: "Attendance register, history, calendar and reports"
slug: attendance/attendance-register-and-history
category: attendance
order: 80
description: "Reading the Daily register, Records and the day sheet in the owner portal, the monthly attendance calendar, the employee's History tab, and the attendance reports."
audience: [owner, admin, supervisor, employee]
module: attendance
permissions: [attendance.view, reports.view, reports.export]
status: available
keywords: [attendance register, daily attendance, muster roll, attendance history, attendance calendar, monthly attendance, attendance report, attendance export, late report, overtime report, attendance summary, excel attendance]
related: [attendance/how-attendance-works, attendance/working-hours-calculation, attendance/manual-entry, attendance/corrections, reports/attendance-and-working-hours-reports, field-app/history-and-profile]
reviewed: 2026-12-27
---

This article shows where to read attendance: the daily register for one day, the records list for a date range, the monthly calendar of one employee, the employee's own history in the app, and the downloadable reports.

## Who can use it

- The **Attendance** page and the employee calendar need *View attendance* (`attendance.view`). Supervisors see only their own people.
- **Reports** need *View reports* (`reports.view`); downloading needs *Export reports* (`reports.export`).
- Employees see their own history in ChefoTrack Field.

## Where to find it

| What | Path |
|---|---|
| Daily register | **Sidebar → People → Attendance → Daily register** |
| Records | **Sidebar → People → Attendance → Records** |
| Employee month calendar | **Sidebar → People → Employees →** *employee* **→ Attendance** |
| Reports | **Sidebar → Insights → Reports** |
| Employee's own history | ChefoTrack Field → **History**, and **Profile → Attendance** calendar |

## Daily register

One row for **every active or suspended employee** for the chosen date, whether or not they checked in. Today's register refreshes every minute.

1. Choose the day with the arrows or the date box (today and earlier).
2. Search by name or employee code, or choose a **Department**.
3. Click a status chip (for example **Late 3**) to show only those people; **All** shows everyone.

Columns: **Employee**, **Status** (plus **Working** or **On break** while the day is open), **Check-in** (with "11m late" or "Checked in again"), **Check-out** (with "20m early"), **Worked**, **Break**, **Flags**, and a pencil for [manual entry](/docs/attendance/manual-entry) if you have *Manage attendance*.

<!-- screenshot: /attendance | Daily register with status chips and the employee table -->
![Screenshot of the Attendance page in the ChefoTrack Owner portal](/docs-assets/portal/attendance.webp "Attendance — shown with an example company")

## Records

A list of stored attendance records, newest first, 25 per page. Filters: **From**, **To** (default the last 7 days), **Employee**, **Status**, **Flag** (Mock location, Poor accuracy, Outside zone, Non-working day, Auto-closed). Columns: **Date**, **Employee**, **Status**, **Check-in**, **Check-out**, **Worked**, **Overtime**, **Flags**.

Use the **Flag** filter to review suspicious days, for example every **Mock location** check-in this month.

## The day sheet

Click any row to open the day sheet:

- status, state and flags, and a line explaining a **Half day** or **Absent** status;
- **Check-in** and **Check-out** cards: time, late or early minutes, address, zone (when Work zones is on), **Accuracy ±N m**, the source if not the app, and **View on map**;
- **Checked in again** stretches with reasons, and the off-duty time;
- **Worked**, **Breaks**, **Overtime**, the shift name and times, and the note;
- every break, the tracking session (state, points, interruptions) and any correction requests;
- **Route** (opens Location history for that day, needs *View location history*) and **Edit**.

## Employee month calendar

On an employee's profile, the **Attendance** tab shows a month grid. Each day shows a coloured dot for the status, the check-in → check-out times and worked time. Pick the month with the month box. Click a day to open the day sheet.

## Employee's own history (app)

In ChefoTrack Field:

- **History** lists days for **Last 30 days**, **This month**, **Last month** or **Pick dates**, with a summary (**Worked in total** and a count per status). Tap a day for its details. **Request correction** is at the top. See [History and Profile in the app](/docs/field-app/history-and-profile).
- **Profile** has an **Attendance** month calendar with a legend (Present, Late, Half day, Absent, On leave).

## Attendance reports

**Reports** offers these attendance reports, for **Today**, **Last 7 days**, **Last 30 days**, **This month** or a custom range, filtered by department or employee:

| Report | What it lists |
|---|---|
| Attendance register | One row per record: Date, Emp ID, Name, Department, Status, In, Out, Worked, Break, Late (min), OT, Check-in zone, Flags |
| Attendance summary by employee | Per employee: Present, Late, Half day, Absent, Leave, Incomplete, Worked (h:m), OT (h:m) |
| Late arrivals | The register, only late days |
| Overtime | The register, only days with overtime |
| Breaks | Every break |
| Leaves | Every leave request |

Download as **CSV**, **Excel** or **PDF**. See [Attendance reports](/docs/reports/attendance-and-working-hours-reports) for details.

## Example

At month end, the owner of a security agency in Puri opens **Reports → Attendance summary by employee → This month**, downloads **Excel**, and uses the Present, Half day and Absent columns for salary. For a guard whose summary shows 2 Incomplete days, the owner opens the guard's **Attendance** calendar, clicks each Incomplete day and fixes it with **Edit**.

## Common mistakes

- **Looking for future dates.** The register only goes up to today.
- **Expecting Records to list people with no record.** Records lists stored records only. Use the Daily register to see who did not check in today.

## Frequently asked questions

### Why does the register show "Not checked in" and the Records tab nothing?

"Not checked in" is worked out live; there is no stored record until the employee checks in or the day is filled in the next morning.

### How far back can I see attendance?

Attendance records are kept; only raw location points are deleted after the **Data retention** period.
