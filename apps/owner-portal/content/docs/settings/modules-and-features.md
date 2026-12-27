---
id: settings-modules-features
title: "Modules & features: switch parts of ChefoTrack on or off"
slug: settings/modules-and-features
category: settings
order: 40
description: "Every switch in Settings → Modules & features: business modules, employee app features and phone alerts, their defaults, and what turning each one off does."
audience: [owner, admin]
module: settings
permissions: [settings.manage]
status: available
keywords: [modules, features, enable module, disable feature, turn on tasks, turn on breaks, work zones on, leave requests off, quotation and billing, customers module, voice announcement, missed check-in alarm, check in again, re-check-in]
related: [modules/turn-modules-on-and-off, modules/available-modules, settings/overview, settings/task-settings]
reviewed: 2026-12-27
---

Every company uses ChefoTrack differently. **Modules & features** lets you show only what you use. Turning something off **hides** it; nothing you recorded is deleted.

## Who can use it

- Saving needs *Change company settings* (`settings.manage`), the owner by default.
- Switching **Quotation & Billing** on is owner-only, because it is charged monthly.

## Where to find it

**Sidebar → Company → Settings → Modules & features**

<!-- screenshot: /settings?tab=features | Modules & features with the Business modules, Employee app features and Phone alerts sections -->
![Screenshot of the Settings → Modules & features page in the ChefoTrack Owner portal](/docs-assets/portal/settings-features.webp "Settings → Modules & features — shown with an example company")

## Business modules

| Switch | Default | What it does |
|---|---|---|
| **Quotation & Billing · ₹(price)/month** | Off | Quotations with customer approval, work orders, GST invoices, payments and receipts, credit notes, refunds, financial reports and your own PDF designs. A paid module: a flat monthly price for the company, added to your ChefoTrack invoice and charged by the day it is on. Switching it on also switches **Customers** on. |
| **Customers** | Off | Your customers with service locations, contacts and GSTIN. Quotation & Billing needs it, so switching Customers off switches Quotation & Billing off too. |

When you switch **Quotation & Billing** on for the first time, a window shows the price (and GST, if any) and asks you to agree before it is turned on. Nothing is charged without that agreement. Switching it off needs no confirmation.

## Employee app features

Turning one off hides it in ChefoTrack Field. Records already made stay in the portal.

| Switch | Default | What it does |
|---|---|---|
| **Live location tracking** | On | The phone shares the employee's location during duty: Live map, Location history, routes and kilometres. Off: nothing is shared or saved after check-in; **Live map**, **Location history**, the **Tracking** settings tab and the tracking tiles on the dashboard are hidden. Check-in and check-out still record where they happened. |
| **Attendance** | On | The day-by-day attendance page in the portal. Check-in and reports keep working when it is off. |
| **Work zones** | Off | Work sites on the map, inside/outside labels, zone entry/exit alerts, and the option to require check-in from inside a zone. Off: addresses only. |
| **Tasks** | Off | Assign work with a deadline; employees submit photo proof. Configure it under **Settings → Tasks**. |
| **Leave requests** | On | Employees ask for leave from their phone. Off: the Leaves page is hidden too. |
| **Breaks** | Off | Employees start and end breaks from their phone. Off: the Breaks page is hidden too. |
| **SOPs** | On | Employees open and follow your SOPs on their phone. Off: the SOPs page is hidden too. |
| **Attendance corrections** | On | Employees can ask to fix a wrong check-in or check-out time. |
| **Check in again after check-out** | On | After checking out, an employee can check in again the same day by giving a reason. You are notified with the reason; the time in between is not counted as worked. |

## Phone alerts

| Switch | Default | What it does |
|---|---|---|
| **Voice on check-in and check-out** | On | The phone speaks a short message, for example "Checked in. Your location is now being shared with (company) until you check out." |
| **Missed check-in alarm** | On | Rings on the employee's phone with a spoken reminder if they have not checked in by then. Quiet on weekly offs, holidays and approved leave. |
| **Ring this long after shift start** | 15 min | Shown when the alarm is on. 0 to 240 minutes; 0 rings right at shift start. |

## Step by step

1. Open **Settings → Modules & features**.
2. Turn the switches on or off.
3. Click **Save changes** at the bottom. You see *Features saved*.

## Example

A Balasore pest-control firm does not use breaks or SOPs but wants tasks with photo proof. The owner turns **Tasks** on, leaves **Breaks** off, turns **SOPs** off and clicks **Save changes**. **Tasks** appears in the portal sidebar and in the app; **SOPs** disappears from both.

## What happens next

- Pages for switched-off features disappear from the sidebar.
- When an employee tries a switched-off feature from an old app screen, the server refuses with, for example, *Breaks are turned off by your company.*
- The change is recorded in the **Audit log** as `settings.features`.

## Frequently asked questions

### Do I lose my data if I switch a module off?

No. Switching off only hides it. When you switch it on again, everything is back.

### Is this the same as the "Choose your modules" screen after sign-up?

Yes. That screen saves the same switches. You can change them here at any time.
