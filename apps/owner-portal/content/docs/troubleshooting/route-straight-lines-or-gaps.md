---
id: troubleshooting-route-straight-lines-or-gaps
title: "Route shows straight lines or gaps"
slug: troubleshooting/route-straight-lines-or-gaps
category: troubleshooting
order: 160
description: "Location history shows straight lines across buildings, dashed red 'No location' gaps, missing parts of the day or an unexpected distance."
audience: [owner, admin, supervisor]
module: location
permissions: [history.view]
status: available
keywords: [route straight line, route gap, no location, dashed red line, route not on road, missing route, wrong distance, zig zag route, incomplete route, route broken]
related: [location/location-history, location/how-tracking-works, troubleshooting/background-tracking-stops, troubleshooting/battery-optimisation-interrupts-tracking]
reviewed: 2026-12-27
---

## Problem

In **Location history** the route:

- crosses buildings in straight lines instead of following roads;
- has **dashed red lines** and "No location for *N* min" steps;
- is missing part of the day, or the **Travelled** figure looks wrong.

## Possible causes

- **Road matching is not active.** The legend says **Route** (not **Route (on the roads)**): the server has no Google Maps key set up, so points are joined with straight lines. Even when it is active, a piece that cannot be matched falls back to a straight line.
- **Long time between points.** Standing still records about every 4 minutes; a phone that slept records less often.
- **A real gap**: phone off, GPS off, permission lost, app stopped by battery saving, or the employee's break with **Track during breaks** off. A gap is any stretch longer than 3 × the stationary interval, at least 10 minutes (12 minutes by default). Gaps are shown, never filled in.
- **Poor-accuracy points removed.** Points worse than twice the **Accuracy limit** (300 m by default) are left out of the line and distance.
- **Outside working time.** Nothing is recorded before check-in or after check-out.
- **Points still on the phone.** If the phone has been offline, the route fills in when it uploads.

## How to identify the issue

1. Check the legend: **Route** versus **Route (on the roads)**.
2. Read the "No location" steps in **The day, step by step**: times plus "Last seen at … · back at …".
3. Look for **Tracking stopped** steps (with a reason such as "gps disabled") and **break** steps at the same time.
4. Open the employee's profile → **Tracking session**: **Pending uploads** above 0 means points are still waiting on the phone.
5. Download **CSV** to see every point with `accuracy_m` and `delayed_upload`.

## How to fix it

1. For gaps caused by the phone, fix the cause: [Background tracking stops](/docs/troubleshooting/background-tracking-stops), [Battery optimisation interrupts tracking](/docs/troubleshooting/battery-optimisation-interrupts-tracking), [GPS location is unavailable](/docs/troubleshooting/gps-location-unavailable).
2. If gaps are only during breaks, turn on **Track during breaks** in **Settings → Tracking** (if you want breaks tracked).
3. For smoother lines while moving, lower **Interval while moving** (for example from 30 to 15 sec) in **Settings → Tracking**. Battery use goes up a little.
4. If points are pending on the phone, ask the employee to connect to the internet and open the app; then reload the route.
5. Road matching depends on how ChefoTrack is set up on the server. If you expected it, contact support.

## Expected result

New days show continuous blue lines while the employee is moving, with gaps only where the phone really could not record.

## When to contact support

If the legend always says **Route** and you want roads matched, or a route is missing while the employee's phone showed "Last location just now" all day, contact ChefoTech with the employee ID and date: phone/WhatsApp **+91 99381 79834** (or +91 97777 05759), e-mail **chefoindia25@gmail.com**.
