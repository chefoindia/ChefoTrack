---
id: getting-started-dashboard
title: "Understanding the dashboard"
slug: getting-started/dashboard
category: getting-started
order: 50
description: "What each number, card and map on the ChefoTrack Owner portal dashboard means, who sees it and where each tile leads."
audience: [owner, admin, supervisor]
module: getting-started
permissions: []
status: available
keywords: [dashboard, home page, overview, today at a glance, checked in count, not checked in, tracking live, needs your attention, live map card, recent activity, dashbord]
related: [getting-started/onboarding-checklist, subscription/pricing-and-free-trial, getting-started/install-the-field-app]
reviewed: 2026-12-27
---

The dashboard is the first page owners, admins and supervisors see after signing in. This article explains every part of it.

## What it does

It shows today's situation for your company at a glance: how many employees there are, how many have checked in, whose location is live, and what is waiting for your decision. The numbers refresh every minute.

## Who can use it

- **Company owner, admins and supervisors** see the dashboard (**Sidebar → Overview → Dashboard**).
- Accountants and managers do not have a dashboard; they start on **Business overview**.
- **Supervisors** see numbers for their own team only: employees they supervise directly, and employees in zones they supervise.
- Tiles become links only when you have the permission for the page behind them.

## Where to find it

**Sidebar → Overview → Dashboard**, or click the ChefoTrack logo.

<!-- screenshot: /dashboard | Full dashboard: greeting, five stat tiles, live map card and recent activity -->
![Screenshot of the Dashboard page in the ChefoTrack Owner portal](/docs-assets/portal/dashboard.webp "Dashboard — shown with an example company")

## The top of the page

- **Greeting**: *Good morning / afternoon / evening, (your first name)*, with today's date and your company time zone (for example *Monday, 27 December 2026 · Asia/Kolkata*).
- **Share employee app** (needs *Manage employees*, `employees.manage`): opens a dialog with a WhatsApp button, the download link and your company code. See [Install the ChefoTrack Field app](/docs/getting-started/install-the-field-app).
- **Billing chip** (owner and admins only): for example *Billing 12 active × ₹99 ≈ ₹1,188/month*, and **Free trial till (date)** while the trial runs. Click it to open **Billing**. The estimate includes Quotation & Billing when it is on, and GST if GST is charged.

## Today at a glance (five tiles)

| Tile | What it counts | Opens |
|---|---|---|
| **Employees** | **Active** employees (invited employees who have not set a password yet, and suspended ones, are not counted) | Employees |
| **Checked in** | Employees who have checked in today | Attendance |
| **Not checked in** | Employees with no check-in yet today | Attendance |
| **Tracking live** | Employees whose phone sent a recent location | Live map |
| **Needs your attention** | Pending leave requests + pending attendance corrections + interrupted tracking | Leaves |

## View more

Click **View more** to show two more rows. Click **Show less** to hide them.

| Tile | Meaning |
|---|---|
| **On break** | On a break right now (opens Breaks) |
| **Checked out** | Finished the day |
| **Late** | Checked in after the shift start plus grace period |
| **On leave** | On approved leave today |
| **Absent** | Marked absent today |
| **Delayed** | Location older than live (*Older than live*) |
| **Interrupted** | Tracking stopped because of permission, GPS or the app (*Permission / GPS / app*) |
| **Inside zone** / **Outside zone** | Only when Work zones is switched on |
| **Pending leaves** | Leave requests waiting for a decision |
| **Pending corrections** | Correction requests waiting (opens **Attendance → Correction requests**) |

## Live map card

If you have *View live map* (`tracking.view`), the left card is a small **Live map** with every located employee. Dots are coloured **Live**, **Delayed** or **Last known**. The card title shows, for example, *3 live now · 5 on the map*. Click **Full view** to open the full Live map.

If nobody has shared a location today, the map says *Nobody is sharing a location yet today.*

Without *View live map*, this card shows **Attendance — last 14 days**: a bar chart of Present, Late, Half day, On leave and Absent per day.

## Recent activity

The right card lists today's check-ins, check-outs and (with zones on) zone entries and exits, newest first, with the time. Late check-ins carry a **Late** badge. Before anything happens it says *Nothing yet today*.

## Example

At 10:15 AM the owner of a 12-person pest-control team in Cuttack sees: Employees 12, Checked in 9, Not checked in 3, Tracking live 8, Needs your attention 2. Under **View more**, Late shows 2 and Interrupted shows 1. Clicking **Live map → Full view** shows that one technician's tracking was interrupted because location permission was turned off.

## Common mistakes

- Expecting a supervisor to see the whole company. Supervisors see only their team.
- Reading **Tracking live** as "checked in". Someone can be checked in with tracking delayed or interrupted.
- Looking for the Inside zone / Outside zone tiles while Work zones is off. Switch it on under **Settings → Modules & features**.

## Frequently asked questions

### How often does the dashboard update?

It reloads its numbers every minute. The live map card also refreshes every minute.

### Why is the Billing chip missing?

It shows only to the owner and admins.

### Why do I not see the Share employee app button?

It needs the *Manage employees* permission (`employees.manage`).
