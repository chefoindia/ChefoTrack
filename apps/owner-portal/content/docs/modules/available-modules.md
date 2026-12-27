---
id: modules-available
title: "Available modules"
slug: modules/available-modules
category: modules
order: 10
description: "Every module and feature switch in ChefoTrack, what it does, whether it starts on or off, what is hidden when it is off, and how modules depend on each other."
audience: [owner, admin, supervisor, manager, accountant]
module: modules
permissions: [settings.manage]
status: available
keywords: [modules, features, feature list, add-ons, addon, enable feature, quotation and billing, customers module, tasks module, zones module, breaks, leave, sops, corrections, what is included]
related: [modules/turn-modules-on-and-off, subscription/pricing-and-free-trial, troubleshooting/module-not-visible, getting-started/what-is-chefotrack]
reviewed: 2026-12-27
---

ChefoTrack lets each company switch parts of the product on or off. This article lists every switch, what it controls and what happens when it is off.

## What it does

Modules decide what appears in the Owner portal sidebar and in the ChefoTrack Field app. A company that only wants attendance sees only attendance; a service business can add customers, quotations and invoices.

Turning a module **off only hides it**. Nothing is deleted. When you turn it on again, everything you saved earlier is back.

## Who can use it

- Everyone can see the switches under **Settings → Modules & features**.
- Changing them needs *Change company settings* (`settings.manage`). The owner always has it.
- Only the **company owner** can switch **on** Employee tracking or Quotation & Billing, because they are charged monthly.
- The **What will you use ChefoTrack for?** screen after sign-up is for the owner only.

## Where to find it

**Sidebar → Company → Settings → Modules & features** (in the **Rules** group).

<!-- screenshot: /settings?tab=features | Modules & features with the Business modules and Employee app features sections -->
![Screenshot of the Settings → Modules & features page in the ChefoTrack Owner portal](/docs-assets/portal/settings-features.webp "Settings → Modules & features — shown with an example company")

## The two modules

| Module | Price | Starts | When off |
|---|---|---|---|
| **Employee tracking** | ₹99 per active employee a month | On | Employees cannot check in and nothing is tracked. The employee pages (Dashboard, Live map, Tasks, Employees, Attendance, Breaks, Leaves, Location history, Zones, Reports, SOPs) and their settings tabs are hidden. Employees are not charged from the next day. Everything saved is kept. |
| **Quotation & Billing** | ₹299 a month | Off | The Business pages are hidden and the module is not charged from the next day. Everything saved is kept. |

Switching a module on shows what it contains and its price, and needs the owner's agreement. Switching one off asks for confirmation. The switches below sit inside these two modules.

## Business modules

| Module | Starts | What it does | When off |
|---|---|---|---|
| **Quotation & Billing** (₹299/month) | Off | Quotations with customer approval, work orders, GST invoices, payments and receipts, credit notes, refunds, financial reports and your own PDF designs | Business pages (Business overview, Quotations, Work orders, Invoices, Payments, Credit notes & refunds, Financial reports, Document designs, Billing settings) are hidden. New changes are refused with *Quotation & Billing is turned off for your company…* Charging stops that day. |
| **Customers** | Off | *Your customers with their service locations, contacts and GSTIN.* | The **Customers** page is hidden and changes are refused. Quotation & Billing is switched off too. |

Dependencies:

- Turning **Quotation & Billing on** turns **Customers on**.
- Turning **Customers off** turns **Quotation & Billing off**.
- Sending a work order to your team's phones needs **Tasks** on: otherwise *Tasks are turned off. Turn them on under Settings → Modules & features to send jobs to your team's phones.*

## Employee app features

These appear in **Settings → Modules & features → Employee app features**. *Turning one off hides it in the ChefoTrack Field app. Records already made stay in the portal, so you can still see them.*

| Switch | Starts | What it does | When off |
|---|---|---|---|
| **Live location tracking** | On | The phone shares the employee's location during duty: Live map, Location history, routes and kilometres | The phone shares nothing after check-in and the server saves no route. **Live map**, **Location history**, the **Tracking** settings tab and the tracking tiles on the dashboard are hidden. Check-in and check-out still record where they happened. Routes already saved stay and come back when you switch it on again. |
| **Attendance** | On | *The day-by-day attendance page in this portal.* | The **Attendance** page is hidden from the sidebar. *Check-in and reports keep working when it is off.* |
| **Work zones** | Off | Mark work sites on the map; inside/outside labels; enter/leave alerts; optional rule to check in only inside a zone | The **Zones** page, zone tiles on the dashboard and zone parts of the map are hidden. The "check in inside a zone" rule is not applied. |
| **Tasks** | Off | Assign work with a deadline; employees submit photo proof | The **Tasks** page is hidden and the app refuses task actions. |
| **Leave requests** | On | Employees ask for leave from the phone | *Off: the Leaves page is hidden too.* The app refuses leave requests. |
| **Breaks** | Off | Employees start and end breaks from the phone | *Off: the Breaks page is hidden too.* The app shows no break button. |
| **SOPs** | On | Employees open and follow your SOPs on the phone | *Off: the SOPs page is hidden too.* |
| **Attendance corrections** | On | Employees ask to fix a wrong check-in or check-out time | The app refuses new correction requests. |
| **Check in again after check-out** | On | After checking out, an employee can check in again the same day with a reason; you are notified; the time in between is not counted as worked | A second check-in the same day is refused with *You have already completed attendance for today.* |

When the app refuses an action because a feature is off, the employee sees, for example, *Leave requests are turned off by your company.*

## Phone alerts

| Switch | Starts | What it does |
|---|---|---|
| **Voice on check-in and check-out** | On | The phone speaks a short message, for example *"Checked in. Your location is now being shared with (company) until you check out."* |
| **Missed check-in alarm** | On | Rings on the employee's phone with a spoken reminder if they have not checked in. Stays quiet on weekly offs, holidays and approved leave. |
| **Ring this long after shift start** | 15 min | Shown when the alarm is on. 0–240 minutes; 0 rings right at shift start. |

## Not switchable

These are always on: **Dashboard**, **Live map**, **Employees**, **Location history**, **Reports**, **Team**, **Billing**, **Audit log**, **Settings**, and check-in/check-out with location sharing in the app. Which of them a person sees depends on their role and permissions.

## Example

A courier franchise in Bhubaneswar uses only attendance and live tracking. It leaves **Tasks**, **Work zones**, **Breaks**, **Customers** and **Quotation & Billing** off, and turns **SOPs** off too. Its sidebar shows Dashboard, Live map, Employees, Attendance, Leaves, Location history, Reports and the Company pages.

An AC service company in Cuttack turns on **Tasks**, **Work zones** and **Quotation & Billing** (₹299/month). Customers turns on with it.

## What happens next

See [Turn modules on and off](/docs/modules/turn-modules-on-and-off) for the steps, the paid-module consent and what is charged.

## Common mistakes

- Turning off **Attendance** expecting employees to stop checking in. It only hides the portal page.
- Turning off **Customers** without realising it also turns off **Quotation & Billing**.
- Expecting data to be deleted when a module is turned off. It is kept.

## Frequently asked questions

### Which modules cost extra?

Only **Quotation & Billing**: ₹299 a month for the whole company, charged by the day while it is on. Everything else is included in ₹99 per active employee per month.

### Is there a module for payroll or salary?

No. ChefoTrack has no payroll module. Reports can be exported for use in your payroll software.

### Can I switch a module on for only some employees?

No. Switches apply to the whole company.
