---
id: reports-leave-zone-distance
title: "Leave, zone visit and distance reports"
slug: reports/leave-zone-and-distance-reports
category: reports
order: 40
description: "Columns and calculations of the Leaves, Zone visits and Distance travelled reports, and how to download one employee's route for a day from Location history."
audience: [owner, admin, supervisor]
module: reports
permissions: [reports.view]
status: available
keywords: [leave report, leaves taken, zone visits, geofence report, site visit report, distance travelled, km report, travel allowance, kilometre report, route report, route export, location history export, gps points, field visit report]
related: [reports/overview, reports/export-reports, reports/attendance-and-working-hours-reports]
reviewed: 2026-12-27
---

Three reports cover what happens outside the attendance register: leave requests, visits to your work zones, and how far field staff travelled. This article also covers the route download in Location history.

## Who can use it

Anyone with *View reports* (`reports.view`). Downloading needs *Export reports & routes* (`reports.export`). The route CSV in Location history needs both `history.view` and `reports.export`.

## Where to find it

- **Sidebar → Insights → Reports**, then **Leaves**, **Zone visits** or **Distance travelled**.
- Route download: **Sidebar → Places → Location history**, choose the employee and the day, then click **CSV** at the top of the day. The button is shown to users with export access and is disabled when the day has no points.

## Leaves

One row per leave request that overlaps the date range, in any state, sorted by start date.

| Column | What it shows |
|---|---|
| **Emp ID**, **Name** | Employee |
| **Type** | casual, sick, paid or unpaid |
| **From**, **To** | The leave dates as requested |
| **Days** | Working days of the whole request: the days from From to To, without the employee's weekly offs and company holidays. A half-day leave is 0.5. |
| **Status** | pending, approved, rejected or cancelled |
| **Decided by** | Who approved or rejected it |
| **Reason** | The employee's reason |

**Days** is for the whole request, even if part of it falls outside your range. Example: a casual leave from 29 Nov to 3 Dec, with Sunday 1 Dec as the weekly off, shows **Days 4** in a December report.

## Zone visits

One row per time an employee entered or left a work zone, in time order. Zones must be switched on.

| Column | What it shows |
|---|---|
| **Date**, **Time** | When it happened, company time |
| **Emp ID**, **Name** | Employee |
| **Zone** | Zone name |
| **Event** | enter or exit |
| **Time inside (min)** | On an exit row: minutes since the matching enter. Blank on enter rows. |
| **Accuracy (m)** | GPS accuracy of the fix that decided it, in metres |
| **Decided by** | server (from tracked locations), device (reported by the phone), check_in or check_out (decided at check-in or check-out) |

Example: Sagar Jena enters "Infocity Site 2" at 10:12 and exits at 12:47. The exit row shows **Time inside (min)** 155 (2 h 35 min).

## Distance travelled

One row per employee per day that had location tracking, sorted by date. The range is at most **31 days**.

| Column | How it is calculated |
|---|---|
| **Date**, **Emp ID**, **Name** | The attendance day and employee |
| **Distance (km)** | Sum of the straight-line distances between consecutive GPS points of that day's tracking, rounded to 0.01 km. If the employee checked in again after a check-out, every working session of the day is included, each measured on its own: the stretch between a check-out and the next check-in (off duty) is not counted. Points with accuracy worse than 100 m and points the phone marked as mock (fake GPS) are left out. A jump between two points that would need more than 70 m per second (about 250 km/h) is ignored as a GPS error. |
| **GPS points** | Number of points used (mock points not included) |
| **Worked** | Worked hours:minutes of that day |

Because the distance joins points in straight lines, it is usually a little shorter than the road distance, especially with long gaps between points (phone off, no signal, battery saver). It is a fair basis for travel allowance, not an odometer.

Example: Ritika Sahu visits customers in Cuttack. On 12 Dec Ritika's phone sent 318 usable points; the report shows **Distance (km)** 42.6 and **Worked** 8:15. At ₹4 per km, the allowance is 42.6 × ₹4 = ₹170.40.

Location points are deleted after the **Data retention** period (default 90 days). Distance for older days then shows 0.

## Route download from Location history

For one employee and one day, Location history can export the route as a CSV file named like `route-EMP012-2026-12-12.csv`, with one row per point and these columns: `time`, `latitude`, `longitude`, `accuracy_m`, `speed_mps`, `battery`, `delayed_upload`, `mock`. It is the raw list of points, for checking or mapping elsewhere. The download is recorded in the Audit log.

## Common mistakes

- **Choosing more than 31 days for Distance travelled.** You get "Distance reports cover at most 31 days."
- **Expecting zone visits without zones.** Zone events are recorded only while the Zones feature is on and the employee is tracked.
- **Counting leave from the Leaves report Days column for a single month** when a leave crosses months. Days is for the whole request.

## Frequently asked questions

### Is there a map report of routes?

Routes are shown on the map in **Location history**, one employee and one day at a time. The Reports page has no map.

### Can I get leave balances in a report?

No. Balances are shown on the Leaves page and the employee's profile, not in Reports.
