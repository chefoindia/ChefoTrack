---
id: field-app-overview
title: "ChefoTrack Field: the employee Android app"
slug: field-app/overview
category: field-app
order: 10
description: "What the ChefoTrack Field app does, which phones it runs on, how an employee joins their company, the tabs and screens, language, and how to update it."
audience: [employee, owner, admin, supervisor]
module: field-app
permissions: []
status: available
keywords: [employee app, field app, android app, chefotrack field, mobile app, staff app, attendance app, download app, install app, update app, app language, play store]
related: [field-app/sign-in-and-activation, field-app/permissions, field-app/today-screen, field-app/history-and-profile, attendance/check-in-check-out, leaves/apply-for-leave]
reviewed: 2026-12-27
---

**ChefoTrack Field** is the Android app employees use to check in and out, take breaks, apply for leave, see their attendance, complete tasks and read company SOPs. Owners, admins and supervisors do not use it; they use the ChefoTrack Owner portal in a browser.

## What it does

- **Check in / Check out** with the phone's location, timed by the server clock.
- **Shares location only while checked in**, with a notification visible the whole time.
- **Breaks**, **check in again** after a check-out, and **attendance corrections**, when the company turns them on.
- **Leave requests** with balances.
- **Tasks** with photo proof and **SOPs** to read and acknowledge, when the company uses them.
- **Missed check-in alarm** and spoken confirmations.

## Who can use it

Employees added by their company in the owner portal. The app refuses portal-only accounts: "Owners, admins and supervisors use the ChefoTrack Owner portal in a browser."

## Before you start

- An Android phone running **Android 8.0 or newer**, with GPS and mobile data or Wi-Fi.
- The employee has been added by the employer and has received an invitation link (WhatsApp, SMS or e-mail), or a company code, employee ID and password.
- Install the app from Google Play. See [Install ChefoTrack Field](/docs/getting-started/install-the-field-app).

## How an employee joins a company

There is no "search for a company" or self-registration in the app. An employee belongs to the company that added them:

```flow
Employer adds employee in the Owner portal -> Employee gets invitation link -> Employee opens link, sets password -> Reads location tracking notice -> Allows permissions -> Today screen
```

Details: [Sign in and activate your account](/docs/field-app/sign-in-and-activation).

## The screens

The bottom bar has these tabs:

| Tab | What is on it |
|---|---|
| **Today** | Map, today's attendance card, **Check in** / **Check out**, breaks, tasks card. See [The Today screen](/docs/field-app/today-screen). |
| **History** | Past days, totals, **Request correction**. |
| **Tasks** | Appears once the company uses Tasks and has given you at least one task. |
| **Leaves** | Balance, requests, **Apply**. Hidden when the company turns leave off. |
| **Profile** | Your details, attendance calendar, company, phone, **Company SOPs**, **Change password**, **Help & support**, **Diagnostics**, **Permissions**, **Sign out**. |

The bell icon at the top opens **Notifications**, with a count of unread items.

<!-- screenshot: android:Today | Bottom bar with Today, History, Tasks, Leaves and Profile tabs -->

## Tasks and SOPs in the app

- **Tasks:** the **Today** screen shows your open tasks; the **Tasks** tab lists them. Open a task to see details and submit photo proof. See [Tasks](/docs/tasks/understanding-tasks).
- **SOPs:** **Profile → Company SOPs** lists your company's procedures; open one and tap **I have read and understood this** where acknowledgement is asked. See [SOPs](/docs/sops/sop-acknowledgements).

## Language

The app is in **English** only. Voice announcements use English (Indian English when the phone has it). Other languages are not available.

## Updating the app

Update ChefoTrack Field from Google Play like any other app. The app does not prompt for updates itself. After an update the missed check-in alarm and location sharing (if you were checked in) are set up again automatically. Your app version is shown in **Profile → This phone → App version**.

## Example

Ramesh joins a home-appliance service company in Bhubaneswar. The office adds him in the Owner portal and sends the invitation on WhatsApp. He installs ChefoTrack Field, taps the link, chooses a password, accepts the tracking notice, allows location "all the time", and lands on **Today**. At 09:30 he taps **Check in**.

## Common mistakes

- **Installing on a phone shared with someone else.** Sign out before handing the phone over; otherwise location could be shared under the wrong name.
- **Restricting battery use.** Some phones stop background apps; set battery to **Unrestricted**.
- **Owners trying to sign in to the app.** Use the Owner portal in a browser.

## Frequently asked questions

### Is there an iPhone app?

No. ChefoTrack Field is for Android only.

### Can one employee use two phones?

They can sign in on another phone; each phone appears under **Devices** on the employee's profile in the portal. Use one phone for work: a second phone that is opened while the employee is checked in also starts sharing its location.

### Does the app track me after work?

No. Location is shared only from check-in to check-out.
