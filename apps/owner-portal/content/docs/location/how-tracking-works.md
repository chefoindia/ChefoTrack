---
id: location-how-tracking-works
title: "How live location tracking works"
slug: location/how-tracking-works
category: location
order: 10
description: "When ChefoTrack records an employee's location, how often, what the phone shows while it does, how breaks, offline periods and battery saving affect it, and how long points are kept."
audience: [owner, admin, supervisor, employee]
module: location
permissions: []
status: available
keywords: [gps tracking, employee tracking, field tracking, location sharing, background location, tracking interval, offline tracking, battery, privacy, consent, track during breaks, is tracking always on]
related: [location/live-tracking, location/location-history, location/tracking-alerts, location/tracking-settings, zones/how-geofencing-works]
reviewed: 2026-12-27
---

This article explains what happens behind the Live map and the route: when the ChefoTrack Field app records location, how often, and what the owner and the employee each see.

## What it does

ChefoTrack Field (the Android app) records the employee's position while they are on duty and sends it to ChefoTrack. The owner portal uses those points for the **Live map**, **Location history** (the day's route), distance travelled, stops, and — if Work zones are switched on — zone entry and exit.

> [!IMPORTANT]
> Location is recorded **only between check-in and check-out**. Before check-in and after check-out nothing is collected. This is enforced twice: the app stops its location service when the employee is not checked in, and the server refuses any point whose time falls outside an open working session (it allows a few minutes of phone-clock difference: up to 5 minutes before check-in and 1 minute after check-out).

> [!NOTE]
> Tracking can be switched off for the whole company under **Settings → Modules & features → Live location tracking** (or on the **Employee tracking** card right after sign-up). Then the phone shares nothing after check-in, the server saves no route, and **Live map** and **Location history** disappear from the sidebar. Check-in and check-out still record the place they happened, as proof of attendance. Needs ChefoTrack Field 1.2.0 or later on the phone; an older app version may still try to send points, which are thrown away.

## Why use it

- See where field staff are during working hours without phoning them.
- Check where a check-in really happened and what route was taken.
- Get told when tracking stops (GPS turned off, permission removed, phone silent).

## Who can use it

- **Employees** share location from ChefoTrack Field while checked in. They cannot switch sharing off without checking out (or signing out of the app, which the owner sees as an interruption).
- **Owner** sees everyone.
- **Admins** see the Live map and history with *View live map* (`tracking.view`) and *View location history* (`history.view`) — both on by default.
- **Supervisors** have the same two permissions by default but only see their own people: employees whose supervisor they are, plus employees assigned to zones they supervise.

## Before you start

The employee must:

1. Install ChefoTrack Field and sign in.
2. Accept the **Location tracking notice** shown before the first check-in. Check-in is refused until it is accepted ("Accept the location tracking notice in the app before checking in."). The owner can see the acceptance date on the employee's profile under **Tracking consent**.
3. Allow the permissions the app asks for on **Set up your phone** (see below).

## When tracking starts and stops

```flow
Employee taps Check in -> Server opens attendance + tracking session -> App starts location service (notification shown) -> Points recorded and uploaded -> Employee taps Check out -> Session closed, service stops
```

| Event | What happens to tracking |
|---|---|
| **Check in** | The server opens a tracking session and the app starts a visible location service. |
| **Start break** | Tracking continues, unless the owner has switched off **Track during breaks** — then the app stops requesting locations until the break ends. |
| **End break** | Normal tracking resumes. |
| **Check out** | The app uploads what it has, the server closes the session, the service stops. |
| **Check in again** (same day, with a reason) | A new tracking session starts; the day's route includes both sessions. |
| **Auto check-out** | If a day stays open longer than the **Auto check-out after** limit (default 960 min = 16 h), the server closes it as *incomplete* and stops the session. |
| **Phone restarts while checked in** | The app restarts tracking by itself if Android allows it (needs "Allow all the time"); otherwise it shows "Open ChefoTrack to resume location sharing". |
| **Sign out while checked in** | The app reports "tracking was stopped on the phone" to the server, uploads what it can, then stops. |

## How often a location is recorded

The app adapts to movement, using the company's settings under **Settings → Tracking** (defaults shown):

| Phone state | How it is decided | Interval | GPS mode |
|---|---|---|---|
| Moving | Speed above 1.5 m/s (about 5.4 km/h) | **Interval while moving** — 30 s | High accuracy |
| Low movement | Moved more than the distance filter, or speed above 0.5 m/s | **Interval at low movement** — 90 s | High accuracy |
| Stationary | Three readings in a row without movement | **Interval when stationary** — 240 s (4 min) | Balanced (saves battery) |

A reading is **stored** only when the phone has moved at least the **Distance filter** (default 25 m) — or its own GPS accuracy, whichever is larger — from the last stored point. When the phone does not move, one "still here" point is stored about once per stationary interval, so the owner sees a fresh position rather than an old one.

The app also sends a **heartbeat** (default every 120 s) with its permission, GPS, battery-saver, battery and network status. This is how the server knows tracking is healthy even when the employee is standing still.

## What the employee sees on the phone

While checked in, a notification is always shown in the channel **Location sharing while checked in**. It reads, for example:

- **On duty · Sai Pest Control**
- Checked in 9:32 AM · 12.4 km today · 3h 10m worked
- Last location 1 min ago · Check out in the app to stop

On Android 14 and later the notification can be swiped away, but the app posts it again immediately while the employee is checked in. During a break with **Track during breaks** off, the first line says "On a break — location sharing is paused."

<!-- screenshot: android:Notification shade | The "On duty" tracking notification with check-in time, km today and last location -->

## Breaks

**Track during breaks** (Settings → Tracking) is **on** by default, so location keeps being recorded during breaks. When it is off:

- the app stops asking for locations while the employee is on a break;
- the break sheet in the app says "Location sharing pauses during breaks.";
- on the route, a break longer than about 12 minutes appears as a **No location** gap (see [Location history](/docs/location/location-history)).

Breaks are an optional feature (off until the owner turns on **Breaks** in Settings → Modules & features).

## No network (offline)

Points are first saved in a queue on the phone. The app uploads:

- every 60 seconds, or as soon as 10 points are waiting;
- immediately when the network comes back;
- through a background job every 15 minutes, even if Android has closed the app.

Uploads go in batches of up to 500 points. A point is removed from the phone only after the server confirms it, so nothing is lost by a dropped connection. Points that reach the server more than 2 minutes after they were recorded are marked **Sent late (no network)** on the route. While offline, the app shows "Offline — N locations waiting".

## Battery optimisation and background permission

- **Allow all the time** (background location) lets sharing continue with the screen off. If the employee taps **Check in** without it, the app asks "Allow location all the time?" with **Fix now** or **Check in anyway**.
- **Battery: unrestricted** is recommended, not required. Some phones stop background apps to save battery; if that stops the service, the owner sees tracking as interrupted.

See [Background tracking stops](/docs/troubleshooting/background-tracking-stops) and [Battery optimisation interrupts tracking](/docs/troubleshooting/battery-optimisation-interrupts-tracking).

## Privacy

The tracking notice the employee accepts says, in short:

- **What:** location, battery and network, and whether GPS and tracking are on.
- **When:** only from check-in to check-out, with a notification while it is shared.
- **Who sees it:** the employer and the people they allow. Never sold or used for ads.
- **Why:** attendance, work-site visits and the route. Fake locations are reported.
- **How to stop:** check out. Turning location off tells the employer tracking was interrupted.
- **How long:** as long as the employer sets; older location points are deleted automatically.

Every time someone opens or exports an employee's route, ChefoTrack writes an entry to the **Audit log** (`history.view`, `history.export`).

## How long location is kept

Raw location points are deleted automatically after the number of days set in **Settings → Data retention → Keep location history for** (default **90 days**, allowed 7 to 3,650 days). The clean-up runs every 6 hours. Attendance, breaks, leaves and zone events are kept. See [Tracking settings](/docs/location/tracking-settings).

## Example

Suresh Nayak, a technician for a pest-control company in Bhubaneswar, checks in at the Saheed Nagar office at 9:30 AM. He rides to a customer in Patia (moving: one point about every 30 s), works there for 50 minutes (stationary: a point about every 4 min), and loses network in a basement for 20 minutes. His points are queued on the phone and uploaded when he comes out; on the route they show as **Sent late (no network)**. At 6:15 PM he checks out, the notification disappears and nothing more is recorded.

## Common mistakes

- **Expecting a location before check-in.** The Live map shows no position for someone who has not checked in today (at most their last known position from an earlier day).
- **Thinking the owner can switch tracking on remotely.** Tracking starts only when the employee checks in on their phone.
- **Leaving battery saver on for the app** on phones that close background apps aggressively.

## Frequently asked questions

### Is the employee tracked after working hours?
No. Tracking runs only during an open check-in session, and the server rejects points from outside it.

### Can the employee pause tracking while checked in?
Not from the app. They can only check out. If they turn off GPS or remove the permission, the owner is told tracking was interrupted.

### Does ChefoTrack track iPhones?
ChefoTrack Field is an Android app.

### Do settings changes reach phones immediately?
The phone picks up new tracking settings at its next heartbeat (default every 2 minutes).
