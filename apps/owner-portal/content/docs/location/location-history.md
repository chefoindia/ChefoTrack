---
id: location-history
title: "Location history and route playback"
slug: location/location-history
category: location
order: 30
description: "See an employee's route for any day: where they went, every stop and how long they stayed, distance travelled, gaps with no location, street addresses, playback and CSV export."
audience: [owner, admin, supervisor]
module: location
permissions: [history.view]
status: available
keywords: [route history, route playback, travel history, timeline, distance travelled, km travelled, stops, gps history, route replay, export route csv, where was employee yesterday]
related: [location/live-tracking, location/how-tracking-works, troubleshooting/route-straight-lines-or-gaps, location/tracking-settings, zones/zone-events-and-alerts]
reviewed: 2026-12-27
---

**Location history** shows one employee's working day on a map: the route, the stops, the distance and a step-by-step timeline. You can play the day back like a recording and click anywhere on the line to see when they were there and the street address.

## What it does

For the chosen person and day it shows:

- **The route** — the recorded positions joined into a line, made to follow the roads where the server is set up for it.
- **Stops** — places where the person stayed within 80 m for 10 minutes or more, numbered in order.
- **Gaps** — stretches with no location (phone off, no GPS or no network), drawn as a dashed red line and never filled in as travel.
- **The day in numbers** — **Checked in**, **Checked out**, **Worked**, **Travelled**, **Stops**, **No location**.
- **The day, step by step** — a timeline of check-in, stops, travel, breaks, zone visits, gaps, tracking interruptions and check-out, with street addresses.

Only check-in to check-out is recorded, so the route never shows travel outside working time.

## Who can use it

- **Owner:** everyone.
- **Admins and supervisors:** need *View location history* (`history.view`), on by default. Supervisors see only their own people.
- **CSV** export also needs *Export reports* (`reports.export`).

Each time a route is opened or exported, ChefoTrack records it in the **Audit log**.

## Where to find it

- **Sidebar → Places → Location history** (`/history`), or
- **Live map → a person → Today's route**.

<!-- screenshot: /history | Location history with the people list, day summary, route map with numbered stops and the step-by-step timeline -->
![Screenshot of the Location history page in the ChefoTrack Owner portal](/docs-assets/portal/location-history.webp "Location history — shown with an example company")

## Step by step

1. Open **Location history**.
2. Choose the day with the date box, or the **Previous day** / **Next day** arrows. Future days cannot be chosen.
3. Pick a person on the left. With attendance access, the list is split into **Worked this day** (with check-in and check-out times, or "on duty") and **No check-in**. Use **Search name, ID or department** to find someone.
4. Read the summary card: **Checked in**, **Checked out** (or **On duty**), **Worked**, **Travelled**, **Stops** (count and total time) and **No location** (total gap time).
5. Look at the map. The legend shows **Check-in** (green IN pin), **Stop, in order** (yellow numbered badge), **Route (on the roads)** or **Route**, **No location** (red dashed line) and **Your places** (your zones, as dashed circles).
6. Click anywhere on the route. A card opens with the time they passed that spot, the zone name if it is inside one, the street address, the speed or stop, "Sent late (no network)" if relevant, and "Also here at …" if they passed the same spot again.
7. In **The day, step by step**, tap a step to jump to it on the map.
8. To replay the day, press **Play the day**. Choose the speed: **1 min**, **4 min**, **16 min** (default) or **60 min per second**. Drag the **Time of day** slider to move through the day. The timeline follows the slider.
9. To watch only part of the day, use **Watch a time range**: set **From** and **To** (it can run past midnight), then **Play this time**. The card shows the distance, stops and the addresses at the start and end of that range. **Clear** removes the range.
10. To download the raw points, press **CSV** (needs `reports.export`).

## What the timeline shows

| Step | Example text | Meaning |
|---|---|---|
| Checked in | "Checked in · at Head office · 12 min late" | Check-in place; "outside your places · 340 m from Head office" when outside all zones. |
| Stop | "Stopped at Patia site · 11:05 AM – 12:20 PM · 1h 15m" | Stayed within 80 m for 10+ min. "not at one of your places" if outside every zone. |
| Travelled | "Travelled 6.4 km · 25m on the move" | Distance between two places (shown when over 150 m). |
| Break | "lunch break · until 2:10 PM · 40m" | From the break record. |
| No location | "No location for 35m · phone off, no GPS or no network" | A gap, with "Last seen at … · back at …" addresses. |
| Reached / Left | "Reached Patia site" | Zone entry or exit (Work zones on). |
| Tracking stopped | "Tracking stopped · gps disabled" | An interruption reported by the phone or the server. |
| Checked out | "Checked out · at Head office" | Check-out place. |

## How the numbers are worked out

- **Points used:** points whose GPS accuracy is worse than twice the **Accuracy limit** (default 150 m × 2 = 300 m) are left out of the line, stops and distance. They still appear in the CSV. On very long days the map uses at most 4,000 points (evenly thinned).
- **Gap:** no point for longer than three stationary intervals, and at least 10 minutes. With the default 240-second stationary interval that is 12 minutes.
- **Travelled:** the straight-line distance between consecutive good points, added up within each stretch. Gaps add nothing, and any jump faster than 70 m/s (about 250 km/h) is ignored as a GPS error. Road snapping changes the drawn line, not this number.
- **Several check-ins in a day:** when the employee [checked in again](/docs/attendance/check-in-again), the day's route and distance include every working session. Each session is measured on its own, so the straight line from a check-out to the next check-in (off duty) is never counted.
- **Mock (fake GPS) points** are shown on the route and in the CSV, flagged, but never counted in the distance.
- **Stop:** staying within 80 m for at least 10 minutes. The stop is drawn as one spot, not a scribble of GPS jitter.
- **Times** are the phone's recorded times, shown in the company's time zone.

## Road snapping and addresses

- When the ChefoTrack server has a Google Maps key, the line is matched to the roads, and long jumps between points (over 300 m, for example after the phone slept) are filled with a two-wheeler route. The legend then says **Route (on the roads)**. Anything that fails falls back to straight lines. Without it, the legend says **Route** and points are joined with straight lines.
- **Street addresses** are looked up from the coordinates (Google, or OpenStreetMap when no Google key is set) and cached. If a lookup is slow, the timeline shows the step without an address the first time and with it on the next view. The click card shows "Finding the address…" and then the address, or "Address not available".

## Fields explained (CSV)

The file is named `route-<employee ID>-<date>.csv`, one row per point:

| Column | Meaning |
|---|---|
| `time` | When the phone recorded the point (ISO time) |
| `latitude`, `longitude` | Position |
| `accuracy_m` | GPS accuracy in metres |
| `speed_mps` | Speed in metres per second |
| `battery` | Phone battery % |
| `delayed_upload` | `true` if it reached the server more than 2 minutes late |
| `mock` | `true` if the phone reported a mock (fake) location |

## Example

On 23 December, Amit Behera (EMP-014), a sales executive in Cuttack, checked in at 9:45 AM at the Badambadi office. His summary shows **Travelled 38.6 km**, **Stops 5 · 3h 40m**, **No location 25m**. The timeline shows a 25-minute gap at 1:10 PM "phone off, no GPS or no network" with "Last seen at Link Road, Cuttack · back at College Square, Cuttack". Clicking the route near Ring Road shows "3:42 PM · Moving · 32 km/h".

## Common mistakes

- **Reading a dashed red line as a road travelled.** It only joins where tracking stopped to where it resumed.
- **Comparing with the km on the phone.** The phone's "km today" counts only fixes accurate to 50 m and steps of 15 m or more, so it can differ a little from **Travelled**.
- **Looking at the wrong day for a night shift.** The route belongs to the attendance day of the check-in.

## Troubleshooting

- Straight lines, gaps or a zig-zag route: [Route shows straight lines or gaps](/docs/troubleshooting/route-straight-lines-or-gaps).
- "No locations recorded this day — Either they didn't check in, or tracking was off.": check the attendance for that day and the employee's tracking status.

## Frequently asked questions

### How far back can I see?
As far as your **Data retention** setting (default 90 days). Older raw points are deleted; check-in and check-out places stay in attendance.

### Can the employee see their own route?
Yes. The Home map in ChefoTrack Field shows today's line from check-in to now, with the km travelled today.

### Does the route include the time before check-in?
No. Nothing is recorded outside check-in to check-out.
