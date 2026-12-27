---
id: settings-data-retention
title: "Data retention: how long location history is kept"
slug: settings/data-retention
category: settings
order: 100
description: "Set how many days ChefoTrack keeps raw location points, what is deleted automatically and what is always kept."
audience: [owner, admin]
module: settings
permissions: [settings.manage]
status: available
keywords: [data retention, location history retention, delete old locations, keep location data, how long data stored, privacy, purge, gps history days]
related: [settings/tracking-settings, settings/export-and-deactivate, settings/overview]
reviewed: 2026-12-27
---

**Data retention** decides how long ChefoTrack keeps the raw location points recorded by employees' phones.

## What it does

- Raw location points older than the number of days you set are **deleted automatically**. ChefoTrack checks every 6 hours.
- **Attendance, breaks, leave and zone events are kept**; only the raw points are removed.
- Once deleted, the routes for those days can no longer be drawn in **Location history**.

## Who can use it

Everyone in the portal can read it. Saving needs *Change company settings* (`settings.manage`), the owner by default.

## Where to find it

**Sidebar → Company → Settings → Data retention**

## Step by step

1. Open **Settings → Data retention**.
2. Enter **Keep location history for** in days.
3. Click **Save changes**. You see *Retention saved*.

## Fields explained

| Field | What to enter | Allowed | Default |
|---|---|---|---|
| Keep location history for | Number of days | 7 to 3650 (10 years), whole days | 90 |

Longer history costs nothing extra.

## Example

A Paradip logistics company must show routes to clients for up to six months. The owner sets **Keep location history for** to 180. A point recorded on 1 January is deleted around 30 June; the attendance for 1 January stays.

## Common mistakes

- **Lowering the number to "test" it.** Points older than the new limit are deleted at the next check (within 6 hours) and cannot be brought back. Export routes you need first.

## Frequently asked questions

### Is the company data export affected?

The company export never includes raw location points. Export routes per employee from **Location history** if you need them.

### Are notifications or the audit log affected?

No. This setting is only about location points. Notifications are removed after about 120 days on their own.
