---
id: location-tracking-settings
title: "Tracking settings and location data retention"
slug: location/tracking-settings
category: location
order: 50
description: "Change how often phones record location, the distance filter, heartbeat, the stale limit, tracking during breaks, and how many days location history is kept."
audience: [owner, admin]
module: location
permissions: [settings.manage]
status: available
keywords: [tracking interval, update frequency, distance filter, heartbeat, stale after, track during breaks, battery usage, data retention, delete location history, keep location days]
related: [location/how-tracking-works, location/location-history, location/tracking-alerts, zones/geofenced-check-in]
reviewed: 2026-12-27
---

These company-wide settings decide how often ChefoTrack Field records location, when a silent phone counts as interrupted, whether breaks are tracked, and how long raw location points are kept.

## What it does

- **Settings → Tracking** (section **Tracking intervals**) controls how the phone samples location. Phones pick up a change at their next heartbeat: "Tracking settings saved — phones pick them up at their next heartbeat".
- **Settings → Data retention** controls how long raw location points are kept.

Tracking only ever runs between check-in and check-out, whatever these settings are.

## Who can use it

Everyone with portal access can open Settings, but only users with *Manage settings* (`settings.manage`) can change these values — by default, only the owner. Others see the values read-only.

## Where to find it

- **Sidebar → Company → Settings → Rules → Tracking**
- **Sidebar → Company → Settings → Data → Data retention**

<!-- screenshot: /settings | Settings → Tracking with the interval rows and the Track during breaks switch -->
![Screenshot of the Settings page in the ChefoTrack Owner portal](/docs-assets/portal/settings.webp "Settings — shown with an example company")

## Fields explained

| Field | What it does | Default | Allowed |
|---|---|---|---|
| **Interval while moving** | How often a moving phone records its position (speed above about 5 km/h) | 30 sec | 10–600 sec |
| **Interval at low movement** | Walking pace or slow traffic | 90 sec | 30–1200 sec |
| **Interval when stationary** | When the phone is not moving; uses battery-saving GPS mode | 240 sec | 60–1800 sec |
| **Distance filter** | Ignore movements smaller than this (a reading is stored only after moving at least this far, or its GPS accuracy if larger) | 25 m | 0–500 m |
| **Heartbeat** | How often the app reports its permissions, GPS and battery state | 120 sec | 30–900 sec |
| **Stale after** | No location and no heartbeat for this long marks tracking as interrupted, and positions older than this show as **Last known** | 10 min | 2–120 min |
| **Track during breaks** | When off, location is not recorded while someone is on a break | On | On / Off |
| **Keep location history for** (Data retention) | Raw location points older than this are deleted automatically | 90 days | 7–3,650 days |

The stationary interval also sets two other things: a position counts as **Live** for 1.5 × this interval + 1 minute (7 minutes by default), and a gap on the route is any stretch longer than 3 × this interval, minimum 10 minutes (12 minutes by default).

## Step by step

1. Go to **Settings → Tracking**.
2. Change a value. Each row shows its unit and range.
3. Turn **Track during breaks** on or off.
4. Press save on the bar at the bottom. To undo unsaved changes, use reset on the same bar.
5. For retention, go to **Settings → Data retention**, enter the number of days in **Keep location history for** and save.

## Example

A courier company in Bhubaneswar wants smoother routes for its riders. It sets **Interval while moving** to 15 sec and keeps **Interval when stationary** at 240 sec. Routes now have twice as many points while riding, and phone battery use rises a little while moving. Because the stationary interval is unchanged, the Live window (7 min) and gap length (12 min) stay the same.

A security agency that must keep records for audits sets **Keep location history for** to 365 days.

## What happens next

- Phones apply the new tracking values within one heartbeat (default 2 minutes).
- Retention is applied by a clean-up job every 6 hours. Lowering it deletes older points at the next run; they cannot be recovered. The server also refuses to store uploaded points older than the retention period.
- Attendance (including check-in and check-out places), breaks, leaves and zone events are **not** deleted by retention.

## Common mistakes

- **Very short intervals** (for example 10 sec moving) drain batteries faster and make phones more likely to be stopped by battery saving.
- **Stale after lower than the stationary interval or heartbeat.** Standing-still employees will keep flipping to Delayed/Interrupted. Keep it well above both.
- **Lowering retention to "tidy up".** Older routes are deleted permanently.
- **Expecting Distance filter 0 to give a point every second.** Points still follow the interval for the movement state.

## Frequently asked questions

### Can I set different intervals per employee?
No. Tracking settings apply to the whole company.

### Does turning off Track during breaks change worked time?
No. Breaks are deducted from worked time either way; this switch only decides whether location is recorded during them.

### Where is the "Check-in radius" setting?
There is no separate one. Geofenced check-in uses each zone's own **Radius**, set under **Zones**. See [Require check-in inside a zone](/docs/zones/geofenced-check-in).
