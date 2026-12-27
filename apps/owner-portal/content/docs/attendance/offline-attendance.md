---
id: attendance-offline
title: "Working without internet: what ChefoTrack Field does offline"
slug: attendance/offline-attendance
category: attendance
order: 100
description: "Which actions need a connection, what the app stores on the phone while offline, how queued location points are uploaded, and what the owner sees in the meantime."
audience: [owner, admin, supervisor, employee]
module: attendance
permissions: []
status: available
keywords: [offline attendance, no internet, no network, offline mode, sync, upload pending, location queue, mobile data off, poor network, delayed location]
related: [attendance/check-in-check-out, troubleshooting/attendance-not-synchronising, field-app/diagnostics, location/live-tracking]
reviewed: 2026-12-27
---

Field staff often lose signal. This article explains exactly what ChefoTrack Field can and cannot do without internet, so employees know when they must find a network.

## What it does

| Action | Works offline? | What happens |
|---|---|---|
| **Check in** | No | The button is disabled and the app says "Connect to the internet to check in." |
| **Check out** | No | The request fails with "Cannot reach the ChefoTrack server. Check your internet connection and try again." Location sharing keeps running until check-out succeeds. |
| Start / end break | No | Needs the server. |
| **Location sharing while checked in** | Yes | Every location point is saved on the phone and uploaded later. |
| Today screen | Shows the last saved copy | A warning says "Offline. Showing what the server said at 10:42 AM. Times update when you are back online." |
| History (last 30 days) | Shows the last saved copy | Other ranges and calendar months need a connection. |
| Leaves | Shows the last saved list | Applying or cancelling needs a connection. |
| Missed check-in alarm | Yes | Uses the shift details the phone last received. |

Check-in and check-out are never queued offline, because their time must come from the server clock.

## How location points are stored and uploaded

1. While checked in, each location fix is written to a queue on the phone.
2. The app uploads as soon as 10 points are waiting, or about every 60 seconds, in batches of up to 500.
3. When the network returns, Android starts an upload straight away. A background job also runs every 15 minutes while the employee is signed in.
4. A point is removed from the phone only after the server confirms it.
5. Before check-out, the app uploads what it has; after check-out it uploads again.

The server accepts a late point if its time falls within the employee's check-in session. It rejects points from outside working time and points older than the company's **Data retention** period (**Settings → Data retention**, 90 days by default).

## Who can use it

This is automatic for every employee. Owners and supervisors see the effect on the live map and in location history.

## What the owner sees while a phone is offline

- The employee's last location shows its age rather than "live".
- If no location and no heartbeat arrive for **Stale after** minutes (10 by default, **Settings → Tracking**), the tracking session becomes **Interrupted**.
- When the phone comes back online, the stored points fill in the route with the times they were recorded.

## Example

Deepak, a solar-panel technician, checks in at 09:05 in Bhubaneswar and drives to a site near Khurda where there is no signal from 11:00 to 13:30.

- 11:00–13:30: the app keeps recording his route and stores about 150 points on the phone. **Profile → Diagnostics → Problems** shows "Offline — 150 locations waiting" with "They are stored safely on the phone and upload automatically when you are back online."
- The owner's live map shows his last location from 11:00, and tracking turns **Interrupted** after 10 minutes without updates.
- 13:30: he reaches the highway, the phone reconnects, the points upload and the route for 11:00–13:30 appears in Location history.
- At 18:10 he must have signal to tap **Check out**.

## Common mistakes

- **Signing out with points still on the phone.** Sign-out warns "N location points from your working time could not be uploaded…" Choose **Try upload again**; **Sign out anyway** deletes them and leaves a gap in the route.
- **Uninstalling the app while offline.** Points not yet uploaded are lost.
- **Waiting to check out until back at the office.** If check-out happens much later, the worked time will be longer than it really was. Ask for a [correction](/docs/attendance/corrections) instead.

## Troubleshooting

- See [Attendance is not synchronising](/docs/troubleshooting/attendance-not-synchronising).
- **Profile → Diagnostics → Uploads** shows **Waiting in queue**, **Last successful upload** and **Last upload result**. **Sync now** forces an upload.

## Frequently asked questions

### Can an employee check in offline and have it sent later?

No. Check-in needs a connection at that moment.

### Is any location data lost when offline?

Not normally. Points wait on the phone until uploaded. They are lost only if the employee signs out choosing **Sign out anyway**, uninstalls the app, or the points are older than the retention period by the time they upload.
