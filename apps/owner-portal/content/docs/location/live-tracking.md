---
id: location-live-tracking
title: "View employees on the Live map"
slug: location/live-tracking
category: location
order: 20
description: "Use the Live map to see where checked-in employees are now: what the pins, colours and statuses mean, how fresh each position is, and how to filter and open a person's details."
audience: [owner, admin, supervisor]
module: location
permissions: [tracking.view]
status: available
keywords: [live map, live location, real time tracking, where is my employee, employee location, map markers, last known location, delayed location, gps accuracy, live tracking not updating]
related: [location/how-tracking-works, location/location-history, location/tracking-alerts, troubleshooting/employee-missing-from-live-map, zones/zone-events-and-alerts]
reviewed: 2026-12-27
---

The **Live map** shows where each of your employees is right now — or, if no fresh position has arrived, where they were last seen and how long ago. This article explains every part of the page.

```video
title: See where your team is on the live map
src: /docs-assets/video/live-map.mp4
captions: /docs-assets/video/live-map.vtt
poster: /docs-assets/video/live-map.webp
duration: 0:27
transcript: The Live map shows everyone who is checked in, updated as they move.
The counts at the top filter the list: Live, Delayed, Last known, No location.
Use the filters to find people on break, outside their zones or not checked in.
Click a person to see their status, zone, battery and last update.
Open Today's route for the full path of the day.
```

## What it does

- Shows a pin for every employee who has a recorded position.
- Tells you how fresh each position is: **Live**, **Delayed**, **Last known** or **No location**.
- Shows each person's attendance (**Checked in**, **On break**, **Checked out**, **Not checked in**) and flags tracking problems.
- Updates by itself: new positions are pushed to your screen as the server receives them, and the whole list also reloads every 60 seconds.

## Why use it

- Answer "where is Amit right now?" without a phone call.
- Spot at once who has a tracking problem (GPS off, permission lost, no updates).
- Jump from a person to today's route.

## Who can use it

- **Owner:** everyone.
- **Admins and supervisors:** need *View live map* (`tracking.view`), on by default for both. Supervisors see only their own people — employees they supervise directly and employees assigned to zones they supervise.

## Before you start

- Employees must be added and must have checked in from ChefoTrack Field at least once. A person who has never shared a location has no pin.
- Locations are recorded only between check-in and check-out — see [How live location tracking works](/docs/location/how-tracking-works).

## Where to find it

**Sidebar → Overview → Live map** (`/live`).

You can also open it for one person from a notification or profile: the link selects and centres that person.

<!-- screenshot: /live | Live map with the people list on the left, freshness chips at the top and pins on the map -->
![Screenshot of the Live map page in the ChefoTrack Owner portal](/docs-assets/portal/live-map.webp "Live map — shown with an example company")

## Step by step

1. Open **Live map**. The header shows "Updated *time* · stale after *N* min".
2. Use the chips under the header to show only **Live**, **Delayed**, **Last known** or **No location** people. Each chip shows a count. If anyone has a tracking problem, a red **N need attention** chip appears.
3. Type in **Search name or ID** to find a person by name or employee ID.
4. Narrow the list with the three filters: **All statuses** (Checked in, On break, Checked out, Not checked in, Needs attention), **All depts**, and — when Work zones are on — **All zones** (including **Outside assigned**). Choosing a filter zooms the map to just those people.
5. Click a person in the list (or their pin) to open their details. The map centres on them.
6. In the details panel, use **Centre on map** to zoom back to them, **Today's route** to open [Location history](/docs/location/location-history) for today, or **Open profile**.
7. Use **Back to list** (the arrow) to return. Press **Refresh** to reload immediately.

## What the colours mean

The colour of a pin, of the dot on a person's photo, and of the chips is the **freshness** of the position:

| Colour | Label | Meaning (default settings) |
|---|---|---|
| Green | **Live** | Tracking is active and the position was recorded within the last 7 minutes (stationary interval × 1.5 + 1 minute). |
| Amber | **Delayed** | Not live, but recorded within the **Stale after** limit (default 10 minutes). The panel says "This is not a live position." |
| Grey | **Last known** | Older than the stale limit, or the person has checked out. The panel says "Last known position — not live." |
| Light grey | **No location** | Nothing has ever been received for this person. They have no pin. |

A pin with a **red ring** has a **Tracking problem** (see below). The map legend in the bottom-left corner repeats these colours.

The freshness keeps ageing while the page is open: a Live pin turns Delayed and then Last known on its own if nothing new arrives. A position is never shown as Live when it is not.

## Pins and circles

- Each pin shows the person's photo (or initials) standing on the exact spot. The **tip of the pin** is the location.
- The name tag above it shows the name and a short status: "Live now", "On break", "Checked out", or how long ago the position was recorded ("12 min ago"). For live people it also shows battery level; for people with a problem it says "tracking problem".
- A faint **circle** around a live or selected person is the GPS accuracy: the real position is probably inside it.
- When more than 12 people are on the map, last-known pins show the first name only.
- When Work zones are on, your zones are drawn as blue circles with their names.

## Statuses in the list

| Badge | Meaning |
|---|---|
| **Checked in** / **On break** / **Checked out** / **Not checked in** | Today's attendance state. |
| **Interrupted** (red) | No updates from the phone — the app may have been stopped or the phone is offline. |
| **Permission lost** (red) | Location permission was denied on the phone. |
| **GPS off** (red) | Location services are turned off on the phone. |
| **Tracking active** (green, in details) | The phone is sending location updates. |
| **Stopped** (grey, in details) | Tracking ended with the working session. |
| **Outside all assigned zones** | (Work zones on) The person is checked in but the server does not have them inside any of their zones. |

## Fields explained (details panel)

| Field | What it shows | Notes |
|---|---|---|
| **Last update** | How long ago and the exact time the phone recorded the position | Phone time of the fix, not upload time. |
| **Accuracy** | GPS accuracy, e.g. "± 12 m" | Smaller is better. |
| **Battery** | Phone battery % at that point | |
| **Network** | wifi, cellular, etc. | |
| **Speed** | km/h at that point | |
| **Zone** | Zone name, or "Outside *zone*" | Only when Work zones are on. |
| Address line | Street address of the latest position, when one is known | Looked up by the server in the background and cached. It is kept while the person stays within 50 m of where it was looked up; once they move further it is cleared and looked up again for the new position, so it can be missing for a moment (or longer if no address service answers). |
| "Received by server …" | When the server got the point, and the latitude/longitude | A big difference from Last update means the point was sent late (no network). |

## Example

At 11:40 AM the owner of an AC service company in Bhubaneswar opens the Live map: 14 Live, 2 Delayed, 3 Last known, 1 need attention. Clicking **1 need attention** shows Priya Das with **GPS off**. Her details say she was last recorded at 11:18 AM near Jaydev Vihar. The owner calls her, she turns Location back on, and within a minute her pin turns green again.

## What happens next

- Nothing on this page changes any data. Opening a route from **Today's route** is recorded in the Audit log.
- If a tracking problem appears, the owner (and the person's supervisor, if they have notification access) also gets a notification — see [Tracking alerts and problems](/docs/location/tracking-alerts).

## Common mistakes

- **Reading a grey pin as the current position.** Grey means Last known; check the time in the tag.
- **Looking for someone who has not checked in.** No check-in, no location today.
- **Expecting the address of every moment here.** The Live map shows only the latest position's address. For where someone was earlier, use **Today's route** and click on the line.

## Troubleshooting

- Someone is not on the map: [Employee is missing from the live map](/docs/troubleshooting/employee-missing-from-live-map).
- A person shows **GPS off** or **Permission lost**: [GPS location is unavailable](/docs/troubleshooting/gps-location-unavailable), [Location permission is denied](/docs/troubleshooting/location-permission-denied).

## Frequently asked questions

### How often does the Live map update?
Positions are pushed to your screen as soon as the server receives them, and the list reloads every 60 seconds. How often the phone records depends on movement — every 30 s while moving by default.

### Why does a checked-in employee show "Delayed"?
No new position has arrived for more than about 7 minutes. Often the phone is standing still in a building with weak GPS, is offline, or battery saving is slowing the app.

### Can I see people who are not checked in?
They appear in the list (status **Not checked in**) and, if they ever shared a location, as a grey **Last known** pin from their last working session.
