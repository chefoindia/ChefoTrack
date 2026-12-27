---
id: zones-how-geofencing-works
title: "Work zones and geofencing: how they work"
slug: zones/how-geofencing-works
category: zones
order: 10
description: "What a work zone (geofence) is in ChefoTrack, how to switch the feature on, how the server decides inside or outside, and how GPS accuracy is taken into account."
audience: [owner, admin, supervisor]
module: zones
permissions: [zones.view]
status: available
keywords: [geofence, geofencing, work zone, site, office location, virtual boundary, inside outside, zone accuracy, enable zones, turn on zones]
related: [zones/create-work-zone, zones/assign-zones, zones/geofenced-check-in, zones/zone-events-and-alerts, location/how-tracking-works]
reviewed: 2026-12-27
---

A **work zone** is a circle on the map around a place where your people work — your office, a branch, a customer's premises or a project site. ChefoTrack uses zones to say whether someone is inside, to record when they arrive and leave, and (if you choose) to allow check-in only from inside.

## What it does

When the **Work zones** feature is on, ChefoTrack:

- stamps every check-in and check-out with the nearest zone and whether it was inside, with the distance;
- records an **Entered** / **Left** event when a checked-in employee crosses a zone boundary, with the time spent inside;
- sends **Zone entry** / **Zone exit** notifications (if those rules are on);
- shows the current zone and **Outside all assigned zones** on the Live map;
- can refuse check-in outside the zones (**Require being inside a zone**);
- labels stops on the route with the zone name.

When it is off, there are no zone stamps, events, alerts or check-in rules, and the Live map shows no zones ("Off: addresses only").

## Why use it

- Check that staff really check in at the site.
- See arrival and departure times at customer sites without asking.
- Know who is inside each place right now.

## Who can use it

- **View zones** (`zones.view`): see the **Zones** page and geofence events. On by default for admins and supervisors.
- **Manage zones** (`zones.manage`): create, edit, delete and assign. On by default for admins; not for supervisors.
- Switching the feature on needs *Manage settings* (`settings.manage`), by default the owner.

## Before you start

Switch the feature on: **Settings → Modules & features → Employee app features → Work zones**. It is **off** by default. The **Zones** item then appears in the sidebar under **Places**.

## How inside or outside is decided

1. Zones are circles: a centre point and a **radius** from 20 m to 50 km. (Polygon shapes are not available.)
2. Each zone check uses the distance from the GPS position to the zone centre, and the GPS accuracy the phone reports.
3. For entry and exit events, ChefoTrack is careful with doubtful readings. It allows a margin of **half the reported accuracy** (capped at 250 m):
   - **Inside** if distance + margin ≤ radius;
   - **Outside** if distance − margin > radius;
   - otherwise **uncertain** — an uncertain reading never changes the inside/outside state.
4. Readings whose accuracy is worse than **twice the Accuracy limit** (default 150 m × 2 = 300 m) are ignored for zone decisions.
5. The decision is made **on the server** from the uploaded points, in time order. The phone does not decide it. Points uploaded late (after a network gap) are still processed in the order they were recorded.
6. An employee is checked against **their assigned zones**. If no zones are assigned to them, they are checked against **every active zone** of the company.

### Example

A zone "Patia site" has a radius of 150 m.

| Reading | Distance from centre | Accuracy | Margin (half) | Result |
|---|---|---|---|---|
| A | 100 m | ± 20 m | 10 m | 100 + 10 = 110 ≤ 150 → **Inside** |
| B | 140 m | ± 40 m | 20 m | 140 + 20 = 160 > 150 and 140 − 20 = 120 ≤ 150 → **Uncertain** (no change) |
| C | 230 m | ± 30 m | 15 m | 230 − 15 = 215 > 150 → **Outside** |

So a reading close to the boundary with poor accuracy does not create a false "Left Patia site".

## Accuracy considerations

- GPS on phones is rarely better than 10–30 m, and worse indoors. The zone editor warns: "GPS is rarely better than 10–30 m, so very small zones can flicker."
- For an office building, a radius of 100–200 m is a practical start. For a large campus or factory, cover the whole compound.
- Employees should allow **Precise location**. With approximate location the position can be off by kilometres.
- Inactive zones are ignored for check-in and geofence alerts.

## What happens next

Create your first zone: [Create a work zone](/docs/zones/create-work-zone). Then decide who belongs to it: [Assign zones to employees and supervisors](/docs/zones/assign-zones).

## Common mistakes

- **Creating zones but leaving the feature off.** No events, labels or check-in rules apply until **Work zones** is on.
- **Very small radius (20–50 m).** Normal GPS error makes people appear to enter and leave.
- **Not assigning zones.** Unassigned employees are checked against every active zone — fine for one office, noisy for many customer sites.

## Frequently asked questions

### Does the phone use battery-hungry geofencing?
No. Zone decisions are made on the server from the normal tracking points, so zones add no extra work on the phone.

### Are zone events recorded when the employee is not checked in?
No. Location is recorded only while checked in, so entries and exits are only recorded during working time.

### Can a zone be a polygon (exact boundary)?
Not at present. Zones are circles.
