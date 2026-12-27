---
id: shifts-config-errors
title: "Common shift and attendance setup mistakes"
slug: shifts/common-configuration-errors
category: shifts
order: 50
description: "Setup mistakes that make attendance look wrong, the messages ChefoTrack shows when saving shifts and rules, and how to fix each one."
audience: [owner, admin]
module: shifts
permissions: [settings.manage]
status: available
keywords: [shift error, everyone late, everyone half day, wrong absent, shift not saving, cannot delete shift, shift in use, half-day threshold error, attendance setup problem]
related: [shifts/manage-shifts, shifts/attendance-rules, shifts/overnight-shifts, shifts/holidays-and-weekly-offs, attendance/working-hours-calculation]
reviewed: 2026-12-27
---

Most "attendance is wrong" reports come from a few setup choices. This page lists them with their symptoms and fixes, and explains the error messages you may see when saving.

## Symptoms and causes

| What you see | Likely cause | Fix |
|---|---|---|
| Nearly everyone is **Half day** | **Full day from** is longer than a normal day's worked time (shift length minus the usual break). | Lower **Full day from** in **Settings → Attendance rules**. See [Attendance rules](/docs/shifts/attendance-rules). |
| Everyone is **Late** by a few minutes | Shift **Grace period** is 0, or the shift start is earlier than the real start. | Edit the shift's **Starts** and **Grace period**. |
| Changing **Late after** has no effect | Lateness uses the shift's **Grace period**. | Change the grace on the shift. |
| People marked **Absent** on Sunday | Sunday is ticked in the shift's **Working days**. | Untick it. Days already written stay Absent; fix them with manual entry. |
| Changing **Weekly off days** has no effect | Weekly offs come from the shift's working days. | Edit the shift. |
| An employee is judged on the wrong hours | The employee has no shift and the **default** shift is a different one. | Assign the shift on the employee's profile. |
| A night guard's morning check-out shows on the wrong date | Expected: attendance is dated by the shift's start day. | See [Overnight shifts](/docs/shifts/overnight-shifts). |
| Night shift closed as **Incomplete** | **Auto check-out after** is shorter than the shift. | Set it longer than your longest shift. |
| Employees get "Check-in opens at …" | **Earliest check-in** is too short for people who arrive early. | Increase it (up to 720 minutes). |
| Overtime is always 0 | **Count overtime** is off, or **Overtime after** is higher than anyone works. | Switch it on and set the threshold. |
| Break allowance on the shift has no effect | It is display only. | Use **Settings → Breaks → Daily break allowance**. |
| **Check-in radius** has no effect | Zone checks use each zone's radius. | Change the zone's radius under **Zones**. |
| Corrections cannot be approved | The day is older than **Lock attendance after**. | Raise the lock, or decide requests sooner. |

## Messages when saving

| Message | Meaning |
|---|---|
| "A shift cannot start and end at the same time." | **Starts** and **Ends** are equal. |
| "Make another shift the default before deleting this one." | You tried to delete the default shift. |
| "3 employee(s) still use this shift. Move them first." | Reassign those employees, then delete. |
| "Half-day threshold cannot exceed the full-day threshold" | **Half day from** is more than **Full day from**. |
| "At least 60" (Auto check-out after) and similar | A number is outside the allowed range. The ranges are listed in [Attendance rules](/docs/shifts/attendance-rules). |
| "Only the company owner can change permissions." | Shown on Role permissions; not a shift error. |

## A quick setup check

```flow
Shift start and end correct -> Grace period set -> Working days ticked -> Shift assigned to each employee -> Full day from = shift length minus usual break -> Holidays added for the year
```

## Example

A courier franchise in Balasore reported that every rider was a **Half day**. Their shift was 09:00–18:00 with a one-hour lunch break taken in the app, so riders worked about 8h. **Full day from** had been set to 540 (9h). Setting it to 480 fixed new days; the owner then used manual entry for the previous week's days that were still within the 7-day lock.

## Frequently asked questions

### Will fixing a rule fix past days?

No. Closed days keep their figures until they are saved again by manual entry or an approved correction.

### Who can change these settings?

Users with *Manage settings* (`settings.manage`). By default only the owner.
