---
id: troubleshooting-module-not-visible
title: "A module or page is not visible in the sidebar"
slug: troubleshooting/module-not-visible
category: troubleshooting
order: 50
description: "Why a ChefoTrack page such as Tasks, Zones, Breaks, Customers or Invoices is missing from the sidebar or the app, and how to make it appear."
audience: [owner, admin, supervisor, manager, accountant]
module: modules
permissions: [settings.manage]
status: available
keywords: [menu missing, page missing, module not showing, tasks not visible, zones missing, breaks missing, invoices missing, quotation not visible, sidebar missing item, feature disabled, turned off by your company, no access, hidden menu]
related: [modules/available-modules, modules/turn-modules-on-and-off, troubleshooting/user-does-not-have-permission, users-roles/permissions-catalogue]
reviewed: 2026-12-27
---

## Problem

A page you expect (for example **Tasks**, **Zones**, **Breaks**, **Customers**, **Quotations** or **Billing**) is not in the sidebar, or an employee's app says a feature is turned off.

## Possible causes

A sidebar item shows only when **all three** of these allow it:

1. **The module is switched on** for the company (**Settings → Modules & features**).
2. **Your role** is allowed to see that page.
3. **Your permissions** include the one the page needs (**Settings → Role permissions**, set by the owner).

| Page | Module switch | Roles | Permission needed |
|---|---|---|---|
| Dashboard | — | Owner, admin, supervisor | — |
| Live map | — | All portal roles | *View live map* (`tracking.view`) |
| Tasks | Tasks | Owner, admin, supervisor | — |
| Employees | — | All portal roles | *View employees* (`employees.view`) |
| Attendance | Attendance | All portal roles | *View attendance* (`attendance.view`) |
| Breaks | Breaks | All portal roles | *View breaks* (`breaks.view`) |
| Leaves | Leave requests | All portal roles | *View leave* (`leaves.view`) |
| Business overview | Quotation & Billing | All portal roles | Any of invoices, quotations, payments or work orders *view* |
| Customers | Customers (or Quotation & Billing) | All portal roles | Any of `customers.view`, `quotations.view`, `invoices.view` |
| Quotations, Work orders, Invoices, Payments, Credit notes & refunds | Quotation & Billing | All portal roles | The matching *view* permission |
| Financial reports / Document designs / Billing settings | Quotation & Billing | All portal roles | `finance.reports` / `templates.manage` / `finance.settings` |
| Location history | — | All portal roles | *View location history* (`history.view`) |
| Zones | Work zones | All portal roles | *View zones* (`zones.view`) |
| Reports | — | All portal roles | *View reports* (`reports.view`) |
| Team, Billing, Audit log | — | Owner, admin | — |
| SOPs | SOPs | Owner, admin, supervisor | — |
| Settings | — | All portal roles | — (changing needs `settings.manage`) |

Other causes:

- The settings had not finished loading; pages behind a module switch stay hidden until then.
- In the app: the employee sees, for example, *Leave requests are turned off by your company.* because the owner switched the feature off.

## How to identify the issue

1. Open **Settings → Modules & features** and check whether the module's switch is on. (Anyone can view this page.)
2. Check your role: it is shown under your name at the top right.
3. Ask the owner to open **Settings → Role permissions** and check your role's permissions for that page.

## How to fix it

1. **Module off**: someone with *Change company settings* turns it on under **Settings → Modules & features** and clicks **Save changes**. Quotation & Billing can only be switched on by the owner, after accepting the ₹299/month charge.
2. **Role not allowed**: pages limited to certain roles (for example Team, Billing and Audit log for owner and admins) cannot be opened by other roles. Ask the owner to change your role from **Team** if appropriate.
3. **Permission missing**: the owner adds the permission to your role under **Settings → Role permissions** and saves. The change reaches you within about a minute; reload the page.
4. **Still loading**: reload the page.

## Expected result

The page appears in the sidebar in its section (Overview, People, Business, Places, Insights or Company), and the app offers the feature again.

## When to contact support

If the module is on, your role and permissions are correct, and the page is still missing after reloading and signing in again, contact ChefoTech: **+91 99381 79834** (phone/WhatsApp), +91 97777 05759, **chefoindia25@gmail.com**. Include your role and the page name.
