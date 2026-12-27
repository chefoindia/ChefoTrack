---
id: field-app-history-profile
title: "History and Profile in ChefoTrack Field, and signing out"
slug: field-app/history-and-profile
category: field-app
order: 50
description: "The employee's History tab and attendance calendar, the Profile tab with personal and company details, changing the password, contacting support, and signing out safely."
audience: [employee, owner, admin, supervisor]
module: field-app
permissions: []
status: available
keywords: [my attendance, attendance history app, attendance calendar app, profile, change password, help and support, sign out, log out, logout, delete my account, employee ID]
related: [attendance/corrections, attendance/attendance-register-and-history, field-app/diagnostics, field-app/sign-in-and-activation, attendance/offline-attendance]
reviewed: 2026-12-27
---

The **History** and **Profile** tabs let employees review their own attendance and manage their account on the phone.

## History tab

- Choose the period: **Last 30 days** (default), **This month**, **Last month** or **Pick dates**.
- A summary shows **Worked in total** and how many days had each status.
- Each day shows the status, **Late** or **Left early** chips, check-in → check-out and worked time.
- Tap a day to see its details: **Check in** and **Check out** times and locations, the zone (when zones are used), check-ins again, **Worked**, **Breaks**, **Off duty**, **Overtime**, **Late by**, **Left early by**, **Shift**, **Flags**, and "Edited by Administrator" if an admin changed it.
- **Request correction** (top of the screen, and in a day's details) opens the correction form, when your company allows corrections. See [Attendance corrections](/docs/attendance/corrections).

The last 30 days are kept on the phone for offline viewing; other ranges need a connection.

<!-- screenshot: android:History | History tab with period chips, summary and the list of days -->

## Profile tab

| Section | What it shows |
|---|---|
| Header | Your name and company. |
| **Employee** | **Employee ID**, **E-mail**, **Mobile**, **Department**, **Designation**, **Supervisor**, **Shift**, and **Work zones** when zones are used. |
| **Attendance** calendar | A month grid with a coloured dot per day (Present, Late, Half day, Absent, On leave). Use the arrows to change month; tap a day for its details. |
| **Company** | **Name**, **Company code**, **Time zone**. |
| **This phone** | **Device**, **Android** version, **App version**, **Install ID**. |

Buttons: **Company SOPs** (when SOPs are on), **Change password**, **Help & support**, **Diagnostics**, **Permissions**, **Sign out**.

Details on the Employee card are set by your employer and cannot be edited in the app.

## Change password

1. **Profile → Change password**.
2. Enter **Current password**, **New password** (at least 8 characters, different from the current one) and **Confirm new password**.
3. Tap **Save new password**. "Password changed. Use the new password next time you sign in."

## Help & support

1. **Profile → Help & support** ("Goes to your company's admins and ChefoTech").
2. Write a **Subject** (at least 3 characters) and a **Message** (at least 5 characters).
3. Tap **Send message**. "Message sent. Your administrator will reply."

To ask for your account and data to be deleted, tick **Request deletion of my account and data** in the same form and tap **Send deletion request**: "Deletion request sent to your employer and ChefoTech. They will contact you."

## Sign out

1. **Profile → Sign out**.
2. Not checked in: confirm **Sign out?** ("Signing out removes your session from this phone. Your attendance stays saved on the server.").
3. Still checked in: the app warns **You are checked in — Signing out stops location sharing**. Tap **Check out & sign out** to end your day first.
4. The app uploads waiting location points ("Uploading location points…"). Keep the app open.
5. If some points could not be uploaded, **Location points not uploaded** appears. Tap **Try upload again**; **Sign out anyway** deletes them from the phone and leaves a gap in your route.

Signing out also cancels the missed check-in alarm on this phone.

## Example

Pooja checks her **History → This month** before salary day: 22 Present, 1 Half day, 1 Incomplete. She taps the Incomplete day, sees she forgot to check out and the day was closed automatically, and taps **Request correction** with her real check-out time.

## Frequently asked questions

### Can I edit my phone number or e-mail in the app?

No. Ask your employer to update it in the Owner portal.

### Does signing out check me out?

No. Choose **Check out & sign out** if you are still checked in.
