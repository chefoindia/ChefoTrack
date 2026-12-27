---
id: field-app-permissions
title: "Permissions ChefoTrack Field asks for, and why"
slug: field-app/permissions
category: field-app
order: 30
description: "Each Android permission and phone setting ChefoTrack Field needs (notifications, precise location, allow all the time, unrestricted battery, GPS on), why, and how to fix it."
audience: [employee, owner, admin, supervisor]
module: field-app
permissions: []
status: available
keywords: [app permissions, location permission, allow all the time, background location, precise location, battery optimisation, battery optimization, unrestricted battery, notification permission, GPS on, set up your phone]
related: [field-app/overview, field-app/diagnostics, attendance/check-in-check-out, troubleshooting/employee-cannot-check-in, troubleshooting/attendance-not-synchronising]
reviewed: 2026-12-27
---

ChefoTrack Field needs a few Android permissions to record attendance and share location during working hours. The **Set up your phone** walkthrough asks for each one, says why, and shows **Done** or **Needs attention**.

## Where to find it

- Shown automatically after the first sign-in.
- Later: **Profile → Permissions**, or **Profile → Diagnostics → Open permissions walkthrough**.
- The **Today** screen also shows a banner such as "Before you check in: location is not allowed all the time" with a **Fix** button.

## The steps

| # | Step | Why it is needed | Required? |
|---|---|---|---|
| 1 | **Notifications** | So you can always see when your location is being shared, and get check-in reminders and leave decisions. | Strongly recommended; without it there is no reminder notification. |
| 2 | **Precise location** | Check-in checks that you are inside your work zone; approximate location can be off by kilometres. | Location is required to check in. Precise is needed for accurate check-ins. |
| 3 | **Allow all the time** | Lets location sharing continue while the screen is off or you use other apps, still only while you are checked in and always with a visible notification. | Strongly recommended. Without it the app asks "Allow location all the time?" before each check-in. |
| 4 | **Battery: unrestricted** | Some phones stop background apps to save battery, which would interrupt sharing during your shift. | Recommended, not required. |
| 5 | **Location (GPS) on** | Turn on Location in quick settings while you work. | Required to check in. |

<!-- screenshot: android:Permissions | Set up your phone walkthrough with the five steps -->

## Step by step

1. Open **Profile → Permissions**.
2. **Notifications:** tap **Allow notifications** and choose **Allow**.
3. **Precise location:** tap **Allow location**. Choose **While using the app** and keep **Precise** on. If only approximate is allowed, the step says "Only approximate location is allowed. Turn on "Use precise location"." Tap **Open location permission** to change it.
4. **Allow all the time:** tap **Choose "Allow all the time"**. Android opens the app's location page; choose **Allow all the time**. If it does not open, tap **Open app settings instead**.
5. **Battery: unrestricted:** tap **Open battery settings**, then **App battery usage** (or **Battery**) and choose **Unrestricted**.
6. **Location (GPS) on:** tap **Open location settings** and switch Location on.
7. Tap **Continue** (or **Done**).

## What the app shows when something is wrong

| Banner title | Fix |
|---|---|
| "Location permission is off" | Settings → Permissions → Location → **Allow all the time** with Precise location on. |
| "Only approximate location is allowed" | Turn on **Use precise location**. |
| "Location is not allowed all the time" | Choose **Allow all the time**. |
| "Location (GPS) is turned off" | Turn on Location from the quick settings panel. |
| "Notifications are off" | Allow notifications. |
| "Battery optimisation may pause sharing" | Set battery use to **Unrestricted**. |
| "Location sharing is not running" | Open the app and tap **Resume location sharing**. |
| "A mock (fake) location app was detected" | Turn off mock location apps in Developer options. Mock locations are reported to your employer. |

While checked in, a blocking problem shows as "Location sharing is interrupted: …" and the employer sees tracking as interrupted.

## Example

Smruti's Redmi phone keeps stopping location sharing at lunch. **Profile → Diagnostics** shows "Battery optimisation: on (may pause)". She opens **Permissions**, taps **Open battery settings**, chooses **Unrestricted**, and the problem stops.

## Common mistakes

- **Choosing "Only this time".** The permission is lost when the app closes.
- **Turning off location to stop tracking.** The employer is told it was interrupted. To stop sharing, check out.

## Frequently asked questions

### Does ChefoTrack use the camera or microphone?

ChefoTrack Field does not ask for a camera or microphone permission. When you take a proof photo for a task, the phone's own camera app opens to take it. The microphone is never used.

### Can I deny "Allow all the time"?

Yes. You can tap **Check in anyway**, but Android may stop sharing when the screen is off and your employer will see tracking as interrupted.
