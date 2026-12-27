---
id: shifts-attendance-rules
title: "Attendance rules: late, early, half day, full day, overtime and lock"
slug: shifts/attendance-rules
category: shifts
order: 40
description: "Every setting under Settings → Attendance rules, its limits and default, and what it really changes in ChefoTrack."
audience: [owner, admin]
module: attendance
permissions: [settings.manage]
status: available
keywords: [attendance rules, attendance settings, attendance policy, late after, early departure, minimum working hours, half day hours, full day hours, overtime settings, lock attendance, earliest check-in, auto check-out, accuracy limit, require location, geofence attendance]
related: [attendance/working-hours-calculation, shifts/manage-shifts, attendance/check-in-check-out, attendance/corrections, shifts/common-configuration-errors, zones/geofenced-check-in]
reviewed: 2026-12-27
---

**Settings → Attendance rules** holds the company-wide rules that turn check-ins and check-outs into a day's status. Shift times and grace periods are set per shift; everything else is here.

## Who can use it

Changing the rules needs *Manage settings* (`settings.manage`); by default only the owner has it. Others see the page read-only.

## Where to find it

**Sidebar → Company → Settings → Attendance rules**.

## Step by step

1. Open **Settings → Attendance rules**.
2. Change the numbers or switches.
3. Click **Save changes**. You see "Attendance rules saved". New check-ins use the new rules within about 15 seconds.

<!-- screenshot: /settings?tab=attendance | Attendance rules with the number fields and switches -->
![Screenshot of the Settings → Attendance rules page in the ChefoTrack Owner portal](/docs-assets/portal/settings-attendance.webp "Settings → Attendance rules — shown with an example company")

## Fields explained

| Setting | Limits | Default | What it does |
|---|---|---|---|
| Weekly off days | Mon–Sun | Sun | Fallback only. Weekly offs come from each shift's **Working days**, and every shift has at least one, so this setting is not used in practice. |
| Late after | 0–240 min | 10 | Fallback grace when a shift has no grace value. Every saved shift has one, so lateness follows the shift's **Grace period**. |
| Early departure | 0–240 min | 15 | A check-out more than this many minutes before the shift end is marked **Left early**. |
| Minimum working time | 0–1440 min | 240 | Worked time below the lower of this and **Half day from** makes a closed day **Absent**. |
| Half day from | 0–1440 min | 240 | Worked time from here up to **Full day from** is a **Half day**. Cannot be more than Full day from. |
| Full day from | 0–1440 min | 480 | Worked time from here is **Present** (or **Late** if checked in late). |
| Overtime after | 0–1440 min | 540 | Worked time above this is overtime, if **Count overtime** is on. |
| Earliest check-in | 0–720 min | 120 | How long before the shift start check-in opens. Earlier attempts get "Check-in opens at 07:30 AM." |
| Auto check-out after | 60–2880 min | 960 | A day still open this long after the first check-in is closed as **Incomplete**. |
| Check-in radius | 20–50,000 m | 200 | Saved, but not used by the current check-in rules. The zone check uses each zone's own radius. |
| Accuracy limit | 10–5,000 m | 150 | A check-in or check-out with a GPS fix less accurate than this gets the **Poor accuracy** flag. It is not refused. |
| Lock attendance after | 0–365 days | 7 | Manual entries and corrections for days older than this are refused. 0 = never lock. |
| Count overtime | on/off | off | Turns overtime calculation on. |
| Require location at check-in | on/off | on | Check-in and check-out must include a location. |
| Require being inside a zone | on/off | off | Shown only when **Work zones** is on. Refuses check-in outside the employee's zones. |

## How the lock counts days

With **Lock attendance after** = 7 and today 27 December 2026, days from 20 December onwards can still be changed; 19 December and earlier are locked. Future dates are always refused.

## How "inside a zone" is decided

When **Require being inside a zone** is on, ChefoTrack takes the employee's assigned zones (or every active zone if none are assigned), picks the nearest, and allows the check-in if the phone's position is within that zone's radius of its centre. Otherwise: "You are about 340 m from Head Office. Check in from inside the work zone." See [Work zones](/docs/zones/geofenced-check-in).

## Example

A cleaning company in Bhubaneswar runs an 8-hour shift 08:00–16:00 with a 30-minute lunch, so a normal day is 7h 30m of worked time. With the default **Full day from** of 480 minutes, every normal day would be a **Half day**. The owner sets:

- **Full day from** 420 (7h), **Half day from** 210 (3h 30m), **Minimum working time** 210,
- **Count overtime** on, **Overtime after** 480 (8h).

Now 7h 30m worked is **Present**, 8h 20m worked gives 20 min overtime, and 3h worked is **Absent**.

## Common mistakes

- **Full day from longer than a normal day's worked time.** Subtract the usual break from the shift length.
- **Changing rules and expecting old days to change.** Closed days are recalculated only when saved again.
- **Lock too short.** Corrections that arrive late cannot be approved. Seven days suits a weekly review; use 31 if you approve at month end.

## Frequently asked questions

### Where do I set the grace period?

On each shift: **Settings → Shifts → Grace period**.

### Can I have different rules for different departments?

No. Attendance rules are company-wide. Shift times, grace and working days can differ per shift.

### Does Require location stop employees with location turned off?

Yes, check-in is refused with "Your location is needed to mark attendance. Turn on location and try again." The Android app asks for a location at check-in in any case.
