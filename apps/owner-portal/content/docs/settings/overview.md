---
id: settings-overview
title: "Settings: overview of every section"
slug: settings/overview
category: settings
order: 10
description: "A map of the ChefoTrack Owner portal Settings page: every section, what it controls, who can change it, and where to read more."
audience: [owner, admin, supervisor, manager, accountant]
module: settings
permissions: [settings.manage]
status: available
keywords: [settings, company settings, configuration, preferences, admin settings, setup, rules, settings page, where is setting, change settings]
related: [settings/company-profile, settings/attendance-rules, settings/notifications, users-roles/permissions-catalogue, settings/data-retention]
reviewed: 2026-12-27
---

The **Settings** page holds your company's profile, the rules ChefoTrack uses for attendance and tracking, and your own account. This article lists every section and where to read more.

## Who can use it

- Everyone who signs in to the Owner portal can **open** Settings and read the company sections.
- **Saving** changes needs *Change company settings* (`settings.manage`). By default only the owner has it. Others see: *You can view these settings. Changing them needs the "Change company settings" permission.*
- **Role permissions** can be changed only by the owner.
- **Export & deactivate** is shown only to the owner.
- **Account & security** and **Support** are personal: everyone uses them for their own account.

## Where to find it

**Sidebar → Company → Settings**. On a computer the sections are listed on the left in four groups. On a phone, pick a section from the drop-down at the top.

<!-- screenshot: /settings | Settings page with the section list on the left showing the Company, Rules, Data and You groups -->
![Screenshot of the Settings page in the ChefoTrack Owner portal](/docs-assets/portal/settings.webp "Settings — shown with an example company")

## All sections

| Group | Section | What it controls | Read more |
|---|---|---|---|
| Company | **Company profile** | Company name, phone, industry, time zone, address, logo; shows your company code | [Company profile, departments and designations](/docs/settings/company-profile) |
| Company | **Shifts** | Working hours, grace period, break allowance, working days, default shift | [Shifts and holidays](/docs/settings/shifts-and-holidays) |
| Company | **Departments & designations** | The lists used on employee records | [Company profile, departments and designations](/docs/settings/company-profile#departments-and-designations) |
| Company | **Holidays** | Company holidays (up to 100 dates) | [Shifts and holidays](/docs/settings/shifts-and-holidays#holidays) |
| Rules | **Modules & features** | Which modules and app features your company uses; phone alerts | [Modules & features](/docs/settings/modules-and-features) |
| Rules | **Attendance rules** | Late, early departure, half day, full day, overtime, locking, location rules | [Attendance rules](/docs/settings/attendance-rules) |
| Rules | **Tracking** | How often phones record location; when tracking counts as stale | [Tracking settings](/docs/settings/tracking-settings) |
| Rules | **Tasks** | Task form, proof photos, review and reminders | [Task settings](/docs/settings/task-settings) |
| Rules | **Breaks** | Daily break allowance, long-break alert, break types | [Breaks and leave quotas](/docs/settings/breaks-and-leave-quotas) |
| Rules | **Leave quotas** | Yearly days for casual, sick, paid and unpaid leave | [Breaks and leave quotas](/docs/settings/breaks-and-leave-quotas#leave-quotas) |
| Rules | **Notifications** | Which events notify staff, in the app and by e-mail | [Notifications](/docs/settings/notifications) |
| Rules | **Role permissions** | What admins, supervisors, accountants and managers may do | [Permissions catalogue](/docs/users-roles/permissions-catalogue) |
| Data | **Data retention** | How long raw location points are kept | [Data retention](/docs/settings/data-retention) |
| Data | **Export & deactivate** | Download company data; deactivate the company (owner only) | [Export data and deactivate the company](/docs/settings/export-and-deactivate) |
| You | **Account & security** | Your password and signed-in sessions | [Account & security](/docs/settings/account-and-security) |
| You | **Support** | Message ChefoTech support and see replies | [Account & security](/docs/settings/account-and-security#support) |

Two related pages sit outside Settings in the sidebar: **Audit log** ([Audit log](/docs/settings/audit-log)) and the notification bell ([Notifications](/docs/settings/notifications#the-notifications-page)).

## How saving works

Most sections have a bar at the bottom with **Discard** and **Save changes**. *Unsaved changes* appears while you have edits that are not saved. **Shifts**, **Departments & designations** save each item as you add, edit or delete it. Every saved change is recorded in the **Audit log** (for example `settings.attendance`).

## Frequently asked questions

### I changed a setting but the employee's phone still behaves the old way. Why?

Tracking settings reach phones at their next heartbeat (every 2 minutes by default). The app learns about feature switches when it next loads the day's attendance screen. The server itself applies a change within about 15 seconds.

### Can I give an admin permission to change settings?

Yes. The owner ticks **Change company settings** for **Admin** under **Settings → Role permissions**. Role permissions and Export & deactivate still stay owner-only.
