---
id: shifts-holidays-weekly-offs
title: "Holidays and weekly offs"
slug: shifts/holidays-and-weekly-offs
category: shifts
order: 30
description: "How to add company holidays, how weekly offs come from each shift's working days, and how both affect attendance, leave and reminders."
audience: [owner, admin, supervisor, employee]
module: shifts
permissions: [settings.manage]
status: available
keywords: [holiday list, public holiday, festival holiday, national holiday, weekly off, Sunday off, week off, rest day, non-working day, Rath Yatra holiday, Diwali holiday]
related: [shifts/manage-shifts, attendance/how-attendance-works, leaves/leave-types-and-balances, attendance/missed-check-in-alarm]
reviewed: 2026-12-27
---

Holidays and weekly offs are days nobody is expected to work. On those days ChefoTrack does not mark people absent, does not ring the missed check-in alarm, and does not count them as leave days.

## What it does

- **Holidays** are company-wide dates you list under **Settings → Holidays**. They apply to every employee.
- **Weekly offs** are the weekdays that are **not** ticked under **Working days** of the employee's shift. Different shifts can have different weekly offs.

On a holiday or weekly off with no check-in, the day shows **Holiday** or **Weekly off**. Employees can still check in if they work; see below.

## Who can use it

Changing holidays needs *Manage settings* (`settings.manage`). Everyone sees their effect.

## Where to find it

- **Sidebar → Company → Settings → Holidays**.
- **Sidebar → Company → Settings → Shifts** → edit a shift → **Working days**.

## Step by step

### Add holidays

1. Go to **Settings → Holidays**.
2. Choose the date and type the **Holiday name**, for example "Rath Yatra".
3. Click **Add**. Repeat for each holiday (up to 100 dates; one name per date).
4. Click **Save changes**. You see "Holidays saved".

To remove one, click the bin next to it and save.

<!-- screenshot: /settings?tab=holidays | Holidays list with date, name and the Add button -->
![Screenshot of the Settings → Holidays page in the ChefoTrack Owner portal](/docs-assets/portal/settings-holidays.webp "Settings → Holidays — shown with an example company")

### Set weekly offs

1. Go to **Settings → Shifts** and click the pencil on the shift.
2. Under **Working days**, untick the days off (for example **Sun**).
3. Click **Save shift**.

## How they affect ChefoTrack

| | Holiday | Weekly off |
|---|---|---|
| Status without a check-in | **Holiday** | **Weekly off** |
| Employee can check in | Yes ("Today is a holiday. You can still check in if you are working.") | Yes ("Today is your weekly off. You can still check in if you are working.") |
| Flag on a check-in | none | **Non-working day** |
| Missed check-in alarm | Silent | Silent |
| Owner's "not checked in" list | Not listed | Not listed |
| Counted in a leave request | No | No |

If an approved leave covers the date, **On leave** wins over Holiday and Weekly off.

## Example

An Odisha company lists 2027 holidays: 26 January Republic Day, 1 April Utkal Divas, 15 August Independence Day, and Rath Yatra. Its office shift runs Monday to Saturday.

Rina applies for casual leave from Wednesday 31 March to Monday 5 April 2027. The range is 6 dates; 1 April (Utkal Divas, a holiday) and 4 April (Sunday, weekly off) are not counted, so the leave costs 6 − 2 = **4 days**.

## Common mistakes

- **Using Weekly off days in Attendance rules.** That setting is only a fallback for a shift with no working days. Since every shift must have at least one working day, weekly offs always come from the shift. Change the shift's **Working days** instead.
- **Adding a holiday after the date.** Days already filled in as Absent are not changed. Fix them with [manual entry](/docs/attendance/manual-entry).
- **Expecting different holidays for different branches.** Holidays are company-wide.

## Frequently asked questions

### Is there an optional or restricted holiday type?

No. A holiday applies to everyone. For a personal festival, the employee applies for leave.

### Do employees see the holiday list in the app?

Not as a list. On a holiday the **Today** screen says "Holiday today".

### Is overtime different on a holiday?

No. Worked time and overtime are calculated the same way on every day.
