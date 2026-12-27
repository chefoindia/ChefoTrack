---
id: attendance-check-in-out
title: "Check in and check out"
slug: attendance/check-in-check-out
category: attendance
order: 20
description: "How employees start and end their working day in the ChefoTrack Field app, which checks the server makes, and what the owner portal records."
audience: [owner, admin, supervisor, employee]
module: attendance
permissions: [attendance.view]
status: available
keywords: [punch in, punch out, clock in, clock out, mark attendance, start day, end day, checkin, checkout, chek in, GPS attendance, attendance location, server time]
related: [attendance/how-attendance-works, attendance/working-hours-calculation, attendance/check-in-again, attendance/corrections, field-app/today-screen, troubleshooting/employee-cannot-check-in]
reviewed: 2026-12-27
---

Employees mark attendance by tapping **Check in** at the start of work and **Check out** at the end, in the ChefoTrack Field Android app. This article explains what happens at each tap, which rules can refuse it, and where you see the result in the owner portal.

## What it does

- **Check in** opens the employee's attendance record for the day, stamps the time and the phone's location, and starts location sharing.
- **Check out** closes the record, ends any break that is still running, works out the worked time and the day's status, and stops location sharing.

Location is shared with the company **only between check-in and check-out**. Before check-in and after check-out the app records nothing.

## Why use it

- Times come from the **ChefoTrack server clock**, not the phone, so changing the phone's clock does not change attendance.
- Every check-in and check-out carries a location, an accuracy figure and (once looked up) a street address, so you can see where the day started and ended.
- Late arrival, early departure, worked time and overtime are calculated automatically. See [How working hours are calculated](/docs/attendance/working-hours-calculation).

## Who can use it

- **Employees** check in and out from ChefoTrack Field. Their employee profile must be **Active**; a suspended or inactive employee gets "Your employee account is not active."
- **Owners, admins and supervisors** see the results on the **Attendance** page. This needs the *View attendance* permission (`attendance.view`). Supervisors only see their own people.
- Check-in cannot be done from the owner portal. An admin with *Manage attendance* (`attendance.manage`) can type times in with [Manual entry](/docs/attendance/manual-entry).

## Before you start

- The employee has been added and has signed in to ChefoTrack Field. See [Sign in to ChefoTrack Field](/docs/field-app/sign-in-and-activation).
- The employee has accepted the **Location tracking notice** shown before the first check-in. Until then the server refuses check-in with "Accept the location tracking notice in the app before checking in."
- Location permission is allowed and Location (GPS) is on. See [Permissions the app asks for](/docs/field-app/permissions).
- The phone is online. Check-in and check-out are sent to the server straight away; they are not queued offline.

## Where to find it

- **Employee:** ChefoTrack Field → **Today** tab → **Check in** / **Check out**.
- **Owner portal:** **Sidebar → People → Attendance → Daily register**.

<!-- screenshot: android:Today | Today screen before check-in, with the blue Check in button -->

## Step by step

### Check in (employee)

1. Open ChefoTrack Field. The **Today** tab opens.
2. Tap **Check in**.
3. If location is not allowed "all the time", the app asks **Allow location all the time?** Tap **Fix now** to change it, or **Check in anyway**.
4. Wait while the app shows "Check in: getting your location…" and then "improving accuracy (±N m)…". It waits up to 25 seconds for a fix of 30 m or better; if it does not get one, it uses the best fix it found.
5. The app shows "Sending to the server…" and then, for example, "Checked in at 9:32 AM. Location sharing is on until you check out."
6. If voice announcements are on, the phone says "Checked in at 9:32 AM. Your location is now being shared with *your company* until you check out."

A notification "ChefoTrack is sharing your location while you are checked in" stays in the status bar until check-out.

### Check out (employee)

1. On the **Today** tab, tap **Check out**.
2. Read the confirmation **Check out now?**, which shows the time worked so far, and tap **Check out**.
3. The app gets a location (up to 20 seconds), sends it, and shows "Checked out at 6:31 PM. Worked 8h 10m. Location sharing has stopped."

<!-- screenshot: android:Today | Check out now? confirmation sheet with Worked so far -->

## What the server checks

Each check-in is checked in this order. The first rule that fails refuses the check-in with the message shown.

| Check | Message the employee sees | Setting behind it |
|---|---|---|
| Location sent | "Your location is needed to mark attendance. Turn on location and try again." | **Require location at check-in** (on by default) |
| Not already checked in | "You are already checked in." | — |
| Already checked out today | Asks for a reason to [check in again](/docs/attendance/check-in-again), or "You have already completed attendance for today." if that is switched off | **Check in again after check-out** |
| Approved full-day leave today | "You are on approved leave today." | Approved leave |
| Too early | "Check-in opens at 07:30 AM." | **Earliest check-in** (120 minutes before shift start by default) |
| Inside a work zone | "No work zone is set up for you. Ask your administrator." or "You are about 340 m from Head Office…" | Only when **Work zones** is on and **Require being inside a zone** is on |

Check-out needs only that the employee is checked in ("You are not checked in." otherwise) and, when **Require location at check-in** is on, a location.

> [!NOTE]
> The Android app always fetches a location before check-in, even if **Require location at check-in** is off. Check-out skips the location when that setting is off.

## What is recorded

For both check-in and check-out ChefoTrack stores:

| Item | Where it comes from |
|---|---|
| Time | The server's clock at the moment the request arrived. This is the official time. |
| Device time | The phone's own clock, kept for reference only. It never decides anything. |
| Latitude, longitude, accuracy | The phone's GPS fix. |
| Address | Looked up from the coordinates in the background, a few seconds later. |
| Zone | The nearest work zone and whether the fix was inside it (only shown when Work zones is on). |
| Source | **app** for a normal check-in; **manual**, **correction** or **system** when the time was set another way. |

The record also gets **flags** that the owner sees as coloured badges:

| Flag | When it is added |
|---|---|
| Mock location | The phone reported a fake (mock) location provider. |
| Poor accuracy | The fix was less accurate than the **Accuracy limit** (150 m by default). The check-in is still accepted. |
| Outside zone | Work zones is on and the fix was outside the employee's zone. |
| Non-working day | The day is not one of the working days of the employee's shift. |
| Auto-closed | No check-out was made and the server closed the day. See [How working hours are calculated](/docs/attendance/working-hours-calculation#automatic-check-out). |

### Which date a check-in belongs to

Attendance is kept per **shift date** in the company's time zone. For a normal day shift that is the calendar date. For an overnight shift (for example 22:00–06:00) a check-in made after midnight but before the shift's end time belongs to the previous day's shift. See [Overnight shifts](/docs/shifts/overnight-shifts).

## Example

Sanjay Behera, a field technician for a pest-control company in Bhubaneswar, works the **General shift** 09:30–18:30 with a 10-minute grace period.

- He taps **Check in** at 09:36 at a customer site in Saheed Nagar. The fix is ±12 m. The record shows check-in 9:36 AM, not late (09:36 is before 09:30 + 10 min = 09:40), with the address of the site.
- He taps **Check out** at 18:34. His day is closed and the worked time is calculated.

## What happens next

- The owner portal updates live: the employee appears as **Working** in the **Daily register** and on the live map.
- Owners, admins and the employee's supervisor get a notification such as "Sanjay Behera checked in at 09:36 AM", if the **Check-in** notification rule is on (in-app is on by default). A late check-in also triggers the **Late arrival** rule.
- After check-out, the day shows the check-out time, worked time, breaks and status.
- Every check-in and check-out is written to the **Audit log**.

## Common mistakes

- **Checking in from home before the shift.** If check-in is refused as too early, wait until the time shown.
- **Expecting check-in to work offline.** The app shows "Connect to the internet to check in." Only location points are stored offline.
- **Signing out instead of checking out.** Signing out of the app does not check you out; the profile screen offers **Check out & sign out**.
- **Forgetting to check out.** The server closes the day as **Incomplete** after the auto check-out time. Ask for a [correction](/docs/attendance/corrections).

## Troubleshooting

- Check-in refused: see [Employee cannot check in](/docs/troubleshooting/employee-cannot-check-in).
- Time looks different from the phone: see [Check-in time looks wrong](/docs/troubleshooting/check-in-time-looks-wrong).

## Frequently asked questions

### Can an employee check in from the owner portal?

No. Check-in and check-out are made only from ChefoTrack Field. An admin with *Manage attendance* can enter times with [Manual entry](/docs/attendance/manual-entry).

### Is the location tracked after check-out?

No. Location sharing starts at check-in and stops at check-out. The server also drops any location point whose time falls outside a check-in session.

### Can an employee check in on a holiday or weekly off?

Yes. The Today screen says "Today is a holiday. You can still check in if you are working." A check-in on a day that is not one of the shift's working days gets the **Non-working day** flag.

### Can an employee check in on a day of approved leave?

Not on a full-day leave: the server answers "You are on approved leave today." A half-day leave does not block check-in.
