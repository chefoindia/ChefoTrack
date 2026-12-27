---
id: attendance-recheck-in
title: "Check in again after checking out (multiple check-ins)"
slug: attendance/check-in-again
category: attendance
order: 50
description: "How an employee who has already checked out can check in again on the same day with a reason, how the gap is treated, and how owners switch it on or off."
audience: [owner, admin, supervisor, employee]
module: attendance
permissions: [attendance.view, settings.manage]
status: available
keywords: [check in again, re-check-in, recheck in, multiple check-ins, second check-in, checked out by mistake, called back to work, resume work, off duty]
related: [attendance/check-in-check-out, attendance/working-hours-calculation, attendance/corrections, settings/modules-and-features]
reviewed: 2026-12-27
---

Sometimes an employee checks out and then has to work again the same day. ChefoTrack lets them **check in again** by giving a reason. The day stays one attendance record; the time in between is counted as off duty.

## What it does

- After a check-out, the **Today** tab shows **Check in again** instead of **Check in**.
- The employee picks a reason and writes a short note. The server reopens the same day's record and location sharing starts again.
- The **first check-in time stays** as it was. Lateness is judged on it.
- The gap from the check-out to the new check-in is stored as **Off duty** and is not counted as worked.
- The owner is notified with the reason and the note.

## Why use it

Field staff are often called back: a customer phones after the technician has left, or someone taps **Check out** by mistake. Without this, the second stretch of work would not be recorded at all.

## Who can use it

- **Employees** use it in ChefoTrack Field.
- The switch is changed by users with *Manage settings* (`settings.manage`).

## Before you start

The feature is **on** by default. It is controlled by **Settings → Modules & features → Employee app features → Check in again after check-out**. When it is off, the app shows **Done for today** after check-out, and the server answers "You have already completed attendance for today."

## Where to find it

ChefoTrack Field → **Today** → **Check in again**.

## Step by step

1. After checking out, open the **Today** tab. It says "You checked out at 1:05 PM. Checking in again needs a reason."
2. Tap **Check in again**.
3. In the **Check in again** sheet, choose a **Reason**:
   - More work to finish
   - Called back to work
   - Checked out by mistake
   - Travel for work
   - Other
4. In **Note**, write what you are working on (at least 3 characters, up to 300).
5. Tap **Check in again**. The app gets your location and sends it.
6. The app shows "Checked in again at 3:00 PM. Location sharing is on until you check out."
7. When the extra work is done, tap **Check out** as usual.

<!-- screenshot: android:Today | Check in again sheet with the reason list and Note field -->

## What is checked

- The usual location and work-zone rules apply, as for the first check-in.
- The **Earliest check-in** rule and the **approved leave** rule do not apply to checking in again.
- An employee can check in again more than once a day. Each time is listed.

## Example

Bikash Mohanty, an AC technician in Bhubaneswar, works 09:30–18:30.

- Checks in 09:30, checks out at 13:00 thinking the day's jobs are done.
- At 15:00 a customer in Patia calls. He taps **Check in again**, chooses **Called back to work**, writes "Patia AC leaking, revisit", and checks out at 18:00.

Calculation:

- Gross time: 09:30 → 18:00 = 8h 30m = 510 min.
- Off duty: 13:00 → 15:00 = 120 min.
- Worked: 510 − 120 = **390 min (6h 30m)** → **Half day** with the default rules.

The owner sees "Bikash Mohanty checked in again at 03:00 PM — called back to work: "Patia AC leaking, revisit"."

## What happens next

- **Daily register:** the check-in column shows "Checked in again" (or "Checked in again ×2").
- **Day sheet:** a **Checked in again** box lists each stretch, for example "1:00 PM → 3:00 PM · Called back to work", with the note, and "Off duty in between: 2h (not counted as worked)."
- **Employee app:** the Today card and History show each check-out and check-in again with the reason, and **Off duty**.
- The **Audit log** records the action as a check-in again.
- The early-departure mark and the status are worked out again at the final check-out.

## Common mistakes

- **Using it to fix a wrong check-out time.** If the check-out was simply wrong, ask for a [correction](/docs/attendance/corrections) instead; checking in again counts the gap as off duty.
- **Leaving the note empty.** The note is required.

## Frequently asked questions

### Does checking in again create a second attendance record?

No. It is the same day's record, reopened. The first check-in time does not change.

### Can I see why someone checked in again?

Yes. The reason and note are in the notification, on the day sheet and in the Audit log.

### Is the off-duty time tracked on the map?

No. Location sharing stops at check-out and starts again at the next check-in. The day's route, its distance and the **Distance travelled** report include every working session, and the jump from where they checked out to where they checked in again is not counted as travel.
