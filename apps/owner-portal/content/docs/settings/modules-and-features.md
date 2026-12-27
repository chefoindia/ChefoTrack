---
id: settings-modules-features
title: "Modules & features: switch parts of ChefoTrack on or off"
slug: settings/modules-and-features
category: settings
order: 40
description: "The two ChefoTrack modules (Employee tracking and Quotation & Billing), their prices, the switches inside them, and what turning each one on or off does."
audience: [owner, admin]
module: settings
permissions: [settings.manage]
status: available
keywords: [modules, features, employee tracking module, two modules, 99 per employee, 299 per month, switch off employee tracking, only billing, enable module, disable feature, turn on tasks, turn on breaks, work zones on, leave requests off, quotation and billing, customers module, voice announcement, missed check-in alarm, check in again, re-check-in]
related: [modules/turn-modules-on-and-off, modules/available-modules, settings/overview, settings/task-settings]
reviewed: 2026-12-27
---

ChefoTrack has **two modules**, and each has one main switch at the top of its card:

| Module | Price | What it contains |
|---|---|---|
| **Employee tracking** | ₹99 per active employee a month | Check-in and check-out with time and place, live location, Live map and Location history, attendance register and reports, work zones, tasks with photo proof, leave requests, breaks, SOPs, the Employees page and the attendance dashboard |
| **Quotation & Billing** | ₹299 a month for the company | Customers, quotations with customer approval, work orders, GST invoices, payments and receipts, credit notes and refunds, financial reports and your own PDF designs |

Use one or both. You pay only for the modules that are on, charged by the day on your monthly ChefoTrack invoice. Turning a module off **hides** it; nothing you recorded is deleted.

## Who can use it

- Saving needs *Change company settings* (`settings.manage`), the owner by default.
- Switching a module **on** is owner-only, because it is charged monthly. Switching one off is open to anyone who can save settings.

## Where to find it

**Sidebar → Company → Settings → Modules & features**

<!-- screenshot: /settings?tab=features | Modules & features with the Employee tracking and Quotation & Billing module cards -->
![Screenshot of the Settings → Modules & features page in the ChefoTrack Owner portal](/docs-assets/portal/settings-features.webp "Settings → Modules & features — shown with an example company")

## Switching a module on

When a module is off and you switch it on, a window shows **what the module contains**, its **price** (and GST, if any) and how it is charged. Tick *I agree to pay…* and click **Switch on for …**, then **Save changes**. Nothing is charged without that agreement.

## Switching a module off

A window asks *Switch off Employee tracking?* (or *Switch off Quotation & Billing?*) and says what will be hidden. Click **Switch off**, then **Save changes**.

**Employee tracking off:**

- Employees cannot check in, and nothing is tracked. The ChefoTrack Field app says the company does not use ChefoTrack for attendance right now.
- The sidebar keeps only the business side: **Dashboard**, **Live map**, **Tasks**, **Employees**, **Attendance**, **Breaks**, **Leaves**, **Location history**, **Zones**, **Reports** and **SOPs** are hidden, and so are the **Shifts**, **Holidays**, **Attendance rules**, **Tracking**, **Tasks**, **Breaks** and **Leave quotas** settings tabs. Signing in opens **Business overview** instead of the dashboard.
- No missed check-in alerts are sent and nobody is marked absent.
- **Employees are not charged** for any day the module is off from start to end, so the day you switch it off still counts and charging stops from the next day. The **Billing** page says so.
- Attendance, routes and employees already saved are kept. The switches inside the module keep their values and apply again when you switch it back on.

**Quotation & Billing off:** quotations, work orders, invoices and payments are hidden, and the module is not charged from the next day. A **Customer list only (free)** switch appears, for keeping just your customer list.

## Inside Employee tracking

While **Employee tracking** is on, its card lists these switches under *Choose what your team uses*:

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

## Phone alerts (inside Employee tracking)

| Switch | Default | What it does |
|---|---|---|
| **Voice on check-in and check-out** | On | The phone speaks a short message, for example "Checked in. Your location is now being shared with (company) until you check out." |
| **Missed check-in alarm** | On | Rings on the employee's phone with a spoken reminder if they have not checked in by then. Quiet on weekly offs, holidays and approved leave. |
| **Ring this long after shift start** | 15 min | Shown when the alarm is on. 0 to 240 minutes; 0 rings right at shift start. |

## Inside Quotation & Billing

While **Quotation & Billing** is on, its card lists its sections under *Choose the sections you use*. The price is the same whichever sections you use. A section you switch off disappears from the sidebar and nothing new can be made in it; what you saved stays and still opens from a link, with a note that the section is off. The customer list and **Business overview** are always part of the module.

| Switch | Default | What it does |
|---|---|---|
| **Quotations** | On | Price offers with a link the customer opens to approve, and advances recorded against them. |
| **Work orders** | On | The job after a quotation is approved: who does it, when, extra work and actual quantities. Off: an approved quotation shows **Make invoice** instead of **Make work order**. |
| **Invoices** | On | GST invoices from a work order, a quotation or on their own, with payments recorded on them. |
| **Payments page** | On | One list of all money received, with receipts. Off: the page is hidden, but you can still record a payment on an invoice or an advance on a quotation. |
| **Credit notes & refunds** | On | Reduce an issued invoice and give money back. Needs **Invoices**: while Invoices is off, this switch is off too. |
| **Financial reports** | On | Sales, GST, money received and what customers owe, with CSV, Excel and PDF export. |

## Step by step

1. Open **Settings → Modules & features**.
2. Turn the switches on or off.
3. Click **Save changes** at the bottom. You see *Features saved*.

## Example

A Balasore pest-control firm does not use breaks or SOPs but wants tasks with photo proof. The owner turns **Tasks** on, leaves **Breaks** off, turns **SOPs** off and clicks **Save changes**. **Tasks** appears in the portal sidebar and in the app; **SOPs** disappears from both.

A Cuttack interior-design studio only sends quotations and invoices. The owner switches **Employee tracking** off and **Quotation & Billing** on. The sidebar shows only the Business pages and Company settings, and the monthly bill is ₹299 with no per-employee charge.

## What happens next

- Pages for switched-off features disappear from the sidebar.
- When an employee tries a switched-off feature from an old app screen, the server refuses with, for example, *Breaks are turned off by your company.*
- The change is recorded in the **Audit log** as `settings.features`.

## Frequently asked questions

### Do I lose my data if I switch a module off?

No. Switching off only hides it. When you switch it on again, everything is back.

### Is this the same as the "Choose your modules" screen after sign-up?

Yes. That screen saves the same switches. You can change them here at any time.
