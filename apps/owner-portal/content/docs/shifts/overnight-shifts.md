---
id: shifts-overnight
title: "Overnight (night) shifts"
slug: shifts/overnight-shifts
category: shifts
order: 20
description: "How ChefoTrack handles shifts that end the next day: which date the attendance belongs to, late and early marks, and fixing night-shift times."
audience: [owner, admin, supervisor, employee]
module: shifts
permissions: [settings.manage]
status: available
keywords: [night shift, overnight shift, shift crossing midnight, 10 pm to 6 am, security guard shift, graveyard shift, next day checkout]
related: [shifts/manage-shifts, attendance/working-hours-calculation, attendance/manual-entry, attendance/corrections]
reviewed: 2026-12-27
---

A shift whose end time is earlier than its start time, such as 22:00–06:00, is an **overnight shift**. ChefoTrack keeps the whole night on one attendance record, dated the day the shift **starts**.

## What it does

- When you save a shift with **Ends** earlier than **Starts**, ChefoTrack treats it as ending the next day and shows an **Overnight** badge on it.
- A check-in made after midnight but **before the shift's end time** belongs to the **previous day's** shift.
- The shift window runs from the start time on the shift date to the end time on the next date. Late and early marks are measured against that window.

## Who can use it

Creating the shift needs *Manage settings* (`settings.manage`). Employees on the shift check in and out as usual.

## Where to find it

**Sidebar → Company → Settings → Shifts → Add shift**.

## Step by step

1. Go to **Settings → Shifts → Add shift**.
2. Enter a name such as "Night guard".
3. Set **Starts** to `20:00` and **Ends** to `08:00`. The dialog shows "Overnight shift: it ends the next day. Attendance is counted on the day the shift starts."
4. Set the **Grace period** and **Working days**. Working days refer to the day the shift **starts**.
5. Click **Save shift** and assign it to the employees.

## Example

Ganesh Sethi is a security guard at an apartment complex in Bhubaneswar on **Night guard** 20:00–08:00, grace 10 minutes, working days Monday to Saturday.

| Event | Actual time | Belongs to |
|---|---|---|
| Check-in | Mon 21 Dec, 19:55 | shift date Mon 21 Dec |
| Check-out | Tue 22 Dec, 08:05 | same record |

- Worked: 19:55 → 08:05 = 12h 10m = 730 min (no breaks) → **Present**.
- Not late (19:55 is before 20:10).

If Ganesh were very late and checked in at **00:30 on Tuesday**, the check-in still belongs to **Monday's** shift (00:30 is before the 08:00 end), and it is late by 4h 30m.

A check-in on Tuesday at 09:00 (after the 08:00 end) belongs to Tuesday's shift; with the default **Earliest check-in** of 120 minutes it would be refused until 18:00 ("Check-in opens at 06:00 PM.").

Sunday is not a working day, so a shift starting Sunday evening is a weekly off; the morning of Monday up to 08:00 still belongs to Sunday's shift date.

## Fixing night-shift times

- **Manual entry:** type the check-in and check-out, and tick **Check-out is on the next day (overnight shift)** when the check-out is after midnight.
- **Correction requests from the app** take both times on the same date, so they cannot express a check-out after midnight. For those, ask the admin to use manual entry.

## Common mistakes

- **Choosing the working days by the end day.** Working days are the days the shift **starts**.
- **Auto check-out too short.** The default **Auto check-out after** is 960 minutes (16 hours) from check-in. For a 12-hour night shift that is enough; do not set it below your longest shift.
- **Missed check-in alarm on the wrong day.** It rings at the start time plus the set minutes on each working day, in the evening for a night shift.

## Frequently asked questions

### Why does Tuesday morning's check-out appear on Monday?

Because the record is dated by the shift's start. The whole night is one day's attendance.

### Can a shift be longer than 24 hours?

No. A shift's end is at most the next day.
