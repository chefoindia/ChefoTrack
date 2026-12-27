---
id: attendance-missed-check-in-alarm
title: "Missed check-in alarm, reminders and voice announcements"
slug: attendance/missed-check-in-alarm
category: attendance
order: 90
description: "The alarm that rings on an employee's phone when they have not checked in, the spoken confirmations on check-in and check-out, and the owner's daily Not checked in alert."
audience: [owner, admin, supervisor, employee]
module: attendance
permissions: [settings.manage]
status: available
keywords: [missed check-in alarm, check-in reminder, attendance reminder, forgot to check in, voice announcement, spoken message, talking app, not checked in alert, reminder notification]
related: [attendance/check-in-check-out, shifts/manage-shifts, field-app/notifications, troubleshooting/missed-check-in-alarm-not-ringing, settings/modules-and-features]
reviewed: 2026-12-27
---

ChefoTrack reminds people to check in in three ways: an alarm on the employee's phone, a push message from the server, and a daily alert to the owner. It can also speak a short confirmation at every check-in and check-out.

## What it does

### Missed check-in alarm (on the phone)

- Rings at **shift start + N minutes** (15 by default) if the employee has not checked in.
- Posts a notification "You have not checked in yet — Your office time started at 9:30 AM. Open ChefoTrack and check in." with a **Check in** button.
- Speaks: "Your office time started at 9:30 AM, but you have not checked in yet. Please open ChefoTrack and check in."
- Stays quiet on the shift's non-working days, holidays and days of approved leave, and when the employee has already checked in.
- Rings at most once a day.

### Voice announcements

When on, the phone speaks after each action:

| Action | What the phone says |
|---|---|
| Check in | "Checked in at 9:32 AM. Your location is now being shared with *company* until you check out." |
| Check in again | "Checked in again at 3:00 PM. Your location is now being shared…" |
| Check out | "Checked out. Location sharing has stopped. You worked 8 hours 10 minutes today." |
| Start break | "Lunch break started." |
| End break | "Break ended. Welcome back." |

The voice is in English (Indian English where the phone has it).

### Server reminder and owner alert

Every 10 minutes the server checks each company. Once a day, the first time any employee's **shift start + grace + 30 minutes** has passed:

- owners, admins and supervisors get **"N employee(s) have not checked in"** with up to 15 names (or "Everyone has checked in"), through the **Not checked in** notification rule (in-app and e-mail on by default). It goes out **once a day** on whichever channels are on, so turning in-app off and keeping e-mail gives one e-mail a day;
- each of those employees gets a push message "You have not checked in — Open ChefoTrack Field to mark your attendance."

Employees on leave, on a holiday or on a weekly off are not listed.

## Who can use it

- The switches are changed by users with *Manage settings* (`settings.manage`).
- The alarm and the voice work for every employee using ChefoTrack Field.

## Where to find it

- **Settings → Modules & features → Phone alerts**: **Voice on check-in and check-out**, **Missed check-in alarm** and **Ring this long after shift start**.
- **Settings → Notifications → Not checked in**: in-app and e-mail for the owner's alert.
- Employee: ChefoTrack Field → **Profile → Diagnostics → Missed check-in reminder**.

## Step by step

### Set the alarm (owner)

1. Go to **Settings → Modules & features**.
2. Under **Phone alerts**, switch on **Missed check-in alarm**.
3. In **Ring this long after shift start**, enter minutes (0–240; 0 rings right at shift start).
4. Switch **Voice on check-in and check-out** on or off.
5. Click **Save changes**. Phones pick up the change at their next refresh.

### Check the alarm on a phone (employee)

1. Open **Profile → Diagnostics**.
2. Under **Missed check-in reminder**, read **Turned on by company**, **Rings** (for example "15 min after 09:30") and **Last rang**.
3. Tap **Test reminder** to hear it now. The app shows when the next real reminder is due.

## Example

A courier company in Sambalpur runs the **Day shift** 09:00–18:00, grace 10 minutes, alarm 15 minutes.

- 09:15 — Ritesh has not checked in. His phone rings and speaks the reminder.
- 09:20 — he checks in. He is late by 20 minutes (09:00 + 10 grace = 09:10).
- 09:40 or soon after (09:00 + 10 + 30) — the owner gets "2 employee(s) have not checked in: Suresh, Lipsa", and Suresh and Lipsa get a push message.

## What happens next

The alarm is re-armed each time the app gets today's details from the server, after check-in and check-out, after the phone restarts and after the app is updated.

## Common mistakes

- **Expecting the alarm to the minute.** Android may delay it by a few minutes when the phone is idle (Doze).
- **Notifications blocked.** Without notification permission there is no reminder notification. Allow notifications in [Permissions](/docs/field-app/permissions).
- **Expecting the alarm to know about a holiday added today while the phone is offline.** The phone decides with the last details it received; offline it only knows the shift's working days.

## Troubleshooting

See [Missed check-in alarm not ringing](/docs/troubleshooting/missed-check-in-alarm-not-ringing).

## Frequently asked questions

### Can an employee turn the alarm off?

Not inside ChefoTrack. The company switch decides. The employee can mute the **Check-in reminders** notification channel in Android settings, but then they will miss it.

### Does the alarm need an exact-alarm permission?

No. It uses an ordinary Android alarm that is allowed to fire while the phone is idle.

### Why did the owner's list miss someone on the evening shift?

The owner's alert goes out once a day, the first time anyone is due. People whose shift had not started yet are not in that list.
