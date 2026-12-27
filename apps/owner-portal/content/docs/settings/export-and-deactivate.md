---
id: settings-export-deactivate
title: "Export company data and deactivate the company"
slug: settings/export-and-deactivate
category: settings
order: 110
description: "How the company owner downloads a JSON export of company data, and how to deactivate the whole ChefoTrack company account."
audience: [owner]
module: settings
permissions: []
status: available
keywords: [export data, download data, backup, json export, deactivate company, close account, delete company, cancel chefotrack, stop using chefotrack]
related: [settings/data-retention, settings/overview, settings/account-and-security]
reviewed: 2026-12-27
---

**Export & deactivate** is the owner's section for taking a copy of company data and for closing the company account.

## Who can use it

Only the **company owner**. The section is not shown to anyone else.

## Where to find it

**Sidebar → Company → Settings → Export & deactivate**

## Export company data

1. Open **Settings → Export & deactivate**.
2. Under **Export company data**, click **Download export**.
3. A file named `chefotrack-(company code)-export.json` downloads. You see *Export downloaded*.

The file contains your company profile, settings, shifts, departments, designations, employees, zones, attendance, breaks, leave requests and zone entry/exit events. **Raw location points are not included**; export them per employee from **Location history**. Each export is recorded in the **Audit log** as `company.export`.

## Deactivate the company

> [!WARNING]
> Deactivating signs out every employee and staff member immediately. The apps stop working and tracking stops. You cannot undo it yourself; contact ChefoTech support to reactivate.

1. Download an export first if you want to keep a copy.
2. Under **Deactivate company**, click **Deactivate company**.
3. In **Deactivate the company?**, enter **Your password**.
4. Type `DEACTIVATE` in capital letters in the confirmation box.
5. Click **Deactivate**. You see *Company deactivated* and are signed out.

If the password is wrong you see *Password is incorrect.*

## What happens next

- Everyone is signed out; nobody can sign in to the portal or the app.
- Data is kept for the retention period.
- To have the data **deleted** rather than only deactivated, contact ChefoTech from the company's registered e-mail or phone: +91 99381 79834, +91 97777 05759, chefoindia25@gmail.com.

## Frequently asked questions

### Does deactivating stop billing?

Yes, after one final bill. The month you deactivate in is billed once, after it ends, for the days from the 1st up to and including the deactivation day (active employees and any paid module that was on, prorated by day; free-trial days are not charged). No later month is billed. See [Data retention, export, deactivation and account deletion](/docs/security-privacy/data-retention-export-and-deletion).

### Can an admin export data?

No. Export and deactivation are owner-only.
