---
id: field-app-today
title: "The Today screen in ChefoTrack Field"
slug: field-app/today-screen
category: field-app
order: 40
description: "Everything on the employee's Today screen: the map, the Today card, the check-in and check-out buttons, breaks, banners and messages."
audience: [employee, owner, admin, supervisor]
module: field-app
permissions: []
status: available
keywords: [home screen, today screen, dashboard app, worked so far, timer, check in button, start break, check out button, map in app, route today]
related: [attendance/check-in-check-out, attendance/breaks, attendance/check-in-again, field-app/overview, field-app/permissions]
reviewed: 2026-12-27
---

**Today** is the first tab of ChefoTrack Field. It shows where you are, whether you are checked in, how long you have worked, and the buttons for the day.

## What is on the screen

From top to bottom:

1. **Header:** "Hi, *first name*", your company and today's date, your shift ("Shift General shift 9:30 AM – 6:30 PM") and a **Refresh** button. Pull down also refreshes.
2. **Banners**, only when needed: "Not up to date" when offline, problems with location sharing, or "Before you check in: …" with a **Fix** button.
3. **Map card:** before check-in, your current position (never sent anywhere); while checked in, your live position and today's route with the distance. The route reloads every 2 minutes while the screen is open.
4. **Today card** (below).
5. **Tasks card**, when your company uses Tasks.
6. **Action buttons** (below).

<!-- screenshot: android:Today | Today screen while checked in, with the worked-time clock and Check out button -->

## The Today card

| State | What it shows |
|---|---|
| Not checked in | "Not checked in yet", or "On leave today", "Holiday today", "Weekly off today". |
| Checked in | "Checked in", status chip, **Late 11m** if late, a running clock "worked so far", **Checked in** time, **Location** address, **Check-in zone** (when zones are used), breaks. |
| On a break | "On a break", the clock paused ("worked so far · paused for your break"), **Break** "Lunch since 1:30 PM". |
| Checked in again | "Checked in again" with each check-out and check-in again and the reason, and **Off duty**. |
| Checked out | "Checked out", **Worked**, **Checked out** time, **Left early** if so, flags such as "Poor GPS accuracy". |

The clock uses the server's time, not the phone's, so it is correct even if the phone clock is wrong.

## The buttons

| Situation | Buttons |
|---|---|
| Not checked in | **Check in**. On a holiday or weekly off a note says you can still check in if you are working. Offline: "Connect to the internet to check in." |
| On approved leave | **On leave today** (disabled). |
| Checked in | **Check out**, and **Start break** if breaks are on. |
| On a break | **Check out** and **End break**. |
| Checked out | **Check in again** with "You checked out at 1:05 PM. Checking in again needs a reason.", or **Done for today — You have checked out. See you next shift.** if check-in again is off. |

While an action runs you see progress: "Check in: getting your location…", "improving accuracy (±18 m)…", "sending to the server…".

## Messages after an action

- "Checked in at 9:32 AM. Location sharing is on until you check out."
- "Checked out at 6:31 PM. Worked 8h 10m. Location sharing has stopped."
- "Your breaks today are over the allowed time."
- Errors appear in a red box, for example **Could not check in** with the server's reason, or **Location not found** — "Could not get your location. Move near a window or outdoors and try again."

## Example

At 13:30 Sujata taps **Start break**, chooses **Lunch** and taps **Start break**. The card turns to "On a break" and the clock stops at 3:58:12. At 14:10 she taps **End break**; the phone says "Break ended. Welcome back." and the clock continues from 3:58.

## Common mistakes

- **Waiting on the map.** The map is only for reference. Check-in uses its own fresh GPS fix.
- **Closing the app to stop tracking.** Tracking continues until **Check out**.

## Frequently asked questions

### Why does it say "Present" before I have checked out?

While you are checked in the chip shows **Present** (or **Late**). The final status, which can become **Half day** or **Absent** if you work too few hours, is set at check-out. See [How working hours are calculated](/docs/attendance/working-hours-calculation).

### Why does the screen show an old time with "Not up to date"?

The phone is offline and shows the last copy from the server. Pull down when back online.
