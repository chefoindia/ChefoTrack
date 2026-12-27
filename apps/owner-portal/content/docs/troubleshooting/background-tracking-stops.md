---
id: troubleshooting-background-tracking-stops
title: "Background tracking stops"
slug: troubleshooting/background-tracking-stops
category: troubleshooting
order: 120
description: "Tracking stops when the screen is off or after a restart: 'Interrupted', 'Location sharing is not running', 'Open ChefoTrack to resume location sharing'."
audience: [owner, admin, supervisor, employee]
module: location
permissions: []
status: available
keywords: [tracking stops in background, screen off tracking, app killed, interrupted, resume location sharing, location sharing is not running, phone restart tracking, allow all the time, swipe away app]
related: [troubleshooting/battery-optimisation-interrupts-tracking, troubleshooting/location-permission-denied, location/how-tracking-works, location/tracking-alerts]
reviewed: 2026-12-27
---

## Problem

The route stops while the employee is still checked in, usually when the phone screen is off or after the phone restarts.

- Owner portal: **Interrupted** — "No updates from the phone — the app may have been stopped or the phone is offline." The alert reason is "the tracking service stopped on the phone" or "no location or heartbeat has arrived".
- Phone: "Location sharing is not running — Open the app and tap "Resume location sharing".", or the notification "Open ChefoTrack to resume location sharing".

## Possible causes

- **Allow all the time** is not granted. Without it Android may stop location when the screen is off, and the app cannot restart tracking by itself after a reboot.
- The phone's battery saving closed the app (see [Battery optimisation interrupts tracking](/docs/troubleshooting/battery-optimisation-interrupts-tracking)).
- The phone restarted or the app was updated while checked in.
- The phone was switched off or had no network for longer than **Stale after** (default 10 minutes).

## How to identify the issue

1. On the employee's profile → **Tracking session**, compare **Last heartbeat** and **Last location**. Both old → the app stopped or the phone is off/offline. **Pending uploads** above 0 → points are waiting on the phone for network.
2. Check **Background** (No = "Allow all the time" missing) and **Battery saver** (Restricting).
3. On the phone, **Profile → Diagnostics → Tracking** shows **Service running**.

## How to fix it

1. Open ChefoTrack Field. If the Home screen shows **Resume location sharing**, tap it.
2. Grant **Allow all the time**: **Profile → Diagnostics → Open permissions walkthrough → Allow all the time**.
3. Set battery use to **Unrestricted**: same screen → **Battery: unrestricted → Open battery settings**.
4. Do not "force stop" the app or clear it from recent apps with a cleaner app while on duty.
5. After a phone restart while checked in, open the app once if the "Open ChefoTrack to resume location sharing" notification appears.

## Expected result

The "On duty" notification is back, **Service running** shows yes, and the portal returns to **Tracking active**. Points recorded while offline upload on their own and show as "Sent late (no network)". Time when the app was not running shows as a **No location** gap — it cannot be filled in afterwards.

## When to contact support

If tracking stops repeatedly on one phone even with "Allow all the time" and unrestricted battery, contact ChefoTech with the phone model, Android version and a screenshot of **Profile → Diagnostics**: phone/WhatsApp **+91 99381 79834** (or +91 97777 05759), e-mail **chefoindia25@gmail.com**.
