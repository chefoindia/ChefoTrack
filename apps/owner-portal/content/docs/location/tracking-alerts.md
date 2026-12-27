---
id: location-tracking-alerts
title: "Tracking alerts, interruptions and mock location"
slug: location/tracking-alerts
category: location
order: 40
description: "What ChefoTrack tells the owner and the employee when location stops arriving — GPS off, permission lost, no updates, app stopped — and how fake (mock) GPS is detected and shown."
audience: [owner, admin, supervisor, employee]
module: location
permissions: [tracking.view]
status: available
keywords: [tracking interrupted, gps off alert, location unavailable, location stale, permission lost, mock location, fake gps, gps spoofing, tracking notification, tracking problem, no updates]
related: [location/live-tracking, location/how-tracking-works, troubleshooting/gps-location-unavailable, troubleshooting/location-permission-denied, troubleshooting/background-tracking-stops]
reviewed: 2026-12-27
---

ChefoTrack never pretends tracking is working when it is not. This article lists every tracking state, what causes it, who is told, and how mock (fake) GPS is handled.

## What it does

While an employee is checked in, the server keeps a **tracking session** with one of these states:

| State (portal label) | Caused by | Reason text in the alert |
|---|---|---|
| **Tracking active** | Points and heartbeats arriving normally | — |
| **GPS off** | The phone reports Location (GPS) turned off | "GPS/location services were turned off" |
| **Permission lost** | The phone reports location permission denied | "location permission was turned off" |
| **Interrupted** | The service stopped on the phone, the employee signed out while checked in, or **no location and no heartbeat** for the **Stale after** time (default 10 min) | "the tracking service stopped on the phone" / "tracking was stopped on the phone" / "no location or heartbeat has arrived" |
| **Stopped** | The employee checked out (normal end) | — |

The server checks for silent sessions every minute. As soon as a new point or a healthy heartbeat arrives, the state goes back to **Tracking active** and the interruption is closed.

## Who is told

**On the owner portal:**

- The person gets a red badge on the [Live map](/docs/location/live-tracking) and counts towards **N need attention**.
- A notification **Tracking interrupted: *name*** — for example "Priya Das's location is not being received because GPS/location services were turned off." It goes to the owner, to admins (if their role has *View notifications*), and to the employee's supervisors (if theirs does).
- The interruption appears as **Tracking stopped** in that day's [Location history](/docs/location/location-history) timeline.
- The employee's profile shows a **Tracking session** card with **State**, **Last heartbeat**, **Last location**, and the phone's **Location permission**, **Background**, **GPS**, **Battery saver**, **Battery** and **Pending uploads**.

**On the employee's phone:**

- A red banner on Home: "Location sharing is interrupted: *problem*" with the fix and "Your employer can see that tracking is interrupted.", plus a button such as **Turn on location** or **Resume location sharing**.
- A notification in the **Tracking problems** channel with the same title and fix.
- The "On duty" notification's first line, e.g. "Location is turned off — sharing is interrupted. Turn Location on."

## Which notification setting controls it

**Settings → Notifications** has two rules for tracking (both in-app on, e-mail off by default):

| Rule | Sent when |
|---|---|
| **Location unavailable** | Permission lost or GPS turned off, or the service stopped on the phone |
| **Location stale** | No updates for longer than the stale limit |

Switch e-mail on for a rule to also get an e-mail. Switching a rule fully off sends nothing for it. The stale limit itself is **Stale after** in **Settings → Tracking**.

## Problems the phone shows but the owner may not see as an interruption

The app checks more than the server does. These appear on the employee's Home screen and in **Profile → Diagnostics**:

| Problem on the phone | Severity on the phone | Owner sees |
|---|---|---|
| "Location is not allowed all the time" | Blocks (shown as interrupted on the phone) | Tracking stays **active** as long as points keep arriving; **Background: No** on the profile |
| "Only approximate location is allowed" | Warning | Wider accuracy circles; geofenced check-in less reliable |
| "Battery optimisation may pause sharing" | Warning | **Battery saver: Restricting** on the profile |
| "Notifications are off" | Warning | Nothing |
| "No location received recently" | Warning | Position turns **Delayed** / **Last known** |
| "Offline — N locations waiting" | Warning | **Pending uploads** on the profile; points arrive later marked "Sent late" |

## Mock (fake) location

Android marks a position as coming from a mock-location app (a "fake GPS" app set in Developer options). ChefoTrack Field reads that mark on every fix and:

- stores it with the point (`mock` in the CSV export; a **Fake GPS app** badge when you play the route through that point);
- adds the flag **Mock location** to the attendance day if the check-in or check-out position was mocked ("The phone reported a mock (fake) location provider.");
- shows the employee "A mock (fake) location app was detected — Turn off mock location apps in Developer options. Mock locations are reported to your employer." for 30 minutes after the last mocked fix;
- leaves mocked fixes out of the phone's own "km today", and the server leaves them out of every distance it works out (Location history, the app's route for today and the **Distance travelled** report). The points stay stored and shown.

ChefoTrack does **not** refuse check-in because of a mock location and does not send a separate alert for it. Review the attendance flags and the route. Detection relies on Android's mark, so it catches mock-location apps, not every possible way of faking a position.

## Example

At 3:05 PM Ravi Sahoo turns off Location on his phone in Rourkela to save battery. The phone reports it within seconds. The owner gets "Tracking interrupted: Ravi Sahoo", his pin gets a red ring and **GPS off**. Ravi's phone shows "Location sharing is interrupted: location (GPS) is turned off" with **Turn on location**. He turns it on at 3:20 PM; the next point clears the problem, and the route shows a 15-minute **No location** gap.

## Common mistakes

- **Turning off the Location stale rule** and then not noticing silent phones. Keep it on in-app at least.
- **Setting Stale after very low** (for example 2 minutes) with a long stationary interval: people standing still will be flagged as interrupted all day. Keep **Stale after** comfortably above the heartbeat (default 2 min) and stationary interval (default 4 min).

## Troubleshooting

- [GPS location is unavailable](/docs/troubleshooting/gps-location-unavailable)
- [Location permission is denied](/docs/troubleshooting/location-permission-denied)
- [Background tracking stops](/docs/troubleshooting/background-tracking-stops)
- [Battery optimisation interrupts tracking](/docs/troubleshooting/battery-optimisation-interrupts-tracking)

## Frequently asked questions

### Does the employee know the owner is told?
Yes. The phone says "Your employer can see that tracking is interrupted." and the tracking notice explains it before the first check-in.

### Is an interruption marked on attendance?
No. Attendance is decided by check-in and check-out. The interruption is shown on the Live map, the profile, notifications and the route.

### Are alerts sent when the employee is not checked in?
No. Tracking alerts exist only during an open working session.
