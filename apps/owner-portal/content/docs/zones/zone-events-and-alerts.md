---
id: zones-zone-events-and-alerts
title: "Zone entry and exit events and alerts"
slug: zones/zone-events-and-alerts
category: zones
order: 50
description: "How ChefoTrack records when employees enter and leave work zones, the Geofence events list, Zone entry/Zone exit notifications, Inside now counts and the Zone visits report."
audience: [owner, admin, supervisor]
module: zones
permissions: [zones.view]
status: available
keywords: [geofence events, zone entry, zone exit, entered zone, left zone, site arrival, site departure, time inside zone, zone alert, zone notification, zone visits report, who is inside]
related: [zones/how-geofencing-works, zones/assign-zones, location/location-history, location/live-tracking]
reviewed: 2026-12-27
---

Every time a checked-in employee arrives at or leaves one of their work zones, ChefoTrack records it, can notify you, and shows it on the route and in reports.

## What it does

- Records an **Entered** or **Left** event with the time, place, GPS accuracy, distance from the zone centre and — for **Left** — how long they were inside.
- Sends **Zone entry** / **Zone exit** notifications, e.g. "Suresh Nayak left Patia site at 1:42 PM after 95 min inside."
- Keeps an **Inside now** count per zone.
- Shows **Reached *zone*** / **Left *zone*** steps on the day's route.

## How an event is decided

- Events are decided **on the server** from the uploaded tracking points, in the order they were recorded — "Zone entries and exits, decided by the server from the location stream".
- Only points from an open working session count (that is, only while checked in).
- Readings that are too vague (accuracy worse than twice the **Accuracy limit**, 300 m by default) are skipped, and readings that straddle the boundary are treated as uncertain and never change the state. See [How geofencing works](/docs/zones/how-geofencing-works).
- The first reading after the state is unknown sets it: if inside, an **Entered** event is recorded; if outside, nothing is recorded.
- A check-in from inside a zone records an **Entered** event straight away (source **Check-in**).
- Events are only recorded while **Work zones** is on.

> [!NOTE]
> Moving or resizing a zone, or making it inactive, resets everyone's state for it. The next reading decides again, so people already inside may get a new **Entered** event.

## Who can use it

- **Geofence events** list and the Zones page: *View zones* (`zones.view`). Supervisors see events for their own people only.
- Notifications go to the owner, to admins and to the employee's supervisors whose roles have *View notifications* (`notifications.view`).
- **Zone visits** report: *View reports* (`reports.view`); downloading needs *Export reports* (`reports.export`).

## Where to find it

- **Sidebar → Places → Zones**, section **Geofence events** below the map.
- **Zones → ⋯ → Assign employees → Inside now** for one zone.
- **Sidebar → Places → Location history** → a person → the timeline.
- **Sidebar → Insights → Reports → Zone visits**.
- **Settings → Notifications** → **Zone entry**, **Zone exit**.

<!-- screenshot: /zones | Geofence events table with Time, Employee, Zone, Event, Time inside and Source columns -->
![Screenshot of the Zones page in the ChefoTrack Owner portal](/docs-assets/portal/zones.webp "Zones — shown with an example company")

## Step by step: review events

1. Open **Zones** and scroll to **Geofence events**.
2. Filter with **All zones** and **Enter & exit** (or **Enter** / **Exit**).
3. Read each row:

| Column | Meaning |
|---|---|
| **Time** | Time of the reading that decided the event (phone time) |
| **Employee** | Who |
| **Zone** | Which zone |
| **Event** | **Entered** or **Left** |
| **Time inside** | On **Left**: minutes since the matching entry |
| **Source** | **Server** (from tracking points) or **Check-in** |

If nothing has happened yet: "No zone events yet — Entries and exits appear here once employees are tracked during working time."

## Step by step: turn zone notifications on or off

1. Go to **Settings → Notifications**.
2. For **Zone entry** ("Someone enters a zone") and **Zone exit** ("Someone leaves a zone"), choose in-app and/or e-mail. Both are in-app on, e-mail off by default.
3. Save.

## The Zone visits report

**Reports → Zone visits** lists every event in a date range with **Date**, **Time**, **Emp ID**, **Name**, **Zone**, **Event**, **Time inside (min)**, **Accuracy (m)** and **Decided by**.

## Example

Field engineer Suresh Nayak is assigned to **Patia site** (radius 300 m). He checks in at the Saheed Nagar office at 9:30 AM, rides to Patia and his reading at 10:07 AM is clearly inside: **Entered Patia site, 10:07 AM** and the owner gets "Suresh Nayak entered Patia site at 10:07 AM." He leaves at 11:42 AM: **Left Patia site · Time inside 95 min**, notification "Suresh Nayak left Patia site at 11:42 AM after 95 min inside."

## Common mistakes

- **Expecting an exact arrival time when the phone is still.** A stationary phone records about every 4 minutes, and offline points arrive later, so an event can appear a few minutes after the real crossing (the event time is still the reading's time).
- **Too many alerts.** With many customer sites, leave **Zone entry**/**Zone exit** in-app only, or assign each person only the zones they visit.
- **Small zones.** A 20–50 m radius produces extra entries and exits from GPS drift.

## Frequently asked questions

### Does the phone have to be online when crossing the boundary?
No. Points are queued on the phone and the server processes them in recorded order when they arrive. Notifications are sent when the points are processed.

### Why is there an "Entered" event with no "Left" before it?
The state was unknown (the first time this person was seen for that zone, or the zone was moved, resized or reactivated), and the first clear reading was inside. A check-in from inside a zone also records an Entered event directly.

### What does "Phone" mean in Source?
The list can show a phone-reported source, but ChefoTrack Field does not currently send its own geofence events; all entries and exits come from the server or check-in.
