---
id: settings-notifications
title: "Notifications: rules, e-mail alerts and the notifications page"
slug: settings/notifications
category: settings
order: 90
description: "Choose which team events notify staff in the ChefoTrack portal and by e-mail, who receives them, and how to read and clear notifications from the bell and the Notifications page."
audience: [owner, admin, supervisor, accountant, manager]
module: notifications
permissions: [settings.manage, notifications.view]
status: available
keywords: [notifications, notification settings, email alerts, alerts, late alert, not checked in alert, zone exit alert, long break alert, leave request notification, tracking stopped alert, bell icon, mark all read, unread notifications, turn off emails]
related: [settings/overview, users-roles/supervisor-scope, users-roles/permissions-catalogue, settings/tracking-settings]
reviewed: 2026-12-27
---

ChefoTrack tells the right people when something happens in the team: a late check-in, a leave request, a phone that stopped sharing location. This article explains how to choose those alerts and how to read them.

## What it does

- **Settings → Notifications** has one row per event, with two switches: **In app** (the bell and Notifications page) and **E-mail**.
- The **bell** at the top of the portal shows your latest notifications; **View all notifications** opens the **Notifications** page.

## Who receives team alerts

For each event about an employee, ChefoTrack sends the alert to:

- the **owner**, always;
- every active **admin**, if the Admin role holds *Receive notifications* (`notifications.view`, on by default);
- the employee's **supervisors** — their direct supervisor and the supervisors of their zones — if the Supervisor role holds *Receive notifications* (on by default).

Accountants and managers do not receive team alerts. They get business notices, for example a payment waiting for confirmation.

A rule with both switches off sends nothing.

## Who can change the rules

Saving needs *Change company settings* (`settings.manage`), the owner by default. The rules apply to the whole company; there is no per-person choice in the portal.

## Where to find it

- Rules: **Sidebar → Company → Settings → Notifications**
- Your notifications: the **bell** in the top bar, or **View all notifications**

<!-- screenshot: /settings?tab=notifications | Notification rules table with In app and E-mail switches -->
![Screenshot of the Settings → Notifications page in the ChefoTrack Owner portal](/docs-assets/portal/settings-notifications.webp "Settings → Notifications — shown with an example company")

## Step by step: choose the alerts

1. Open **Settings → Notifications**.
2. For each event, turn **In app** and **E-mail** on or off.
3. Click **Save changes**. You see *Notification rules saved*.

## The events

| Event | When it fires | Default In app | Default E-mail |
|---|---|---|---|
| Check-in | An employee checks in | On | Off |
| Check-out | An employee checks out (also when ChefoTrack closes a day nobody checked out of) | On | Off |
| Late arrival | Check-in after the grace period | On | Off |
| Not checked in | Daily list of people who have not checked in | On | On |
| Zone entry | Someone enters a zone (when Work zones is on) | On | Off |
| Zone exit | Someone leaves a zone (when Work zones is on) | On | Off |
| Leave request | A new leave request is waiting | On | On |
| Correction request | An attendance correction is waiting | On | On |
| Location unavailable | Permission lost or GPS turned off | On | Off |
| Location stale | No updates for longer than the stale limit | On | Off |
| Task submitted | An employee sent proof for a task | On | Off |
| Task overdue | A task passed its deadline without being submitted | On | Off |
| Long break | A single break runs longer than the **Long break alert** time in Settings → Breaks; sent once per break | On | Off |

E-mails arrive with the subject *ChefoTrack: (title)* and a button to open ChefoTrack. They go only to recipients who have an e-mail address.

## The Notifications page

<!-- screenshot: /notifications | Notifications page with All and Unread filters and the Mark all read button -->
![Screenshot of the Notifications page in the ChefoTrack Owner portal](/docs-assets/portal/notifications.webp "Notifications — shown with an example company")

- **All** / **Unread (n)** — switch between every notification and unread ones.
- Unread notifications have a blue dot and bold title. Click one to open the related page (for example the leave request); it is marked as read.
- **Mark read** — mark one as read without opening it.
- **Mark all read** — clear every unread notification (also in the bell menu).
- 25 notifications per page. Notifications older than about 120 days are removed automatically.

## Example

A Bhubaneswar cable-TV company does not want an alert for every check-in of 80 technicians. The owner turns **Check-in** and **Check-out** **In app** off, keeps **Late arrival** and **Not checked in** on, and turns **E-mail** on for **Location unavailable**, so supervisors know by mail when a technician's GPS goes off during work.

## Common mistakes

- **Turning E-mail on for Check-in in a large team.** Everyone receiving alerts gets one e-mail per check-in.
- **Taking *Receive notifications* away from supervisors** (Settings → Role permissions) and wondering why they get no alerts.

## Frequently asked questions

### Can I choose different alerts for each supervisor?

No. The rules are company-wide; who receives them follows roles and supervision.

### Do employees see these notifications?

No. Employees get their own notices in ChefoTrack Field (for example when their leave is decided).

### Why did I get an alert about someone I do not supervise?

As owner or admin you receive alerts for every employee.
