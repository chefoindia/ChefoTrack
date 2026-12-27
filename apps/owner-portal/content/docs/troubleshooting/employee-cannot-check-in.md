---
id: ts-cannot-check-in
title: "Employee cannot check in"
slug: troubleshooting/employee-cannot-check-in
category: troubleshooting
order: 10
description: "Every reason ChefoTrack Field can refuse or fail a check-in, the exact message shown, and how to fix it."
audience: [employee, owner, admin, supervisor]
module: attendance
permissions: []
status: available
keywords: [cannot check in, check in not working, check-in failed, check in button disabled, location not found, outside zone, check-in opens at, already checked in, on approved leave, consent required, unable to punch in]
related: [attendance/check-in-check-out, field-app/permissions, shifts/attendance-rules, field-app/diagnostics, zones/geofenced-check-in, troubleshooting/geofence-check-in-fails]
reviewed: 2026-12-27
---

## Problem

The employee taps **Check in** and nothing is recorded, the button is greyed out, or a red **Could not check in** box appears.

## Possible causes

| Message or symptom | Cause |
|---|---|
| Button disabled, "Connect to the internet to check in." | The phone is offline. |
| **Location permission needed** — "Allow location so your check-in location can be recorded." | Location permission denied. |
| **Location is off** — "Turn on Location (GPS) and try again." | GPS switched off. |
| **Location not found** — "Could not get your location. Move near a window or outdoors and try again." | No GPS fix within 25 seconds. |
| "Accept the location tracking notice in the app before checking in." | The notice was never accepted. |
| "You are already checked in." | A day is already open (perhaps from another phone, or the screen is out of date). |
| "Check-in opens at 07:30 AM." | Earlier than **Earliest check-in** before the shift start. |
| "You are on approved leave today." / button **On leave today** | Approved full-day leave covers today. |
| "You have already completed attendance for today." | Checked out already, and **Check in again after check-out** is off. |
| "No work zone is set up for you. Ask your administrator." | Zone check-in is required but no active zone exists for the employee. |
| "You are about 340 m from Head Office. Move inside the work zone and try again." | Zone check-in is required and the phone is outside the nearest zone's radius. |
| "Your location is needed to mark attendance. Turn on location and try again." | No location was sent and **Require location at check-in** is on. |
| "Your employee account is not active." | The employee is suspended or inactive. |
| "Cannot reach the ChefoTrack server. Check your internet connection and try again." | No connection to the server. |

## How to identify the issue

1. Read the exact message in the red box on **Today**.
2. Open **Profile → Diagnostics**: check **Location permission**, **Location (GPS) on**, **Network** and **Reachability**.
3. In the Owner portal, open **Attendance → Daily register** for today and check the employee's status (On leave, already Working).
4. Check the employee's shift (**Employees →** *employee*) and **Settings → Attendance rules** (Earliest check-in, Require being inside a zone).

## How to fix it

1. **Offline:** connect to mobile data or Wi-Fi, pull down on **Today**, and tap **Check in**.
2. **Permission or GPS:** open **Profile → Permissions** and complete the steps; switch Location on.
3. **No fix:** step outside or near a window, wait a few seconds, try again. Turn on precise location.
4. **Notice not accepted:** the app opens the notice; tick it and tap **Accept and continue**.
5. **Already checked in:** pull down to refresh. If the day is open from another phone, check out there, or ask the admin.
6. **Too early:** wait until the time shown, or the owner increases **Earliest check-in**.
7. **On leave:** if the employee is working after all, they cancel the leave before it starts, or the admin records the day with [manual entry](/docs/attendance/manual-entry).
8. **Already completed:** the owner switches on **Check in again after check-out**, or the admin uses manual entry.
9. **Zone errors:** move inside the work zone; or the admin assigns the right zone, enlarges its radius, or switches off **Require being inside a zone**.
10. **Not active:** the admin reactivates the employee in **Employees**.

## Expected result

The app shows "Checked in at 9:32 AM. Location sharing is on until you check out." and the employee appears as **Working** in the Daily register.

## When to contact support

If the message is not in the list above, or the server cannot be reached while other apps work, send a screenshot of the message and of **Profile → Diagnostics** to ChefoTech: phone/WhatsApp **+91 99381 79834** (or +91 97777 05759), e-mail **chefoindia25@gmail.com**.
