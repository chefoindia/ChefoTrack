---
id: attendance-manual-entry
title: "Manual attendance entry and editing a day"
slug: attendance/manual-entry
category: attendance
order: 70
description: "How an owner or admin types in or changes a check-in, check-out or status for an employee from the owner portal, with a reason kept in the audit log."
audience: [owner, admin]
module: attendance
permissions: [attendance.manage]
status: available
keywords: [manual attendance, edit attendance, add attendance, change check-in time, mark present, mark absent, attendance override, status override, overnight check-out, edit punch]
related: [attendance/corrections, attendance/working-hours-calculation, attendance/attendance-register-and-history, shifts/attendance-rules]
reviewed: 2026-12-27
---

Manual entry lets an owner or admin set the check-in, check-out or status of any employee's day directly from the owner portal, for example when a phone was lost or the employee had no smartphone that day. Every change needs a reason and is written to the audit log.

## What it does

- Creates a day's record if there is none, or changes the existing one.
- Sets the **Check-in** and/or **Check-out** time, and optionally a **Status override**.
- Recalculates worked time, late, early and overtime from the times, using the employee's shift.
- Marks the record **Manual**.

## Who can use it

Needs *Manage attendance* (`attendance.manage`). The owner has it and admins have it by default; supervisors do not, unless the owner grants it under **Settings → Role permissions**. A user can only edit employees within their own scope.

## Before you start

- The date must be **today or earlier**.
- The date must not be locked: days older than **Lock attendance after** (7 days by default) are refused with "Attendance older than 7 days is locked." Set it to 0 under **Settings → Attendance rules** to never lock.

## Where to find it

- **Sidebar → People → Attendance → Manual entry** (button at the top right), for any employee and date.
- **Attendance → Daily register →** pencil icon on an employee's row, for that date.
- **Attendance →** click a day → **Edit** in the day sheet.

## Step by step

1. Click **Manual entry** (or the pencil, or **Edit**).
2. Choose the **Employee** (already filled in when you came from a row).
3. Choose the **Date**.
4. Type the **Check-in** and/or **Check-out** time. Times are in the company time zone shown at the top of the dialog.
5. If the check-out is after midnight on an overnight shift, tick **Check-out is on the next day (overnight shift)**.
6. Leave **Status override** at **Work it out automatically**, or choose a status.
7. Type a **Reason**.
8. Click **Save**. You see "Attendance saved".

<!-- screenshot: /attendance | Manual attendance entry dialog with Employee, Date, Check-in, Check-out, Status override and Reason -->
![Screenshot of the Attendance page in the ChefoTrack Owner portal](/docs-assets/portal/attendance.webp "Attendance — shown with an example company")

## Fields explained

| Field | What to enter | Required | Notes |
|---|---|---|---|
| Employee | The person | Yes | Read-only when opened from a row. |
| Date | The day | Yes | Not in the future, not locked. |
| Check-in | Time | At least one of Check-in, Check-out or Status override | Empty keeps the current value. |
| Check-out | Time | See above | Must be after check-in. |
| Check-out is on the next day (overnight shift) | Tick | No | Appears once a check-out time is typed. |
| Status override | A status | No | Any status except "Not checked in". Empty = worked out from the times and shift. |
| Reason | Why you are changing it | Yes | 3–300 characters. Kept in the audit log. |

## Example

Sunita Mallick, a cleaner at a hospital contract in Berhampur, lost her phone on Saturday 19 December 2026. Her supervisor confirms she worked 08:00–16:30 on the **Morning shift** (08:00–16:00).

1. Admin opens **Attendance → Daily register**, sets the date to 19 December, clicks the pencil on Sunita's row.
2. Check-in `08:00`, check-out `16:30`, status **Work it out automatically**.
3. Reason: "Phone lost; confirmed by site supervisor Ramesh."
4. Worked: 8h 30m = 510 min, no breaks recorded → **Present**.

To mark a day as **Absent** without times, leave both times empty, choose **Absent** as the status override, and give the reason.

## What happens next

- The record shows the **Manual** badge in the portal and "Edited by Administrator" in the employee's app.
- The reason is saved as the day's **Note**.
- The **Audit log** stores the record before and after the change, with your reason.
- If you entered a check-out, the day is closed and any location session still running for it is stopped.

## Common mistakes

- **Choosing a status override by habit.** An override replaces the calculated status. Leave **Work it out automatically** unless you mean it.
- **Overnight check-out without the tick.** Without **Check-out is on the next day**, a 02:00 check-out is taken as 02:00 on the same date, before the check-in, and is refused: "Check-out must be after check-in."
- **Editing breaks.** Manual entry does not change break records.

## Frequently asked questions

### Is the employee notified of a manual change?

No notification is sent to the employee. The change appears in their app the next time it refreshes (opening the app or pulling down), and the day shows "Edited by Administrator". Other portal users see the change straight away.

### Can I delete an attendance record?

No. There is no delete. Change the times, or set a status with **Status override**.

### What is the difference between manual entry and a correction?

A [correction](/docs/attendance/corrections) is requested by the employee and approved by you. Manual entry is done by you directly. Both are recorded in the audit log and both respect the lock.
