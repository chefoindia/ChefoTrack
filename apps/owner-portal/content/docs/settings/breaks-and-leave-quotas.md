---
id: settings-breaks-leave
title: "Break settings and leave quotas"
slug: settings/breaks-and-leave-quotas
category: settings
order: 80
description: "Settings → Breaks (daily allowance, long break alert, break types) and Settings → Leave quotas (yearly days for casual, sick, paid and unpaid leave)."
audience: [owner, admin]
module: settings
permissions: [settings.manage]
status: available
keywords: [break settings, break allowance, long break alert, break types, lunch break, tea break, leave quota, leave balance, annual leave, casual leave, sick leave, paid leave, unpaid leave, CL SL PL]
related: [attendance/breaks, leaves/leave-types-and-balances, settings/modules-and-features, settings/overview]
reviewed: 2026-12-27
---

A summary of the **Breaks** and **Leave quotas** sections of Settings. For details see [Breaks](/docs/attendance/breaks) and [Leave types, quotas and balances](/docs/leaves/leave-types-and-balances).

## Who can use it

Everyone in the portal can read these sections. Saving needs *Change company settings* (`settings.manage`), the owner by default.

## Where to find it

**Sidebar → Company → Settings → Breaks** and **Settings → Leave quotas**

> [!NOTE]
> Breaks are off by default and leave requests are on. Switch them under **Settings → Modules & features**. These settings matter only while the feature is on.

## Breaks

| Field | What it means | Allowed | Default |
|---|---|---|---|
| Daily break allowance | Breaks beyond this are flagged as over the allowance | 0–480 min | 60 |
| Long break alert | When a single break is still running past this, owners, admins and the employee's supervisors get one notification for that break (rule **Long break** in Settings → Notifications). The break is also highlighted in amber on the **Breaks** page | 1–480 min | 45 |
| Break types | What employees choose from in the app | 1 to 12 types, up to 30 characters each | lunch, tea, personal |

To add a break type, type it (for example *prayer*) and click **Add**. Remove one with the cross on its badge; at least one must stay. Click **Save changes**; you see *Break settings saved*.

## Leave quotas

Days per calendar year for each leave type. Approved and pending requests count against the balance.

| Field | Allowed | Default |
|---|---|---|
| Casual leave | 0–365 days (half days allowed) | 12 |
| Sick leave | 0–365 days | 12 |
| Paid leave | 0–365 days | 15 |
| Unpaid leave | 0–365 days | 0 |

Unpaid leave has no limit, whatever the number. The four leave types are fixed; you cannot add new ones. Click **Save changes**; you see *Leave quotas saved*.

## Example

A Jajpur garment shop gives 10 casual, 7 sick and 12 paid leave days a year. The owner sets those numbers and saves. An employee who has used 3 casual days and has 1 pending sees 10 − 3 − 1 = 6 casual days available on their Leaves tab.

## Frequently asked questions

### Can I give one employee a different quota?

No. Quotas are set for the whole company.

### Does ChefoTrack notify me when a break runs too long?

Yes. ChefoTrack checks running breaks every 2 minutes. When one passes the **Long break alert** time, owners, admins and the employee's supervisors get one notification, for example "Mamata Sahu has been on a break for 47 minutes", saying when it started and the limit. It uses the **Long break** rule under [Settings → Notifications](/docs/settings/notifications) (In app on, E-mail off by default). Separately, when an employee ends a break that takes the day's total over the **Daily break allowance**, ChefoTrack Field is told the day is over the allowance.
