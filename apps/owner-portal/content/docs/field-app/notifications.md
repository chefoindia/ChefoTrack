---
id: field-app-notifications
title: "Notifications in ChefoTrack Field"
slug: field-app/notifications
category: field-app
order: 60
description: "The notifications an employee receives on the phone, the in-app Notifications list, and the Android notification channels ChefoTrack Field uses."
audience: [employee, owner, admin, supervisor]
module: field-app
permissions: []
status: available
keywords: [app notifications, push notification, leave approved notification, reminder notification, location sharing notification, notification channel, mark all read, bell icon]
related: [field-app/permissions, attendance/missed-check-in-alarm, leaves/apply-for-leave, attendance/corrections, field-app/overview]
reviewed: 2026-12-27
---

ChefoTrack Field tells employees about decisions and reminders in two places: Android notifications in the status bar, and the **Notifications** list inside the app.

## The in-app Notifications list

Tap the **bell** at the top of any main tab. The red badge shows the number of unread items (up to "99+").

- The list shows updates about your tasks, attendance, leave and company SOPs.
- Tap an item to open it (a task or an SOP opens directly).
- **Mark all read** clears the badge.
- Empty list: "All caught up".

<!-- screenshot: android:Notifications | Notifications list with Mark all read -->

## What you are notified about

| Event | Android notification | In the Notifications list |
|---|---|---|
| Leave approved or rejected | Yes, "Leave approved — casual leave 2027-01-15 – 2027-01-16" | Yes, with the approver's note |
| Correction approved or rejected | No | Yes, "Correction approved" with the note |
| You have not checked in (server reminder) | Yes, "You have not checked in" | No |
| Missed check-in alarm (phone) | Yes, with alarm sound and voice | No |
| New task, deadline reminder, proof approved or sent back | Yes | Yes |
| Location sharing could not run | Yes, with how to fix it | No |

## Android notification channels

You can see these under Android **Settings → Apps → ChefoTrack Field → Notifications**:

| Channel | Used for |
|---|---|
| **Location sharing while checked in** | The notification shown the whole time ChefoTrack shares your location. It cannot be hidden while you are checked in. |
| **Attendance and leave updates** | Check-in reminders, leave and correction decisions from your employer. |
| **Tracking problems** | Tells you when location sharing could not run, and how to fix it. |
| **Tasks** | New tasks, deadline reminders, and when your proof is approved or sent back. |
| **Check-in reminders** | Rings when your office time has started and you have not checked in. |

> [!IMPORTANT]
> If notifications are blocked for the app, you will miss reminders and leave decisions. Allow them in **Profile → Permissions**.

## Example

Bijay applied for 2 days of sick leave. That evening his phone shows "Leave approved — sick leave 2027-02-03 – 2027-02-04". The bell shows **1**; inside, the item reads "Your sick leave from 2027-02-03 to 2027-02-04 was approved. Note: Take care."

## Common mistakes

- **Muting "Check-in reminders".** The missed check-in alarm will then be silent.
- **Swiping away the location notification.** While checked in it cannot be removed; it goes away at check-out.

## Frequently asked questions

### Why did I not get a notification for my correction?

Correction decisions appear only in the in-app **Notifications** list. Open the app and tap the bell.

### Can I choose which notifications I get?

Inside the app, no. You can mute channels in Android settings, but you may miss important ones.
