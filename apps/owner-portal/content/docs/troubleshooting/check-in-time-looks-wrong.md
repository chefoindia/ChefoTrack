---
id: ts-check-in-time-wrong
title: "Check-in time looks wrong"
slug: troubleshooting/check-in-time-looks-wrong
category: troubleshooting
order: 40
description: "Why a check-in or check-out time in ChefoTrack differs from what the employee expected, and how to correct it."
audience: [owner, admin, supervisor, employee]
module: attendance
permissions: [attendance.view]
status: available
keywords: [wrong time, time mismatch, time difference, check in time wrong, wrong timezone, phone clock wrong, attendance time incorrect, wrong date attendance, night shift date wrong, check out time wrong]
related: [attendance/check-in-check-out, attendance/corrections, attendance/manual-entry, shifts/overnight-shifts, attendance/working-hours-calculation]
reviewed: 2026-12-27
---

## Problem

A check-in or check-out time in the portal or app is not the time the employee remembers, or the day appears on the wrong date.

## Possible causes

1. **The phone clock is wrong.** ChefoTrack uses the **server's** clock, not the phone's. If the phone is a few minutes off, the recorded time is still correct; it just differs from the phone.
2. **The company time zone is wrong.** All times are shown in the company time zone (**Settings → Company profile**, Asia/Kolkata by default). A wrong zone shifts every time by hours.
3. **The employee tapped later than they think.** The time is when the request reached the server, after the app got a GPS fix (up to 25 seconds) and sent it.
4. **Overnight shift.** A check-out after midnight is on the record of the day the shift started.
5. **Automatic check-out.** A day closed by the server shows the check-out at the shift end or the last time the phone was heard from, and is **Incomplete**.
6. **The day was edited.** A manual entry or approved correction changed it (badge **Manual**, source manual or correction).
7. **Check in again.** The first check-in time is kept; later check-ins are listed separately.

## How to identify the issue

1. Open the day in **Attendance** (portal). The **Check-in** card shows the time and, if not from the app, **Source**.
2. Look for the **Auto-closed** or **Manual** badges and the **Checked in again** box.
3. Compare the company time zone in **Settings → Company profile** with the employee's location.
4. In the app, **Profile → Company → Time zone** shows the zone in use.

## How to fix it

1. **Phone clock:** no fix is needed for attendance. Set the phone to automatic date and time so the phone and ChefoTrack agree.
2. **Company time zone:** the owner corrects it in **Settings → Company profile**. Existing records keep their stored instants and display in the new zone.
3. **Genuinely wrong time** (forgot to check in or out, phone died): the employee requests an [attendance correction](/docs/attendance/corrections), or an admin uses [manual entry](/docs/attendance/manual-entry).
4. **Overnight date:** expected behaviour; see [Overnight shifts](/docs/shifts/overnight-shifts).

## Expected result

Times match what really happened, in the company time zone, and the day's worked time and status are recalculated.

## When to contact support

If a check-in made from the app shows a time far from when it was made, and the company time zone is right, contact ChefoTech with the employee name, date and a screenshot of the day sheet: phone/WhatsApp **+91 99381 79834** (or +91 97777 05759), e-mail **chefoindia25@gmail.com**.
