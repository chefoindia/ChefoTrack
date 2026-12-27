---
id: security-retention-export-deletion
title: "Data retention, export, deactivation and account deletion"
slug: security-privacy/data-retention-export-and-deletion
category: security-privacy
order: 40
description: "How long ChefoTrack keeps location history, how to change it, how the owner exports company data or deactivates the company, and how employees and owners ask for deletion."
audience: [owner, admin, employee]
module: security-privacy
permissions: [settings.manage]
status: available
keywords: [data retention, delete data, location history days, export data, download data, backup, deactivate company, close account, delete account, account deletion, privacy policy, terms of service, gdpr, remove my data, cancel subscription]
related: [security-privacy/privacy-and-location-consent, subscription/billing-page-and-invoices, security-privacy/security-best-practices, faq/general]
reviewed: 2026-12-27
---

This article explains how long ChefoTrack keeps data, how to export it, how to close a company and how to ask for an account to be deleted.

## What it does

- **Data retention**: raw location points older than the number of days you choose are deleted automatically. Default **90 days**.
- **Export company data**: the owner downloads a file with the company's records.
- **Deactivate company**: the owner closes the company; everyone is signed out and tracking stops.
- **Account deletion**: employees and owners can ask for their account and data to be deleted, as set out on https://track.chefo.in/delete-account.

## Who can use it

| Action | Who |
|---|---|
| See **Data retention** | Every portal user |
| Change **Data retention** | *Change company settings* (`settings.manage`); the owner always has it |
| **Export & deactivate** tab | Company owner only (other roles do not see this tab) |
| Remove an employee or staff member | Owner and admins (staff via **Team**; employees via **Employees** with *Manage employees*) |

## Where to find it

- **Settings → Data retention** (group **Data**).
- **Settings → Export & deactivate** (group **Data**, owner only).

## Step by step: change how long location history is kept

1. Open **Settings → Data retention**.
2. In **Keep location history for**, type the number of days (*Between 7 days and 10 years. Longer history costs nothing extra.*).
3. Click **Save changes**. You see *Retention saved*.

<!-- screenshot: /settings?tab=retention | Data retention section with "Keep location history for 90 days" -->
![Screenshot of the Settings → Data retention page in the ChefoTrack Owner portal](/docs-assets/portal/settings-retention.webp "Settings → Data retention — shown with an example company")

| Field | What to enter | Required | Notes |
|---|---|---|---|
| Keep location history for | Days, e.g. 90 | Yes | Whole number from 7 to 3650. Errors: *At least 7 days*, *At most 3650 days*. |

*Raw location points older than this are deleted automatically. Attendance, breaks, leaves and zone events are kept.* Deletion runs automatically in the background; shortening the period removes older points at the next run, and they cannot be brought back.

## Step by step: export company data

1. Open **Settings → Export & deactivate**.
2. Under **Export company data**, click **Download export**.
3. A file named like `chefotrack-KALQ7M-export.json` downloads. You see *Export downloaded*.

The JSON file contains the company profile, settings, shifts, departments, designations, employees, zones, attendance, breaks, leave requests and zone entry/exit events. *Location points are not included*; export them per employee from **Location history**. Every export is recorded in the **Audit log**.

## Step by step: deactivate the company

1. Export your data first (above).
2. Under **Deactivate company**, click **Deactivate company**.
3. In **Deactivate the company?** type **Your password**.
4. Type `DEACTIVATE` in capitals in the confirmation box.
5. Click **Deactivate**.

What happens: *Everyone is signed out, the apps stop working and tracking stops. Data is kept for the retention period. Contact support to reactivate.* Every employee and staff member is signed out immediately, and nobody in the company can sign in afterwards.

Billing: the month you deactivate in gets one final ChefoTrack bill, made after that month ends like every other bill. It charges your active employees (and any paid module that was on) for the days from the 1st up to and including the deactivation day, prorated by day; free-trial days are still not charged. Nothing after the deactivation day is counted, so no later month is billed. If ChefoTech reactivates the company, the days it was deactivated cost nothing.

## Account deletion

### Employees

Your account belongs to your employer's ChefoTrack company, so deletion goes through them. Use any of these:

- Ask your employer's ChefoTrack administrator to remove you. Removing or suspending you signs you out and stops tracking at once.
- In the app, open **Profile → Help & support** and send a deletion request.
- Contact ChefoTech with your name, company name and employee ID.

### Owners

- Export your data, then deactivate the company (steps above).
- To have the company's data **deleted**, not only deactivated, or if you cannot sign in, contact ChefoTech from the company's registered e-mail or phone.
- Admins and supervisors: ask the owner to remove your account from **Team**.

### What is deleted and what is kept

Per the account deletion page:

| Deleted (within 30 days of a confirmed request) | Kept |
|---|---|
| Profile: name, e-mail, mobile, photo, sign-in credentials and sessions | Attendance, leave and payroll-related records the employer must keep by law (in India usually up to 8 years) |
| All location history and device diagnostics | Audit log entries, up to 1 year |
| Push-notification tokens and app notifications | Backups, overwritten within 35 days |
| Uploaded files and photos for the account | |

## Privacy policy and terms

- **Privacy policy**: https://track.chefo.in/privacy — what is collected, why, who can see it, how long it is kept, security and your rights.
- **Terms of service**: https://track.chefo.in/terms — the service, accounts, the employer's responsibilities, acceptable use, fees, your data, availability, ending the service.
- **Delete your account**: https://track.chefo.in/delete-account.

Links to the privacy policy and terms are also at the bottom of the sign-in page.

## Example

A security agency in Bhubaneswar wants 1 year of route history for client disputes. The owner sets **Keep location history for** to `365`. A courier company that only needs a month sets `30`; location points older than 30 days are deleted at the next run, while attendance records stay.

## Common mistakes

- Shortening retention without exporting first. Deleted points cannot be recovered.
- Deactivating instead of removing one employee. Deactivation closes the whole company.
- Expecting the export to include location points. Export those from **Location history**.

## Frequently asked questions

### Does keeping history longer cost more?

No. *Longer history costs nothing extra.*

### Can I reactivate a deactivated company?

Yes, by contacting ChefoTech support (+91 99381 79834, chefoindia25@gmail.com). The portal has no reactivate button.

### How do I cancel my ChefoTrack subscription?

There is no contract to cancel. You are charged only for active employees. To stop completely, deactivate the company under **Settings → Export & deactivate**. You get one last bill for the days of that month up to the deactivation day, and none after it.
