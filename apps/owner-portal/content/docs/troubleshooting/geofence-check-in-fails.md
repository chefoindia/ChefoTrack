---
id: troubleshooting-geofence-check-in-fails
title: "Geofence check-in fails"
slug: troubleshooting/geofence-check-in-fails
category: troubleshooting
order: 150
description: "Check-in refused with 'You are about … m from … Check in from inside the work zone' or 'No work zone is set up for you'."
audience: [owner, admin, supervisor, employee]
module: zones
permissions: []
status: available
keywords: [cannot check in, outside zone, check in from inside the work zone, no work zone is set up, geofence error, check-in refused, wrong location check in, zone radius too small]
related: [zones/geofenced-check-in, zones/create-work-zone, zones/assign-zones, zones/how-geofencing-works, troubleshooting/location-permission-denied]
reviewed: 2026-12-27
---

## Problem

With **Require being inside a zone** on, the employee cannot check in and sees:

- "You are about 420 m from Head office. Move inside the work zone and try again.", or
- "No work zone is set up for you. Ask your administrator."

## Possible causes

- The employee really is outside their zone, or at a site that is not one of their assigned zones.
- The zone's centre is in the wrong place, or its **Radius** is too small for the site.
- The phone's GPS position is off (indoors, approximate location only).
- No active zone exists for this employee: their assigned zones are all inactive or deleted, or the company has no active zones at all.
- Someone increased **Check-in radius** in Attendance rules expecting it to help — it is not used by the check-in rule; only the zone's radius counts.

## How to identify the issue

1. Note the distance in the message. It is measured from the **zone centre** to the phone's position.
2. Open **Zones**, click the zone, and compare its radius with that distance. Use **Edit** to see where the centre pin is.
3. Open the employee's profile and check which **Zones** are assigned. The check uses the nearest of these (or all active zones if none are assigned).
4. Ask the employee whether the app showed a large accuracy figure (for example ± 150 m) while "Getting your location…", or whether only approximate location is allowed.

## How to fix it

1. Ask the employee to step outside or near a window and try again; the app waits up to 25 seconds for an accurate reading.
2. If the centre is misplaced, **Zones → ⋯ → Edit**, click the correct centre, and **Save zone**.
3. If the site is larger than the circle, increase the zone's **Radius** (for example from 100 m to 250 m) and save.
4. If they work at this site regularly, add the zone to them: **Zones → ⋯ → Assign employees**.
5. For "No work zone is set up for you": create a zone or make an existing one **Active**, and assign it.
6. Make sure **Use precise location** is on for ChefoTrack Field.
7. To let people check in anywhere for a while, turn off **Require being inside a zone** in **Settings → Attendance rules**; outside check-ins will then be accepted and flagged **Outside zone**.

## Expected result

The check-in succeeds with "Checked in at *zone* at *time*. Location sharing is on until you check out."

## When to contact support

If the employee is clearly inside the circle on the map and check-in is still refused, contact ChefoTech with the zone name, the exact message and the time: phone/WhatsApp **+91 99381 79834** (or +91 97777 05759), e-mail **chefoindia25@gmail.com**.
