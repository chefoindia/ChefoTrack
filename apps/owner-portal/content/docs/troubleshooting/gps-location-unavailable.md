---
id: troubleshooting-gps-location-unavailable
title: "GPS location is unavailable"
slug: troubleshooting/gps-location-unavailable
category: troubleshooting
order: 100
description: "Fix 'GPS off', 'Location (GPS) is turned off', 'Could not get your location' and 'No location received recently' in ChefoTrack Field."
audience: [owner, admin, supervisor, employee]
module: location
permissions: []
status: available
keywords: [gps off, location off, could not get your location, location not found, no location received recently, gps not working, location unavailable, gps signal weak]
related: [location/tracking-alerts, location/how-tracking-works, troubleshooting/location-permission-denied, troubleshooting/employee-missing-from-live-map]
reviewed: 2026-12-27
---

## Problem

One of these appears:

- Owner portal: the employee shows **GPS off** on the Live map, or a notification "Tracking interrupted: *name* … because GPS/location services were turned off".
- Phone: "Location sharing is interrupted: location (GPS) is turned off", "Location is off — Turn on Location (GPS) and try again.", "Could not get your location. Move near a window or outdoors and try again." or the warning "No location received recently".

## Possible causes

- Location (GPS) is switched off in the phone's quick settings.
- The employee is indoors, in a basement or a lift, and the phone cannot get a fix within the 25 seconds the app waits at check-in.
- Power-saving mode on the phone has limited location.
- Only approximate location is allowed for the app.

## How to identify the issue

1. On the portal, open the employee's profile and look at the **Tracking session** card: **GPS: Off** confirms Location is off.
2. On the phone, open **Profile → Diagnostics** and check **Location (GPS) on** and **Last location fix**.
3. If GPS is on but "No location received recently" shows, the phone is on but not getting a fix (weak signal).

## How to fix it

1. Pull down the quick settings on the phone and turn on **Location**. Or tap **Turn on location** on the app's red banner.
2. At check-in, step near a window or outdoors and wait for "Getting your location…" to finish.
3. Turn off phone-wide power-saving / battery-saver mode while on duty.
4. In the app's permission settings, make sure **Use precise location** is on.
5. If it still fails, restart the phone, open ChefoTrack Field and, if shown, tap **Resume location sharing**.

## Expected result

The red banner disappears, the "On duty" notification shows "Last location just now", and on the portal the person returns to **Tracking active** and a green **Live** pin. The time GPS was off appears on the route as a **No location** gap.

## When to contact support

If GPS is on, the phone is outdoors, and the app still cannot get a location for several minutes, contact ChefoTech with the phone model and the screenshot of **Profile → Diagnostics**: phone/WhatsApp **+91 99381 79834** (or +91 97777 05759), e-mail **chefoindia25@gmail.com**.
