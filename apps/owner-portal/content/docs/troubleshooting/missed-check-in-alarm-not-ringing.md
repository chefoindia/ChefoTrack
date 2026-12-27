---
id: ts-alarm-not-ringing
title: "Missed check-in alarm is not ringing"
slug: troubleshooting/missed-check-in-alarm-not-ringing
category: troubleshooting
order: 50
description: "Why the missed check-in alarm in ChefoTrack Field stays silent or rings at the wrong time, and how to check and fix it."
audience: [employee, owner, admin]
module: attendance
permissions: []
status: available
keywords: [alarm not ringing, reminder not working, no check-in reminder, alarm late, reminder silent, voice not working, no sound reminder]
related: [attendance/missed-check-in-alarm, field-app/diagnostics, field-app/notifications, field-app/permissions, shifts/manage-shifts]
reviewed: 2026-12-27
---

## Problem

The employee did not check in, but the phone did not ring the missed check-in reminder, or it rang later than expected.

## Possible causes

1. **The alarm is off for the company** (**Settings → Modules & features → Missed check-in alarm**).
2. **The day is not a working day** of the employee's shift, is a holiday, or the employee is on approved leave. The alarm is meant to stay quiet then.
3. **It already rang today.** It rings at most once a day.
4. **The employee was already checked in**, or had checked in and out earlier that day.
5. **Notifications are blocked** for ChefoTrack Field, or the **Check-in reminders** channel is muted.
6. **The phone delayed it.** Android may delay the alarm by a few minutes while the phone is idle.
7. **The phone has old details.** The app sets the alarm from the last details it got from the server (shift start, working days, today's leave or holiday). After a shift change it updates when the app next refreshes.
8. **The employee is signed out.** Signing out cancels the alarm.
9. **Battery saver or a phone maker's app-killer** stopped the app.

## How to identify the issue

1. On the phone, open **Profile → Diagnostics → Missed check-in reminder**:
   - **Turned on by company**: should be "yes".
   - **Rings**: for example "15 min after 09:30". "no shift start" means no shift is known.
   - **Last rang**: today's date means it already rang.
2. Tap **Test reminder**. If you hear it, sound and notifications work; the message also shows when the next real reminder is due.
3. Check **Permissions & device → Notifications** and **Battery optimisation**.

## How to fix it

1. Owner: switch on **Missed check-in alarm** and set **Ring this long after shift start**; click **Save changes**.
2. Employee: open the app and pull down on **Today** so the phone gets the latest shift and settings.
3. Allow notifications (**Profile → Permissions**) and make sure the **Check-in reminders** channel is not muted in Android settings.
4. Set battery use to **Unrestricted**.
5. Keep the phone's volume for alarms up; the spoken reminder uses the alarm sound stream.
6. Stay signed in.

## Expected result

**Diagnostics** shows **Turned on by company: yes**, a **Rings** time, and **Test reminder** reports the next real reminder. On the next working day without a check-in the phone rings a few minutes after shift start plus the set minutes.

## When to contact support

If **Test reminder** rings but the real reminder never does on working days, send a screenshot of **Profile → Diagnostics** and the phone model to ChefoTech: phone/WhatsApp **+91 99381 79834** (or +91 97777 05759), e-mail **chefoindia25@gmail.com**.
