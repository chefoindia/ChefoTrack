---
id: attendance-breaks
title: "Breaks: lunch, tea and personal breaks"
slug: attendance/breaks
category: attendance
order: 40
description: "How employees start and end breaks in ChefoTrack Field, how break time is subtracted, and how owners set break types, the daily allowance and the long-break alert."
audience: [owner, admin, supervisor, employee]
module: attendance
permissions: [breaks.view, settings.manage]
status: available
keywords: [break, lunch break, tea break, personal break, break time, break allowance, long break, on break now, prayer break, break management]
related: [attendance/working-hours-calculation, attendance/check-in-check-out, field-app/today-screen, settings/modules-and-features]
reviewed: 2026-12-27
---

Breaks let an employee pause the working day without checking out. Break minutes are subtracted from worked time. This article covers switching breaks on, taking a break in the app, and reviewing breaks in the portal.

## What it does

- While checked in, the employee taps **Start break**, chooses a break type and later taps **End break**.
- Every break is stored with its type, start, end, length and (when available) the location at start and end.
- Break minutes are subtracted from the day's worked time. See [How working hours are calculated](/docs/attendance/working-hours-calculation).
- The portal's **Breaks** page lists breaks by date and shows who is **on break now**.

## Who can use it

- **Employees** take breaks in ChefoTrack Field, only while checked in.
- **Owners, admins and supervisors** with *View breaks* (`breaks.view`) see the **Breaks** page. Supervisors see their own people.
- Break settings are changed by users with *Manage settings* (`settings.manage`).

## Before you start

Breaks are **off** for a new company. Switch them on under **Settings → Modules & features → Employee app features → Breaks**. Until then the **Start break** button does not appear in the app and the **Breaks** page is hidden.

## Where to find it

- **Settings:** **Sidebar → Company → Settings → Breaks**.
- **Breaks page:** **Sidebar → People → Breaks**.
- **Employee:** ChefoTrack Field → **Today** → **Start break** / **End break**.

## Step by step

### Set up breaks (owner)

1. Go to **Settings → Modules & features** and switch on **Breaks**. Save.
2. Go to **Settings → Breaks**.
3. Set **Daily break allowance** (minutes).
4. Set **Long break alert** (minutes).
5. Under **Break types**, remove types you do not use and add your own (type a name such as "prayer" and tap **Add**).
6. Click **Save changes**.

### Take a break (employee)

1. On the **Today** tab, while checked in, tap **Start break**.
2. In **Start a break**, choose the **Break type** and tap **Start break**.
3. The Today card shows "On a break" and the worked-time clock pauses ("worked so far · paused for your break").
4. When you are back, tap **End break**.

<!-- screenshot: android:Today | Start a break sheet with Lunch, Tea and Personal -->

## Fields explained

| Field | What to enter | Required | Notes |
|---|---|---|---|
| Daily break allowance | 0–480 minutes | Yes | Default 60. When a break ends and the day's breaks add up to more than this, the app shows "Your breaks today are over the allowed time." Nothing is blocked. |
| Long break alert | 1–480 minutes | Yes | Default 45. When a single break is still running past this time, owners, admins and the employee's supervisors get one notification for that break (see below). On the **Breaks** page, a break longer than this is also highlighted in amber with "over 45 min". |
| Break types | Up to 12 names, at least 1 | Yes | Defaults: lunch, tea, personal. Names are saved in lower case. |

### Long break notification

ChefoTrack checks running breaks every 2 minutes. Once a break passes the **Long break alert** time, it sends **one** notification for that break, titled for example "Mamata Sahu has been on a break for 47 minutes". The message says when the break started and what the limit is. It goes through the **Long break** rule in **Settings → Notifications** (In app on, E-mail off by default). See [Notification settings](/docs/settings/notifications).

Another setting affects breaks: **Settings → Tracking → Track during breaks** (on by default). When off, location is not recorded during a break and the app says "Location sharing pauses during breaks."

## Example

A facility-management firm in Rourkela allows 45 minutes of breaks. Mamata Sahu checks in at 09:00, takes **Lunch** 13:00–13:40 and **Tea** 16:30–16:45 and checks out at 18:00.

- Breaks: 40 + 15 = 55 min. After the tea break the app warns that breaks are over the allowed time (55 > 45).
- Worked: 9h (540 min) − 55 = **485 min (8h 5m)**.

## What happens next

- The owner portal shows the employee as **On break** in the Daily register and on the live map as soon as the break starts.
- The day's record lists every break in the day sheet (type, start–end, minutes).
- **Reports → Breaks** gives a downloadable list (Date, Emp ID, Name, Type, Start, End, Minutes).
- If the employee checks out while on a break, the break ends at the check-out time.

## Common mistakes

- **Forgetting to end the break.** The clock stays paused and all that time counts as break until **End break** or check-out.
- **Looking for a break limit on the shift.** Shifts have no break setting; the limit is **Settings → Breaks → Daily break allowance**, company-wide.
- **Turning off the Long break rule in Notifications.** Then no long-break notification is sent; the Breaks page still highlights the break.

## Troubleshooting

- **No Start break button:** Breaks is switched off, or there are no break types. The app also hides the button when the employee is not checked in.
- **"Check in before starting a break."** The employee is not checked in.
- **"You are already on a break."** Only one break can run at a time; end the current one first.

## Frequently asked questions

### Can an employee take more than one break a day?

Yes. Each break is recorded separately and all of them are added up.

### Can an owner edit a break?

No. Breaks cannot be edited in the portal. An admin can change the day's check-in and check-out with [manual entry](/docs/attendance/manual-entry); break records stay as they were.

### What happens if breaks are switched off while someone is on a break?

The employee can still end the break that is running. New breaks cannot be started.
