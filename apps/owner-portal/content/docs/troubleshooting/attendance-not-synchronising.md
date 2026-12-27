---
id: ts-not-synchronising
title: "Attendance or location is not synchronising"
slug: troubleshooting/attendance-not-synchronising
category: troubleshooting
order: 20
description: "What to do when the owner does not see an employee's check-in, route or live location, or the phone has location points waiting to upload."
audience: [employee, owner, admin, supervisor]
module: attendance
permissions: []
status: available
keywords: [not syncing, sync problem, offline data not uploading, location not updating, tracking interrupted, route missing, points waiting, upload failed, live location not showing, data not reaching server]
related: [attendance/offline-attendance, field-app/diagnostics, field-app/permissions, location/live-tracking]
reviewed: 2026-12-27
---

## Problem

- The owner does not see an employee's check-in or check-out, or
- the live map shows an old location or **Interrupted**, or
- the route in Location history has gaps, or
- the phone shows locations waiting to upload.

## Possible causes

1. **The check-in or check-out never reached the server.** These are not saved offline; if the phone was offline the action failed with an error.
2. **The phone is offline.** Location points are stored on the phone and upload when it reconnects.
3. **Android stopped location sharing**: battery optimisation, "Allow all the time" not granted, or the phone restarted.
4. **Location or GPS turned off** during the day.
5. **The portal page is old.** The Daily register for today refreshes every minute.
6. **Points were rejected** because they were recorded outside working time or are older than the company's location retention period.
7. **The employee signed out with Sign out anyway**, deleting points that were not uploaded.

## How to identify the issue

1. On the phone, open **Profile → Diagnostics**:
   - **Uploads → Waiting in queue**: points still on the phone. **Last successful upload** and **Last upload result** show whether uploads work.
   - **Tracking → Service running**: should be "yes" while checked in.
   - **Permissions & device**: Allow all the time, GPS, Battery optimisation, Network.
   - **Problems**: any red or amber items.
2. On the **Today** screen, a red banner "Location sharing is interrupted: …" names the cause.
3. In the portal, open the employee's day in **Attendance** and look at **Tracking** (state and interruptions).

## How to fix it

1. Connect the phone to the internet.
2. In **Profile → Diagnostics**, tap **Sync now**. **Waiting in queue** should drop to 0.
3. If **Service running** is "no" while checked in, go to **Today** and tap **Resume location sharing**.
4. Fix any permission problem via **Open permissions walkthrough**: **Allow all the time**, **Precise location**, **Battery: unrestricted**, **Location (GPS) on**.
5. Tap **Send diagnostics now** so the server gets the corrected state.
6. If a check-in or check-out is missing because it failed offline, ask for an [attendance correction](/docs/attendance/corrections).
7. In the portal, reload the page.

## Expected result

**Waiting in queue** is 0, **Last upload result** is successful, the live map shows a fresh location, and the missing part of the route appears in Location history.

## When to contact support

If **Sync now** keeps failing while the phone is online and **Reachability** says the server is reachable, send a screenshot of every section of **Profile → Diagnostics** to ChefoTech: phone/WhatsApp **+91 99381 79834** (or +91 97777 05759), e-mail **chefoindia25@gmail.com**. Do not sign out or uninstall before that, or the waiting points are lost.
