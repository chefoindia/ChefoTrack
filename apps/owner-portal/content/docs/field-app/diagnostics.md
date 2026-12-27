---
id: field-app-diagnostics
title: "Diagnostics screen: check the phone, uploads and reminder"
slug: field-app/diagnostics
category: field-app
order: 70
description: "What the Diagnostics screen in ChefoTrack Field shows, and how to use Sync now, Send diagnostics now and Test reminder when something does not work."
audience: [employee, owner, admin, supervisor]
module: field-app
permissions: []
status: available
keywords: [diagnostics, debug, sync now, send diagnostics, test reminder, upload queue, app not working, tracking status, server reachable, app version]
related: [field-app/permissions, attendance/offline-attendance, attendance/missed-check-in-alarm, troubleshooting/attendance-not-synchronising, troubleshooting/missed-check-in-alarm-not-ringing]
reviewed: 2026-12-27
---

The **Diagnostics** screen shows, in one place, what the phone and the app are doing. It is the first place to look when check-in, tracking, uploads or the reminder do not behave as expected, and what support will ask for.

## Where to find it

ChefoTrack Field → **Profile → Diagnostics**.

## Buttons

| Button | What it does |
|---|---|
| **Send diagnostics now** | Sends the phone's current state (permissions, GPS, battery, service) to the server, so your employer sees up-to-date tracking status. |
| **Sync now** | Uploads the location points waiting on the phone straight away. |
| **Test reminder** | Rings the missed check-in reminder now (notification and voice) and shows when the next real one is due. |
| **Open permissions walkthrough** | Opens **Set up your phone**. |
| **Check server again** | Tests whether the ChefoTrack server can be reached. |

<!-- screenshot: android:Diagnostics | Diagnostics screen with Send diagnostics now and Sync now -->

## Sections

| Section | What to read |
|---|---|
| **Missed check-in reminder** | **Turned on by company**, **Rings** (for example "15 min after 09:30" or "no shift start"), **Last rang**. |
| **Tracking** | **State**, **Checked in (cached)**, **On break**, **Service running**, **Server tracking state**, **Last location fix**, **Mock location seen**, and a **Reported stop reason** if tracking stopped. |
| **Permissions & device** | **Location permission** (precise, approximate or denied), **Allow all the time**, **Location (GPS) on**, **Notifications**, **Battery optimisation** ("on (may pause)" or "off (unrestricted)"), **Battery**, **Network**. |
| **Uploads** | **Waiting in queue**, **Last successful upload**, **Last upload result**, **Last heartbeat**, **Heartbeat result**. |
| **Server settings** | The tracking intervals your company set: moving, low-movement and stationary intervals, distance filter, heartbeat, and **Track during breaks**. |
| **Problems** | Each current problem in red (blocking) or amber (warning), with how to fix it. |
| **App & server** | **App** version, **Android** version, **Device**, **Server**, **Reachability**. |

Values in green are fine; red or amber need attention.

## Example

Owner Mr. Swain sees on the live map that Prakash's tracking is **Interrupted**. On a call, he asks Prakash to open **Profile → Diagnostics**. It shows **Service running: no** and **Battery optimisation: on (may pause)**. Prakash taps **Open permissions walkthrough**, sets battery to **Unrestricted**, returns to **Today** and taps **Resume location sharing**, then **Send diagnostics now**. The map turns active again.

## Frequently asked questions

### Does Diagnostics send my location?

**Send diagnostics now** sends the phone's status (permissions, GPS, battery, network, whether the service runs). Location is sent only while you are checked in, as usual.

### What should I send to support?

A screenshot of the Diagnostics screen, scrolled through all sections.
