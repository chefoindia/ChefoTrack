---
id: leaves-types-balances
title: "Leave types, quotas and balances"
slug: leaves/leave-types-and-balances
category: leaves
order: 10
description: "The four leave types in ChefoTrack, how owners set yearly quotas, how balances and leave days are counted, and how to switch leave requests on or off."
audience: [owner, admin, supervisor, employee]
module: leaves
permissions: [leaves.view, settings.manage]
status: available
keywords: [leave types, leave policy, leave quota, leave balance, casual leave, CL, sick leave, SL, paid leave, PL, earned leave, unpaid leave, LOP, loss of pay, half day leave, leave settings]
related: [leaves/apply-for-leave, leaves/approve-leave, shifts/holidays-and-weekly-offs, attendance/how-attendance-works, settings/modules-and-features]
reviewed: 2026-12-27
---

ChefoTrack has a simple leave system: four fixed leave types, a yearly quota for each, and balances that update as requests are made and decided. This article explains how it is set up and counted.

## What it does

- Employees request leave in ChefoTrack Field; owners, admins or supervisors approve or reject it in the portal.
- Each leave type has a **quota per calendar year**.
- The balance is worked out live: **available = quota − approved days − pending days** for that year.
- **Unpaid** leave has no limit.

## Leave types

| Type | Default quota per year | Balance check |
|---|---|---|
| Casual | 12 days | Yes |
| Sick | 12 days | Yes |
| Paid | 15 days | Yes |
| Unpaid | 0 (shown as no limit) | No, always allowed |

These four are the only types. Owners can change the **quotas** but cannot rename them, add new types (for example maternity or compensatory off) or remove them.

## Who can use it

- Quotas are changed by users with *Manage settings* (`settings.manage`).
- Balances are seen by employees in the app and by portal users with *View leave* (`leaves.view`).

## Before you start

Leave requests are **on** by default. They are controlled by **Settings → Modules & features → Employee app features → Leave requests**. When off, the **Leaves** tab disappears from the app, the **Leaves** page disappears from the portal, and new requests are refused with "Leave requests are turned off by your company." Existing records are kept.

## Where to find it

- **Quotas:** **Sidebar → Company → Settings → Leave quotas**.
- **An employee's balance:** **Sidebar → People → Leaves**, choose the employee in the filter; a **Leave balance** card appears. It also shows in the approve dialog.
- **Employee:** ChefoTrack Field → **Leaves** → **Balance**.

## Step by step

1. Go to **Settings → Leave quotas**.
2. Enter the days per year for **Casual leave**, **Sick leave**, **Paid leave** and **Unpaid leave** (0–365, half days allowed, for example 7.5).
3. Click **Save changes**. You see "Leave quotas saved".

<!-- screenshot: /settings?tab=leave | Leave quotas with Casual, Sick, Paid and Unpaid leave -->
![Screenshot of the Settings → Leave page in the ChefoTrack Owner portal](/docs-assets/portal/settings-leave.webp "Settings → Leave — shown with an example company")

## How leave days are counted

- Only the employee's **working days** count: days that are not weekly offs of their shift and not company holidays.
- A **half day** leave is one date and counts **0.5**.
- A request that falls entirely on weekly offs or holidays is refused: "These dates are all weekly offs or holidays."
- One request can cover at most 60 calendar days.
- The whole request is counted in the calendar year of its **start** date.

**Example:** Office shift Monday to Saturday. A sick leave from Friday 8 January to Tuesday 12 January 2027 covers 5 dates. Sunday 10 January is a weekly off, so the leave costs **4 days**.

## How the balance is worked out

For each type, in the current calendar year:

`available = quota − approved days − pending days`

Pending requests are held against the balance so an employee cannot over-book while waiting.

**Example:** Casual quota 12. Approved so far: 5 days. Pending: 2 days.
Available = 12 − 5 − 2 = **5 days**. A new request for 6 casual days is refused: "Only 5 day(s) of casual leave are available."

Rejected and cancelled requests give the days back.

## What happens on the attendance side

- An approved **full-day** leave marks each date of the request as **On leave** in the attendance register, unless the employee actually checked in that day (a worked day is kept). Every date in the range is marked, including any weekly off or holiday inside it.
- On a full-day leave date the employee cannot check in ("You are on approved leave today."), and the missed check-in alarm stays quiet.
- A **half-day** leave does not change the attendance record and does not block check-in.

## Common mistakes

- **Expecting carry-forward.** Balances restart each calendar year from the quota. Unused leave is not carried forward, and there is no monthly accrual.
- **Setting a quota to 0 to "disable" a type.** That refuses every request of that type with an insufficient balance message; it does not hide the type.
- **Expecting different quotas per employee.** Quotas are company-wide.

## Frequently asked questions

### Can I add a leave type such as Maternity or Comp-off?

No. The four types are fixed. Use **Paid** or **Unpaid** with a clear reason.

### Does ChefoTrack calculate salary deduction for unpaid leave?

No. ChefoTrack records the leave; pay is calculated outside ChefoTrack.

### Can an owner give extra leave to one person?

No. There is no per-person adjustment. Quotas apply to everyone.
