---
id: troubleshooting-report-wrong-hours
title: "Report shows zero or wrong hours"
slug: troubleshooting/report-wrong-hours
category: troubleshooting
order: 62
description: "Why a ChefoTrack report shows 0:00 worked, too many or too few hours, missing overtime or an unexpected status, and how to correct it."
audience: [owner, admin, supervisor]
module: reports
permissions: [reports.view]
status: available
keywords: [report zero hours, worked hours wrong, 0:00 worked, hours not matching, overtime missing, ot zero, wrong total hours, incomplete attendance, absent but worked, half day wrong, late minutes wrong]
related: [reports/attendance-and-working-hours-reports, reports/overview, attendance/corrections, attendance/working-hours-calculation, settings/attendance-rules]
reviewed: 2026-12-27
---

## Problem

A report shows **0:00** worked hours, hours that do not match what the employee says, no overtime, or a status (absent, half day, incomplete) you did not expect.

## Possible causes

1. **The day is still open.** In the **Attendance summary by employee**, an open day counts the worked time saved at the last check-in or break, often 0:00. (The **Attendance register** counts open days up to now.)
2. **No check-out.** The day was closed automatically as **incomplete**, at the employee's last location time or shift end, so hours are short.
3. **Breaks.** Break time is taken out. A break left running until check-out counts as break for the whole time.
4. **Off-duty time** between checking out and checking in again on the same day is taken out.
5. **Overtime is switched off**, or was switched on after the day was closed. OT is calculated only at check-out.
6. **Attendance rules.** Status depends on the full-day, half-day and minimum-working minutes. Changed rules do not change days already closed.
7. **Wrong date range or filter.** A night shift belongs to the day it started; a department filter uses the employee's current department.
8. **No shift assigned.** Without a shift, a day is never late, and **Late (min)** stays empty.

## How to identify the issue

1. Open **Attendance register** for the same employee and dates. Look at **In**, **Out**, **Break**, **Worked**, **Status** and **Flags**.
2. **Flags** showing `auto_closed_missing_checkout` means cause 2. `manual` means someone edited the day.
3. Recalculate by hand: (Out − In) − Break. Example: In 9:05, Out 18:20, Break 1:10 → 9:15 − 1:10 = 8:05 worked. If the employee checked out at 13:00 and back in at 14:00 that hour is also taken out.
4. Check **Settings → Attendance rules**: full day (default 8:00), half day (default 4:00), minimum working (default 4:00), overtime on/off and overtime after (default 9:00).

## How to fix it

1. For a missing or wrong check-in or check-out, correct the day: the employee requests a correction from the app, or an owner/admin edits the attendance record. The day's hours, status and overtime are recalculated when it is corrected. See [Attendance corrections](/docs/attendance/corrections).
2. For open days, download the report after the employees have checked out, or use the Attendance register, which shows live hours.
3. If overtime must be paid, turn **Overtime** on in **Settings → Attendance rules** before the days are closed. Days closed earlier keep OT 0 unless they are corrected.
4. Assign shifts to employees so lateness and shift end are known.
5. Remind employees to end breaks and to check out at the end of the day.
6. Check the date range and clear the department or employee filter.

## Expected result

**Worked** equals (Out − In) − Break − off-duty time, the status follows your attendance rules, and the **Attendance summary by employee** totals equal the sum of the register rows.

## When to contact support

If a closed, uncorrected day shows hours that do not follow the rule above, send the employee code, the date and a screenshot of the Attendance register row to ChefoTech support: phone/WhatsApp **+91 99381 79834** (or +91 97777 05759), e-mail **chefoindia25@gmail.com**.
