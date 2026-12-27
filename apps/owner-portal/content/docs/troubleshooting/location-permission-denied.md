---
id: troubleshooting-location-permission-denied
title: "Location permission is denied"
slug: troubleshooting/location-permission-denied
category: troubleshooting
order: 110
description: "Fix 'Permission lost', 'Location permission is off', 'Location permission needed' and 'Only approximate location is allowed' for ChefoTrack Field."
audience: [owner, admin, supervisor, employee]
module: location
permissions: []
status: available
keywords: [permission lost, location permission denied, allow location, precise location, approximate location, location permission needed, allow all the time, app permission]
related: [troubleshooting/background-tracking-stops, location/tracking-alerts, location/how-tracking-works, troubleshooting/gps-location-unavailable]
reviewed: 2026-12-27
---

## Problem

- Owner portal: the employee shows **Permission lost**, or a notification "… because location permission was turned off".
- Phone: "Location permission is off", "Location permission needed — Allow location so your check-in location can be recorded.", or the warning "Only approximate location is allowed".

## Possible causes

- The employee chose **Don't allow** when asked, or removed the permission later in Android settings.
- Android removed permissions automatically because the app was unused for a long time.
- Only **Approximate** location was allowed (positions can be off by kilometres; check-in zones then fail).

## How to identify the issue

1. On the portal, open the employee's profile → **Tracking session**: **Location permission** shows `precise`, `approximate` or `denied`; **Background** shows whether "Allow all the time" is on.
2. On the phone, open **Profile → Diagnostics → Permissions & device** and check **Location permission** and **Allow all the time**.

## How to fix it

1. On the phone, open ChefoTrack Field → **Profile → Diagnostics → Open permissions walkthrough** (the **Permissions** screen).
2. Step **Precise location**: tap **Allow location** (or **Open location permission** if only approximate is allowed) and turn on **Use precise location**.
3. Step **Allow all the time**: tap **Choose "Allow all the time"** and pick that option on Android's screen. If the button does not open it, use **Open app settings instead** → Permissions → Location → **Allow all the time**.
4. Return to the app. Each step shows a green tick when done.
5. If the employee is checked in and the banner still shows, tap **Resume location sharing**.

## Expected result

All steps show green ticks; the portal shows **Tracking active** and positions arrive again. The time without permission appears on the route as a **No location** gap.

## When to contact support

If the Permissions screen keeps showing a step as not done after it was allowed in Android settings, contact ChefoTech with the phone model and Android version: phone/WhatsApp **+91 99381 79834** (or +91 97777 05759), e-mail **chefoindia25@gmail.com**.
