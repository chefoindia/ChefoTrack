---
id: settings-shifts-holidays
title: "Shifts and holidays in Settings"
slug: settings/shifts-and-holidays
category: settings
order: 30
description: "A summary of the Shifts and Holidays sections of ChefoTrack Settings: adding shifts, the default shift, overnight shifts, and the company holiday list."
audience: [owner, admin]
module: settings
permissions: [settings.manage]
status: available
keywords: [shift settings, add shift, default shift, night shift, overnight shift, grace period, working days, holidays, holiday list, public holiday, festival holiday, weekly off]
related: [shifts/manage-shifts, shifts/holidays-and-weekly-offs, settings/attendance-rules, settings/overview]
reviewed: 2026-12-27
---

A short guide to the **Shifts** and **Holidays** sections of Settings. For details see [Create, edit and assign shifts](/docs/shifts/manage-shifts) and [Holidays and weekly offs](/docs/shifts/holidays-and-weekly-offs).

## Who can use it

Everyone in the portal can read these sections. Saving needs *Change company settings* (`settings.manage`), the owner by default.

## Where to find it

**Sidebar → Company → Settings → Shifts** and **Settings → Holidays**

## Shifts

Shifts are the working hours used for late marks, early departures and the daily register. Employees without a shift of their own use the **default** shift. Every company starts with a **General shift**, which is the default.

<!-- screenshot: /settings?tab=shifts | Shifts list with the Default and Overnight badges and the Add shift button -->
![Screenshot of the Settings → Shifts page in the ChefoTrack Owner portal](/docs-assets/portal/settings-shifts.webp "Settings → Shifts — shown with an example company")

### Add or edit a shift

1. Click **Add shift** (or the pencil next to a shift).
2. Fill in the fields below.
3. Click **Save shift**. You see *Shift added* or *Shift saved*.

| Field | What to enter | Required | Notes |
|---|---|---|---|
| Name | For example *Morning shift* | Yes | Up to 60 characters |
| Starts | Start time | Yes | New shifts start at 09:30 |
| Ends | End time | Yes | Cannot equal the start. Earlier than the start = **overnight** shift that ends the next day; attendance counts on the day it starts |
| Grace period | Minutes before a check-in counts as late | Yes | 0 to 120, default 10 |
| Break allowance | Minutes | Yes | 0 to 480, default 60. Saved with the shift; the break limit the app checks is the company-wide **Daily break allowance** under Settings → Breaks |
| Working days | Click the days | Yes | At least one; default Monday to Saturday |
| Make this the default shift | Tick | — | Only one default; ticking moves the default here |

### Delete a shift

Click the bin and **Delete shift**. You cannot delete the default shift (*Make another shift the default before deleting this one.*) or a shift used by employees (*(n) employee(s) still use this shift. Move them first.*).

### Assign a shift to an employee

**Employees → (employee) → Edit → Shift**. Leave it on **Default shift** to follow the company default.

## Holidays

On a holiday, nobody is marked absent. You can list up to **100** dates.

1. Open **Settings → Holidays**.
2. Pick the date, type the **Holiday name** (up to 80 characters), and click **Add**. A date can be added once only.
3. Remove a holiday with the bin.
4. Click **Save changes**. You see *Holidays saved*.

> [!NOTE]
> Holidays are not saved until you click **Save changes**. You can add several and save once.

## Example

A Cuttack textile showroom works 10:00 to 20:00, Monday to Saturday, with 15 minutes' grace. The owner edits **General shift**: Starts 10:00, Ends 20:00, Grace period 15, working days Mon–Sat. For 2027 they add holidays such as *Makar Sankranti*, *Republic Day*, *Holi*, *Raja Parba* and *Durga Puja (Dashami)*.

## Frequently asked questions

### Where do I set the weekly off for employees without a shift rule?

In **Settings → Attendance rules → Weekly off days**. See [Attendance rules](/docs/settings/attendance-rules).

### Does a holiday stop the missed check-in alarm?

Yes. The missed check-in alarm stays quiet on weekly offs, holidays and approved leave.
