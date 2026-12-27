---
id: attendance-overview
title: "How attendance works in ChefoTrack"
slug: attendance/how-attendance-works
category: attendance
order: 10
description: "The attendance record, its statuses, how absent, leave, holiday and weekly-off days are filled in, and where owners and employees see them."
audience: [owner, admin, supervisor, employee]
module: attendance
permissions: [attendance.view]
status: available
keywords: [attendance status, present, absent, half day, late, weekly off, holiday, incomplete, not checked in, attendance register, absent marking, attendance basics]
related: [attendance/check-in-check-out, attendance/working-hours-calculation, attendance/attendance-register-and-history, shifts/manage-shifts, shifts/holidays-and-weekly-offs, leaves/leave-types-and-balances]
reviewed: 2026-12-27
---

This article explains the attendance record ChefoTrack keeps for every employee and every working day, what each status means, and how days without a check-in are filled in.

## What it does

ChefoTrack keeps **one attendance record per employee per shift date**. A record is created when:

- the employee **checks in** in ChefoTrack Field,
- a leave is **approved** (each date of a full-day leave is marked **On leave**),
- an admin makes a [manual entry](/docs/attendance/manual-entry) or approves a [correction](/docs/attendance/corrections), or
- the server **fills in yesterday** for employees who did not check in (absent, on leave, holiday or weekly off).

Each record has a **status** (the result of the day) and, while the day is still going on, a **state**.

## Who can use it

- **Employees** see their own days in ChefoTrack Field (**Today**, **History**, and the calendar on **Profile**).
- **Owners, admins and supervisors** with *View attendance* (`attendance.view`) see the **Attendance** page. Supervisors see only their own people.

## Where to find it

- **Owner portal:** **Sidebar → People → Attendance**. The page has three tabs: **Daily register**, **Records** and **Correction requests**.
- **Employee profile:** **Sidebar → People → Employees →** *employee* **→ Attendance** tab, a month calendar.
- **ChefoTrack Field:** **Today**, **History** and **Profile** tabs.

> [!NOTE]
> The **Attendance** page can be hidden with **Settings → Modules & features → Attendance**. Turning it off hides only this page; check-in, location sharing and reports keep working.

## Statuses

| Status (portal label) | Meaning |
|---|---|
| **Present** | Checked in on time and worked at least the full-day time. |
| **Late** | Worked at least the full-day time, but checked in after shift start plus grace. |
| **Half day** | Worked less than the full-day time but at least the half-day threshold. |
| **Absent** | No check-in on a working day after the shift ended, or worked less than the half-day threshold. |
| **On leave** | Approved full-day leave on this date. |
| **Holiday** | A company holiday and no check-in. |
| **Weekly off** | Not a working day of the employee's shift and no check-in. |
| **Not checked in** | Today, before the shift has ended, with no check-in yet. |
| **Incomplete** | The employee never checked out and the server closed the day automatically. |

The exact thresholds and the arithmetic are in [How working hours are calculated](/docs/attendance/working-hours-calculation).

While a day is open the portal also shows its state: **Working** (checked in), **On break**, or **Checked out**.

## How days without a check-in are filled in

For an employee with no record on a date, ChefoTrack decides the status in this order:

1. **On leave**, if an approved full-day leave covers the date.
2. **Holiday**, if the date is in **Settings → Holidays**.
3. **Weekly off**, if the weekday is not a working day of the employee's shift.
4. **Not checked in** while the shift has not ended yet, then **Absent** once the shift's end time has passed.

The **Daily register** applies these rules live for every active or suspended employee, so you see "Not checked in" in the morning and "Absent" after the shift ends.

Once an hour the server also **writes** yesterday's result as a stored record for every active employee who has no record for that day. Employees added less than 24 hours earlier are skipped, so a new joiner is not marked absent for the day they were added.

## Example

A housekeeping agency in Cuttack has 12 staff on the **General shift** 09:00–18:00, Monday to Saturday. On Thursday 17 December 2026 the daily register at 11:00 shows:

- 8 **Present** or **Late** (they checked in),
- 1 **On leave** (Priya Das, approved casual leave),
- 3 **Not checked in**.

At 18:00 the shift ends. The three who never checked in now show **Absent**. The next morning the server stores those three as Absent records for 17 December.

On Sunday the same 12 people show **Weekly off**, because Sunday is not a working day of the shift.

## What happens next

- Records can be fixed by the employee through a [correction request](/docs/attendance/corrections) or by an admin with [manual entry](/docs/attendance/manual-entry), until the day is locked (7 days by default).
- Attendance appears in **Reports** (Attendance register, Attendance summary by employee, Late arrivals, Overtime). See [Attendance register and history](/docs/attendance/attendance-register-and-history#attendance-reports).

## Common mistakes

- **Expecting "Weekly off days" in Attendance rules to decide weekly offs.** Every company has at least one shift, and the shift's **Working days** decide weekly offs. See [Holidays and weekly offs](/docs/shifts/holidays-and-weekly-offs).
- **Adding a holiday after the day has passed.** Days already written as Absent stay Absent. Use manual entry to change them.

## Frequently asked questions

### Why does an employee who worked show Absent?

Because the worked time was below the half-day threshold. Open the day: the portal explains it, for example "Marked absent: worked 3h 10m, less than the 4h needed to count as a half day."

### Are suspended employees marked absent?

The daily register shows them with the status they would have. The overnight fill-in writes records only for **Active** employees.

### Is there a separate "Absent" button?

No. Absent is never entered by the employee. It comes from the rules above, or an admin can set it with the **Status override** in manual entry.
