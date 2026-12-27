---
id: shifts-manage
title: "Create, edit and assign shifts"
slug: shifts/manage-shifts
category: shifts
order: 10
description: "Add shifts with start and end times, grace period and working days, choose the default shift, run several shifts, and assign a shift to each employee."
audience: [owner, admin]
module: shifts
permissions: [settings.manage, employees.manage]
status: available
keywords: [shift, shift timing, office timing, working hours, duty time, general shift, morning shift, night shift, default shift, assign shift, grace period, working days, multiple shifts, roster]
related: [shifts/overnight-shifts, shifts/holidays-and-weekly-offs, shifts/attendance-rules, attendance/working-hours-calculation, shifts/common-configuration-errors, employees/add-and-invite-employees]
reviewed: 2026-12-27
---

A shift tells ChefoTrack when an employee is expected to work. It is used for late marks, early departures, the earliest check-in time, weekly offs, the missed check-in alarm and the daily register.

## What it does

Each shift has:

- a **Name**,
- **Starts** and **Ends** times (24-hour, company time zone),
- a **Grace period**: minutes after the start before a check-in counts as late,
- a **Break allowance** (shown on the shift; see the note below),
- **Working days**: the weekdays the shift runs; the other days are weekly offs,
- whether it is the **Default** shift.

Every company starts with one shift, **General shift**, made at sign-up from the office hours entered then, with a 10-minute grace period and Monday to Saturday as working days. It is the default.

## Why use it

Different groups work different hours: office staff 09:30–18:30, a morning housekeeping team 07:00–15:00, security guards 20:00–08:00. Give each group its own shift and ChefoTrack judges each person against their own hours.

## Who can use it

- Adding, editing and deleting shifts needs *Manage settings* (`settings.manage`). By default only the owner has it.
- Assigning a shift to an employee is done on the employee form and needs *Manage employees* (`employees.manage`).
- Other portal users can see the shifts read-only.

## Where to find it

- **Sidebar → Company → Settings → Shifts**.
- **Sidebar → People → Employees →** *employee* **→ Edit → Shift**.

## Step by step

### Add a shift

1. Go to **Settings → Shifts** and click **Add shift**.
2. Enter a **Name**, for example "Morning shift".
3. Set **Starts** and **Ends**. If the end is earlier than the start, the dialog says "Overnight shift: it ends the next day. Attendance is counted on the day the shift starts."
4. Set the **Grace period** (0–120 minutes).
5. Set the **Break allowance** (0–480 minutes).
6. Click the **Working days** buttons (Mon–Sun) to turn days on or off. At least one day is required.
7. Tick **Make this the default shift** if employees without a shift should use it.
8. Click **Save shift**. You see "Shift added".

<!-- screenshot: /settings?tab=shifts | Add shift dialog with name, times, grace period and working days -->
![Screenshot of the Settings → Shifts page in the ChefoTrack Owner portal](/docs-assets/portal/settings-shifts.webp "Settings → Shifts — shown with an example company")

### Assign a shift to an employee

1. Go to **Employees**, open the employee and click **Edit**.
2. In **Shift**, choose the shift. **Default shift** means the company's default.
3. Save.

### Edit or delete a shift

- Click the pencil next to a shift, change it and click **Save shift**.
- Click the bin to delete. The default shift cannot be deleted ("Make another shift the default before deleting this one."), and a shift still used by employees cannot be deleted ("3 employee(s) still use this shift. Move them first.").

## Fields explained

| Field | What to enter | Required | Notes |
|---|---|---|---|
| Name | Up to 60 characters | Yes | Shown to the employee as "Shift Morning shift 7:00 AM – 3:00 PM". |
| Starts | HH:mm | Yes | Start and end cannot be the same. |
| Ends | HH:mm | Yes | Earlier than Starts = overnight. |
| Grace period | 0–120 min | — | Default 10. Late = check-in after Starts + grace. |
| Break allowance | 0–480 min | — | Default 60. Displayed only; not used in any calculation. |
| Working days | Mon–Sun | At least 1 | Default Mon–Sat. Days not ticked are weekly offs. |
| Make this the default shift | Tick | — | Only one default; ticking it here removes it from the other shift. |

## How the shift is used

- **Late:** check-in later than start + grace.
- **Early departure:** check-out more than **Early departure** minutes (Settings → Attendance rules) before the end.
- **Earliest check-in:** check-in opens **Earliest check-in** minutes (120 by default) before the start.
- **Weekly offs:** days not in **Working days**. A check-in on such a day is flagged **Non-working day**.
- **Absent:** a working day with no check-in becomes Absent after the end time.
- **Missed check-in alarm:** rings after the start on working days.
- **Leave days:** only working days of the employee's shift count towards a leave.

Which shift applies: the employee's own shift, otherwise the **default** shift.

## Example

A pest-control company in Bhubaneswar runs:

| Shift | Starts | Ends | Grace | Working days |
|---|---|---|---|---|
| Office | 09:30 | 18:30 | 10 | Mon–Sat |
| Field morning | 07:00 | 15:00 | 15 | Mon–Sat |
| Night fumigation | 21:00 | 05:00 | 10 | Tue, Thu, Sat |

A technician on **Field morning** who checks in at 07:14 is on time (07:00 + 15 = 07:15). One who checks in at 07:20 is late by 20 minutes.

## What happens next

- New check-ins use the new shift times straight away. Each attendance record keeps a copy of the shift it was judged against, so editing a shift does not change days already recorded.
- The employee's app shows the shift on **Today** and **Profile** after its next refresh.

## Common mistakes

- **Forgetting to assign the shift.** Employees left on **Default shift** are judged against the default.
- **Setting the grace period in Attendance rules.** Lateness uses the shift's **Grace period**. See [Attendance rules](/docs/shifts/attendance-rules).
- **Expecting Break allowance to be deducted.** Only breaks taken in the app are subtracted.

## Frequently asked questions

### Can one employee have different shifts on different days (a roster)?

No. One shift per employee. To change it, edit the employee. Shift rosters are not in ChefoTrack.

### What happens to employees when I change the default shift?

Employees whose **Shift** is **Default shift** follow the new default from their next check-in.

### Can a shift have a different start time on Saturday?

No. A shift has one start and one end time for all its working days. Use a separate shift if needed.
