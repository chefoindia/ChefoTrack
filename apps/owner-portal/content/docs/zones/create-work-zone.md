---
id: zones-create-work-zone
title: "Create, edit and delete a work zone"
slug: zones/create-work-zone
category: zones
order: 20
description: "Draw a work zone (geofence) on the map: place the centre, set the radius, name and type, add zone supervisors, and later edit, deactivate or delete it."
audience: [owner, admin]
module: zones
permissions: [zones.manage]
status: available
keywords: [add zone, new zone, create geofence, add office location, add site, zone radius, edit zone, delete zone, deactivate zone, zone supervisor, geofence radius]
related: [zones/how-geofencing-works, zones/assign-zones, zones/geofenced-check-in, zones/zone-events-and-alerts]
reviewed: 2026-12-27
---

This guide shows how to add an office, branch, customer location or site as a work zone, and how to change or remove it later.

```video
title: Create a work zone
src: /docs-assets/video/create-zone.mp4
captions: /docs-assets/video/create-zone.vtt
poster: /docs-assets/video/create-zone.webp
duration: 0:32
transcript: Open Zones and click New zone.
Click the map where the site is. A pin and a circle appear.
Give the zone a name and choose its type.
Set the radius: how far from the pin still counts as inside.
Click Create zone. Assign employees to it from their profile.
The new zone is on the list and on the map.
```

## What it does

A zone is a circle with a name, a type, a centre and a radius. Once saved, ChefoTrack uses it to stamp check-ins, record entry and exit, and (optionally) allow check-in only from inside it.

## Who can use it

Needs *Manage zones* (`zones.manage`) — the owner, and admins by default. People with only *View zones* see the zones and the map but not the **New zone** button or the actions menu.

## Before you start

- Turn on **Work zones** in **Settings → Modules & features**. Without it, the **Zones** page is hidden.
- Know where the place is. You can click it on the map or type exact latitude and longitude (for example copied from Google Maps).

## Where to find it

**Sidebar → Places → Zones → New zone**.

<!-- screenshot: /zones | Zones page with the zone list, the map of circles and the New zone button highlighted -->
![Screenshot of the Zones page in the ChefoTrack Owner portal](/docs-assets/portal/zones.webp "Zones — shown with an example company")

## Step by step

1. Open **Zones** and click **New zone**. A panel opens with a map and "Click the map to set the centre, then adjust the radius."
2. Zoom the map to the place and **click the centre** of the site. A blue pin and a preview circle appear. (Before you click, the map says "Click the map to place the zone".) Other zones are shown as dashed grey circles so you can avoid overlaps.
3. Enter a **Name**, for example "Head office – Saheed Nagar".
4. Choose a **Type**.
5. Set the **Radius** with the slider or type it in metres. The label shows the size, e.g. "Radius — 150 m" or "Radius — 1.2 km".
6. Check **Latitude** and **Longitude** — they are filled by your click; you can type exact values instead.
7. Optionally add an **Address** and **Zone supervisors**.
8. Leave **Active** on.
9. Click **Create zone**. You see "Zone created" and the zone appears in the list and on the map.

## Fields explained

| Field | What to enter | Required | Notes |
|---|---|---|---|
| **Name** | A name staff recognise | Yes | 2–80 characters. |
| **Type** | Office, Branch, Customer location, Project site, Construction site, Delivery zone, Custom | Yes (default Office) | A label for you; all types behave the same. |
| **Radius** | Circle size in whole metres | Yes (default 150 m) | 20 m to 50 km. "GPS is rarely better than 10–30 m, so very small zones can flicker." |
| **Latitude / Longitude** | Centre of the circle | Yes | Set by clicking the map, or type them. |
| **Address** | Street address | No | Up to 300 characters, for your reference. |
| **Zone supervisors** | Supervisors or admins who look after this zone | No | "They see everyone assigned to this zone." Up to 50. Invite supervisors under **Team** first. |
| **Active** | On or off | — | "Inactive zones are ignored for check-in and geofence alerts." |

## Choosing a radius

| Place | Suggested radius |
|---|---|
| Shop or small office in a building | 100–150 m |
| Office complex, hospital, college campus | 200–400 m |
| Factory, warehouse yard, construction site | Cover the whole compound, e.g. 300–800 m |
| A whole delivery area | 2–10 km |

## Example

A facility-management company in Bhubaneswar adds:

- **Head office – Saheed Nagar** · Office · 120 m
- **KIIT Campus 6** · Customer location · 350 m · Zone supervisor: Sunita Mishra
- **Infocity site** · Project site · 600 m

On the Zones list each shows, e.g., "Customer location · 350 m · 12 assigned · 4 inside now".

## Edit a zone

1. In the list, open the **⋯** (Actions) menu of the zone and choose **Edit**.
2. Change what you need and click **Save zone**. You see "Zone saved".

If you **move the centre, change the radius or make the zone inactive**, ChefoTrack forgets everyone's current inside/outside state for that zone. Their next location decides it again, so people already inside may get a fresh **Entered** event.

## Deactivate a zone

Turn **Active** off in **Edit**. The zone stays in the list with an **Inactive** badge and a dashed grey circle; it is ignored for check-in and geofence alerts until you turn it on again.

## Delete a zone

1. Open the **⋯** menu and choose **Delete**.
2. Confirm with **Delete zone**. "The zone is removed from everyone assigned to it. Past check-ins and geofence events keep their history."

Deleting also removes the zone from every employee's assignments.

## What happens next

- Assign people to the zone: [Assign zones to employees and supervisors](/docs/zones/assign-zones).
- Clicking a zone in the list zooms the map to it.
- Each change is recorded in the **Audit log** (`zone.create`, `zone.update`, `zone.delete`).

## Common mistakes

- **Clicking the building's corner instead of its centre.** The radius is measured from the centre.
- **Radius too small.** Staff inside the building are recorded as outside because of normal GPS error.
- **Overlapping zones.** Allowed, but someone may be "inside" two zones at once; check-in uses the nearest one.
- **Choosing a supervisor who is not a supervisor or admin.** The server refuses: "Zone supervisors must be supervisors or admins of this company."

## Troubleshooting

- "Click the map to place the zone" error: you saved without setting a centre. Click the map or type latitude and longitude.
- Check-in still refused after creating a zone: see [Geofence check-in fails](/docs/troubleshooting/geofence-check-in-fails).

## Frequently asked questions

### Is there a limit on the number of zones?
No limit is set in ChefoTrack.

### Can I search for an address in the zone map?
Not in the zone editor. Zoom to the place and click, or paste latitude and longitude.
