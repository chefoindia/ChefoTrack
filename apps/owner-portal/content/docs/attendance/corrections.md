---
id: attendance-corrections
title: "Attendance corrections: request and approve"
slug: attendance/corrections
category: attendance
order: 60
description: "How an employee asks to fix a wrong or missed check-in or check-out from ChefoTrack Field, and how an owner, admin or supervisor approves or rejects it."
audience: [owner, admin, supervisor, employee]
module: attendance
permissions: [corrections.approve, attendance.view]
status: available
keywords: [attendance correction, regularisation, regularization, missed punch, forgot to check out, wrong check-in time, correction request, approve correction, reject correction, attendance lock]
related: [attendance/manual-entry, attendance/working-hours-calculation, attendance/check-in-again, field-app/history-and-profile, attendance/attendance-register-and-history]
reviewed: 2026-12-27
---

A correction is an employee's request to change a check-in or check-out time. Someone with approval rights approves or rejects it; an approved correction updates the attendance record and the day's figures are worked out again.

## What it does

- The employee picks a day, types the correct check-in and/or check-out time and gives a reason.
- Owners, admins and the employee's supervisor are notified.
- The request waits in **Attendance → Correction requests**.
- **Approve** writes the requested times into the day's record and recalculates worked time, late, early, overtime and status.
- **Reject** leaves the record unchanged. Either way the employee is told the decision and your note.

## Why use it

Phones run out of charge, people forget to check out, and a day closed as **Incomplete** needs the real check-out time. Corrections keep the employee's original record, the request and your decision on file, instead of someone changing times quietly.

## Who can use it

- **Employees** request corrections in ChefoTrack Field, for their own days only.
- **Approving or rejecting** needs *Approve corrections* (`corrections.approve`). Owners have it; admins and supervisors have it by default. Supervisors can only decide for their own people.
- **Seeing the list** needs *View attendance* (`attendance.view`) to open the Attendance page.

## Before you start

- The feature is on by default. It is controlled by **Settings → Modules & features → Employee app features → Attendance corrections**. When it is off, the app hides **Request correction** and the server refuses new requests.
- The day must not be **locked**. Days older than **Lock attendance after** (7 days by default, **Settings → Attendance rules**) cannot be corrected, and future dates are refused.

## Where to find it

- **Employee:** ChefoTrack Field → **History** → **Request correction** (top of the screen), or tap a day → **Request correction**.
- **Approver:** **Sidebar → People → Attendance → Correction requests**.

## Step by step

### Request a correction (employee)

1. Open the **History** tab.
2. Tap **Request correction**, or tap the day in the list and then **Request correction** at the bottom of the day sheet.
3. In **Request a correction**, check the **Date** (tap it to choose another day; future days cannot be picked).
4. Type the corrected **Check-in** and/or **Check-out** time in 24-hour form, for example `09:30` or `18:05`. Leave one empty to keep it as it is.
5. In **Reason**, explain what should be corrected and why (at least 3 characters).
6. Tap **Send request**. The app shows "Correction for Mon, 21 Dec 2026 sent for approval."

<!-- screenshot: android:History | Request a correction sheet with date, check-in, check-out and reason -->

### Approve or reject (owner, admin, supervisor)

1. Go to **Attendance → Correction requests**. The **Pending** filter is selected.
2. Read the row: employee, day, the requested times ("In 9:30 AM", "Out …") and the reason.
3. Click **Approve** or **Reject**.
4. Optionally type a **Note to the employee** (up to 300 characters).
5. Click **Approve** (or **Reject**) in the dialog. You see "Correction approved — attendance updated" or "Correction rejected".

<!-- screenshot: /attendance?tab=corrections | Correction requests tab with Approve and Reject buttons -->

## Fields explained

| Field | What to enter | Required | Notes |
|---|---|---|---|
| Date | The day to fix | Yes | Today or earlier, and not locked. |
| Check-in | `HH:mm`, 24-hour, company time zone | One of the two | Empty keeps the current check-in. |
| Check-out | `HH:mm`, 24-hour, company time zone | One of the two | Empty keeps the current check-out. Both times are on the chosen date. |
| Reason | What is wrong and why | Yes | 3–500 characters. |
| Note to the employee | Your comment | No | Shown to the employee with the decision. |

## Example

Pradeep Jena's phone switched off at 17:10 on Monday 21 December 2026 and he could not check out. The next morning his day shows **Incomplete** with **Auto-closed**, check-out 17:10 (the last time the phone was heard from).

1. He opens **History**, taps 21 December, **Request correction**.
2. Check-out: `18:35`. Reason: "Phone battery died at site in Jaydev Vihar, left at 6:35 pm."
3. His supervisor approves with the note "Confirmed with customer."

The record now has check-out 18:35 with source **correction**. With check-in 09:28 and 30 minutes of breaks: 09:28 → 18:35 = 547 min − 30 = **517 min (8h 37m)** → **Present**.

## What happens next

- **Approved:** the record's times are replaced, its figures recalculated, and it gets the **Manual** badge; the employee's app shows "Edited by: Administrator". Any running location session for that day is stopped at the new check-out. The change is written to the **Audit log** with the before and after values.
- **Rejected:** nothing changes on the record.
- The employee gets an in-app notification "Correction approved" or "Correction rejected", with your note. It appears in the app's **Notifications** screen.
- The decision shows in the list with its status (**Pending**, **Approved**, **Rejected**) and in the day sheet under **Correction requests**.

## Common mistakes

- **Two requests for the same day.** Only one pending request per day is allowed: "A correction for this day is already waiting for approval."
- **Waiting too long.** If the day becomes locked before you approve, approval is refused with "Attendance older than 7 days is locked." Decide requests within the lock period, or raise **Lock attendance after**.
- **Overnight shifts.** Both times are taken on the chosen date, so a check-out after midnight cannot be requested this way. Use [manual entry](/docs/attendance/manual-entry), which has **Check-out is on the next day (overnight shift)**.
- **Wrong time format.** Type `18:05`, not `6:05 pm`.

## Troubleshooting

- **No Request correction button:** Attendance corrections is switched off.
- **"Turned off by your company."** The feature was switched off after the app last refreshed.
- **Correction not in the list:** check the filter (**Pending / Approved / Rejected / All**). Supervisors see only their own people.

## Frequently asked questions

### Can a correction add a day the employee never checked in?

Yes. If there is no record, approving creates one with the requested times, using the employee's shift.

### Can the approver change the requested time?

No. Approve applies the times exactly as requested. To use different times, reject it with a note, or use manual entry.

### Does the status change automatically after approval?

Yes. The status is worked out again from the new times, including an **Incomplete** day.
