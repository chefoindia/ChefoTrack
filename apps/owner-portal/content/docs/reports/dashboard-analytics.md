---
id: reports-dashboard-analytics
title: "How the dashboard numbers are calculated"
slug: reports/dashboard-analytics
category: reports
order: 20
description: "The exact rule behind every dashboard tile, the 14-day attendance chart and the recent activity list, so you can match them with the reports."
audience: [owner, admin, supervisor]
module: reports
permissions: []
status: available
keywords: [dashboard numbers, dashboard calculation, checked in count, not checked in, absent today, late today, tracking live, delayed, interrupted, needs your attention, attendance chart, 14 day trend, analytics, kpi]
related: [getting-started/dashboard, reports/overview, reports/attendance-and-working-hours-reports, location/live-tracking]
reviewed: 2026-12-27
---

The dashboard shows today in numbers. This article gives the precise rule for each number. For a tour of the page itself, see [Understanding the dashboard](/docs/getting-started/dashboard).

## What it does

Every minute, the dashboard counts your **active** employees (for a supervisor, only their team) and puts each one in exactly one attendance group for today, in company time. It also counts tracking states, pending requests and the last 14 days of attendance.

## Who can use it

The company owner, admins and supervisors. Supervisors' numbers cover their own team. The live map and the 14-day chart depend on the *View live map* permission (`tracking.view`), see below.

## Where to find it

**Sidebar → Overview → Dashboard**.

## Attendance tiles

Each active employee is counted once, in the first group that fits:

| Tile | Rule |
|---|---|
| **Employees** | Active employees (status *Active*). Invited, suspended and inactive employees are not counted. |
| **Checked in** | Checked in today and working right now (not on a break, not checked out). |
| **On break** | Checked in today and on a break right now. |
| **Checked out** | Checked in today and has checked out. |
| **Late** | Of the three groups above, those whose check-in today was late (after shift start + grace). An employee counted here is also counted in one of the three. |
| **On leave** | No check-in today and an approved full-day leave for today. |
| **Absent** | No check-in today and the employee's shift for today has already ended. Employees with no shift are not counted as absent until the next day. |
| **Not checked in** | No check-in today, not on leave, not a holiday, not a weekly off, and the shift has not ended yet. |

Employees on a company holiday or their weekly off are counted in no visible tile, so **Checked in + On break + Checked out + Not checked in + On leave + Absent** can be less than **Employees**.

A night shift that started yesterday and is still running is counted as **Checked in** (or **On break**) today, not as **Not checked in**.

## Tracking tiles

| Tile | Rule |
|---|---|
| **Tracking live** | The phone's tracking is active and its last location is no older than 1.5 × the *stationary* interval + 1 minute. With the default 240-second interval this is 7 minutes. |
| **Delayed** | Tracking is running but the last location is older than "live", up to the *stale after* limit (default 10 minutes). |
| **Interrupted** | Tracking is in a problem state, for example location permission removed, GPS off or the app stopped. |
| **Inside zone** | Checked in or on break, and currently inside a work zone. Shown only when Work zones is on. |
| **Outside zone** | Checked in or on break, has a location, and is not inside any of their assigned zones. Shown only when Work zones is on. |

The intervals come from **Settings → Tracking**.

## Pending tiles

| Tile | Rule |
|---|---|
| **Needs your attention** | Pending leaves + pending corrections + Interrupted. Example: 2 leave requests + 1 correction + 1 interrupted phone = 4. |
| **Pending leaves** | Leave requests with status pending. |
| **Pending corrections** | Attendance correction requests with status pending. |

Tasks are not counted on the dashboard. Use the cards on the Tasks page.

## Attendance — last 14 days chart

Shown instead of the live map card when you do **not** have *View live map* (`tracking.view`). Owners always have it, so owners see the live map, not the chart.

For each of the last 14 days including today, the stacked bar shows how many attendance records had each status: **Present**, **Late**, **Half day**, **On leave**, **Absent**. Note that **Late** here means records whose final status is *late* (a full day with a late check-in), so these are not added into Present. Days before the automatic end-of-day records are written (today, mostly) have no absent or on-leave bars yet.

## Recent activity

The newest 20 events of today, made from up to 15 of today's check-ins (with their check-outs) and up to 15 zone entries and exits. Late check-ins show a **Late** badge. Breaks and tasks are not listed here.

## Billing line

For the owner and admins: (active billable employees × price per employee + paid modules switched on) plus GST when GST is charged, rounded to paise. Example: 12 × ₹99 = ₹1,188; with Quotation & Billing on, ₹1,188 + ₹299 = ₹1,487 a month. The chip itself shows only "12 active × ₹99 ≈" and the total.

## Example

A Bhubaneswar courier company has 25 active employees on a 9:30–18:30 shift, with Sunday off. On Tuesday at 11:00: 17 are working, 2 are on a break, 1 checked out early, 2 are on approved leave, and 3 have not checked in. Tiles: Employees 25, Checked in 17, On break 2, Checked out 1, On leave 2, Not checked in 3, Absent 0 (the shift has not ended). At 18:31 the 3 who never came move from **Not checked in** to **Absent**.

## Common mistakes

- **Comparing the dashboard's Absent with the report.** The dashboard counts absence as soon as the shift ends; the Attendance register shows absent records only after the day is closed (the next day).
- **Adding Late to Checked in.** Late is a subset, not a separate group.

## Frequently asked questions

### Can I choose another day on the dashboard?

No. The dashboard is always today. Use the Attendance page or Reports for other days.

### Can I export the dashboard?

No. Use [Reports](/docs/reports/overview) to download figures.
