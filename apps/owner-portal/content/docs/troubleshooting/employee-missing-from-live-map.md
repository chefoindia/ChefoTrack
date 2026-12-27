---
id: troubleshooting-employee-missing-from-live-map
title: "Employee is missing from the live map"
slug: troubleshooting/employee-missing-from-live-map
category: troubleshooting
order: 140
description: "An employee has no pin, does not appear in the Live map list, or shows an old position."
audience: [owner, admin, supervisor]
module: location
permissions: [tracking.view]
status: available
keywords: [employee not on map, not showing on live map, no location, last known, old location, missing pin, live map empty, cannot see employee]
related: [location/live-tracking, location/how-tracking-works, troubleshooting/background-tracking-stops, troubleshooting/gps-location-unavailable]
reviewed: 2026-12-27
---

## Problem

On **Live map**, an employee is not in the list, has no pin, or their pin is grey with an old time.

## Possible causes

- **Not checked in.** Location is recorded only between check-in and check-out.
- **Never shared a location.** They appear in the list as **No location** but get no pin.
- **A filter is on** (status, department, zone or freshness chip, or text in the search box). The map says "No locations to show for this selection."
- **You are a supervisor** and the person is neither your direct report nor assigned to a zone you supervise.
- **The employee is not active** — only active and suspended employees are listed.
- **Tracking problem** — GPS off, permission lost, app stopped or offline, so the last position is old (**Delayed** or **Last known**).

## How to identify the issue

1. Clear all filters and the search box, and click **Refresh**.
2. Search the person by name or ID. Read their status badge: **Not checked in**, **Checked out**, or a red **Interrupted** / **Permission lost** / **GPS off**.
3. Open their details: "No location has been received for this person yet." means they have never shared a position. Otherwise compare **Last update** with now.
4. Open their profile → **Tracking session** and **Tracking consent** ("Not yet accepted in the app" means they have never been able to check in).

## How to fix it

1. Ask the employee to open ChefoTrack Field and **check in**.
2. If they have not accepted the **Location tracking notice**, they must accept it in the app before check-in works.
3. If a red tracking badge shows, follow [GPS location is unavailable](/docs/troubleshooting/gps-location-unavailable), [Location permission is denied](/docs/troubleshooting/location-permission-denied) or [Background tracking stops](/docs/troubleshooting/background-tracking-stops).
4. For supervisors: ask the owner or an admin to set you as the person's supervisor, or as supervisor of their zone.
5. Make sure the employee's status is active under **Employees**.

## Expected result

After check-in the person appears with a green **Live** pin within about a minute.

## When to contact support

If the employee is checked in, the phone shows "Last location just now", and they still do not appear after **Refresh**, contact ChefoTech: phone/WhatsApp **+91 99381 79834** (or +91 97777 05759), e-mail **chefoindia25@gmail.com**.
