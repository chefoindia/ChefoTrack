---
id: attendance-working-hours
title: "How working hours, late marks and day status are calculated"
slug: attendance/working-hours-calculation
category: attendance
order: 30
description: "The exact rules ChefoTrack uses for worked time, breaks, late arrival, early departure, overtime, half day, absent and automatic check-out, with worked examples."
audience: [owner, admin, supervisor, employee]
module: attendance
permissions: [attendance.view]
status: available
keywords: [worked hours, working hours calculation, late arrival, late mark, grace period, early departure, early going, overtime, OT, half day rule, full day hours, minimum hours, auto checkout, incomplete attendance]
related: [attendance/how-attendance-works, shifts/attendance-rules, shifts/manage-shifts, attendance/breaks, attendance/check-in-again, attendance/corrections]
reviewed: 2026-12-27
---

ChefoTrack works out every attendance figure on the server from the check-in, check-out and break times. This article gives the exact rules, the settings they use, and worked examples.

## What it does

When a day is saved (check-in, start or end of a break, check-out, manual entry, approved correction) ChefoTrack recalculates:

- **Worked** time,
- **Breaks** time,
- **Off duty** time (when the employee checked out and checked in again),
- **Late** and the minutes late,
- **Left early** and the minutes early,
- **Overtime**,
- the day's **status**.

All times are server times and all arithmetic happens in the company's time zone (**Settings → Company profile**, Asia/Kolkata by default).

## Who can use it

Everyone who sees attendance sees these figures. The rules are changed under **Settings → Attendance rules** and **Settings → Shifts** by users with *Manage settings* (`settings.manage`); by default only the owner has it.

## The settings involved

| Setting | Where | Default |
|---|---|---|
| Shift **Starts** / **Ends** | Settings → Shifts | set when the company signed up |
| Shift **Grace period** | Settings → Shifts | 10 min |
| **Early departure** | Settings → Attendance rules | 15 min |
| **Minimum working time** | Settings → Attendance rules | 240 min (4h) |
| **Half day from** | Settings → Attendance rules | 240 min (4h) |
| **Full day from** | Settings → Attendance rules | 480 min (8h) |
| **Count overtime** / **Overtime after** | Settings → Attendance rules | off / 540 min (9h) |
| **Auto check-out after** | Settings → Attendance rules | 960 min (16h) |

## Worked time

```flow
Check-out time - Check-in time -> minus break minutes -> minus off-duty minutes -> Worked time
```

- **Check-in time** is always the **first** check-in of the day.
- **Breaks** are added up from every break of the day. A break still running at check-out ends at the check-out time.
- **Off duty** is the gap between a check-out and the next "check in again" on the same day. See [Check in again after checking out](/docs/attendance/check-in-again).
- Each interval is rounded to the nearest whole minute. Worked time is never negative.

While the employee is still checked in, the portal and the app show worked time **up to now**, and it keeps growing until check-out.

> [!NOTE]
> The shift's **Break allowance** field is not subtracted. Only breaks the employee actually started and ended in the app reduce worked time.

## Late arrival

A check-in is **late** when it is later than **shift start + the shift's Grace period**.

- **Minutes late** are counted from the **shift start**, not from the end of the grace period.
- Lateness is judged on the first check-in only.
- Without a shift there is no late mark.

> [!NOTE]
> **Late after** in Attendance rules is used only when a shift has no grace value of its own. Every shift saved in ChefoTrack has a grace period (0–120 minutes), so in practice the shift's **Grace period** decides lateness.

## Early departure

A check-out is **early** when it is more than **Early departure** minutes before the shift end. **Minutes early** are counted back from the shift end.

## Overtime

Only when **Count overtime** is on: overtime = worked time − **Overtime after**, if positive. Overtime is not linked to the shift end; it depends only on worked time.

## Status of a closed day

When the employee checks out, the status is set from worked time:

| Worked time | Status |
|---|---|
| At least **Full day from** | **Present**, or **Late** if the check-in was late |
| At least the lower of **Half day from** and **Minimum working time**, but less than Full day | **Half day** |
| Less than that | **Absent** |

With the defaults (half day 240, minimum 240, full day 480): under 4h is Absent, 4h to 7h 59m is Half day, 8h or more is Present or Late.

A late employee who works only a half day is shown as **Half day** with the late mark still on the record.

## Automatic check-out

If an employee is still checked in **Auto check-out after** minutes after their first check-in (16 hours by default), the server closes the day. It checks every 5 minutes.

- The check-out time is set to the **shift end** if the phone was last heard from after the shift end, otherwise to the **last time the phone sent a location or heartbeat**. It is never set to the moment of the sweep.
- Any open break ends at that time.
- The status is **Incomplete** whatever the worked time, and the flag **Auto-closed** is added.
- Owners, admins and supervisors get "Sanjay Behera did not check out" (through the **Check-out** notification rule).

To fix it, the employee requests a [correction](/docs/attendance/corrections) with the real check-out time, or an admin uses [manual entry](/docs/attendance/manual-entry). The status is then worked out again from the times.

## Example

Shift **General shift** 09:30–18:30, grace 10 min, default rules (overtime off).

**Day 1 — Rakesh Nayak**

- Check-in 09:41, check-out 18:20, lunch break 13:30–14:15 (45 min).
- Gross time: 09:41 → 18:20 = 8h 39m = 519 min.
- Worked: 519 − 45 = **474 min (7h 54m)**.
- Late: 09:41 is after 09:30 + 10 = 09:40, so **late by 11 min** (09:30 → 09:41).
- Early departure: the limit is 18:30 − 15 = 18:15. 18:20 is not earlier, so not early.
- Status: 474 is less than 480 but at least 240 → **Half day** (with the late mark).

**Day 2 — Rakesh Nayak**

- Check-in 09:25, check-out 19:10, breaks 60 min.
- Gross: 9h 45m = 585 min. Worked: 585 − 60 = **525 min (8h 45m)**.
- Not late (09:25 is before 09:40). Not early.
- Status: 525 ≥ 480 → **Present**.
- If **Count overtime** were on with **Overtime after** 480: overtime = 525 − 480 = **45 min**.

**Day 3 — Anita Pradhan, left early**

- Check-in 09:30, check-out 17:00, no breaks. Worked: 7h 30m = 450 min → **Half day**.
- 17:00 is before 18:15 → **left early by 90 min** (17:00 → 18:30).

## What happens next

- The portal's day sheet explains a Half day or Absent status, for example "Half day: worked 7h 54m, less than the 8h needed for a full day."
- Changing a rule or a shift later does **not** recalculate closed days. A day is recalculated only when it is saved again (manual entry or approved correction). The shift times are copied onto the record at check-in.

## Common mistakes

- **Setting Full day from to the whole shift length.** A 9-hour shift with a 1-hour lunch gives 8h of worked time. Setting Full day from to 540 makes almost everyone a Half day.
- **Expecting Late after to change lateness.** Change the shift's **Grace period** instead.
- **Expecting overtime from the shift end.** Overtime counts worked time above **Overtime after**.

## Frequently asked questions

### Does a late check-in reduce worked time?

Worked time is simply measured from the actual check-in. Arriving 20 minutes late means 20 fewer worked minutes unless the employee stays later.

### Are breaks paid or unpaid in ChefoTrack?

ChefoTrack does not handle pay. Break minutes are subtracted from worked time.

### Why does a day still say Incomplete after I fixed it?

Only a saved change recalculates the day. Approve the correction or save a manual entry with the check-out time; the status is then set from the times, or from the **Status override** if you choose one.
