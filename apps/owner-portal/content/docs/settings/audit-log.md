---
id: settings-audit-log
title: "Audit log: who changed what and when"
slug: settings/audit-log
category: settings
order: 130
description: "Use the ChefoTrack Audit log to see who added or changed employees, attendance, settings, permissions and team members, with before-and-after details."
audience: [owner, admin]
module: settings
permissions: []
status: available
keywords: [audit log, audit trail, activity log, change history, who changed, employee history, settings history, login history, track changes, compliance]
related: [settings/overview, employees/employee-profile, users-roles/permissions-catalogue]
reviewed: 2026-12-27
---

The **Audit log** is a permanent record of important actions in your company: who did it, when, from which IP address, and what changed.

## What it does

Every important change writes one entry that cannot be edited. Examples of actions you will see:

| Action | Recorded when |
|---|---|
| `employee.create`, `employee.update` | An employee is added or edited |
| `employee.status` | An employee is activated, suspended or deactivated |
| `employee.invite`, `employee.reset_password` | An invitation is resent or a password reset |
| `account.activated` | Someone sets their password from an invitation |
| `auth.login` | Someone signs in (portal or app) |
| `auth.password_changed`, `auth.password_reset` | A password is changed or reset |
| `user.create`, `user.update`, `user.status`, `user.team` | Team members are invited, edited, suspended or given a team |
| `settings.attendance`, `settings.permissions`, `settings.features` … | A Settings section is saved (one action per section) |
| `settings.company`, `settings.logo` | Company profile or logo changes |
| `shift.create`, `shift.update`, `shift.delete` | Shifts change |
| `tracking.consent` | An employee accepts the location notice in the app |
| `company.export`, `company.deactivate` | The owner exports data or deactivates the company |

Other modules add their own entries, such as manual attendance changes, location history views and report exports.

## Who can use it

The **owner** and **admins**. Others see *You don't have access to the audit log*.

## Where to find it

**Sidebar → Company → Audit log**

<!-- screenshot: /audit | Audit log table with the action search box and the record filter -->
![Screenshot of the Audit log page in the ChefoTrack Owner portal](/docs-assets/portal/audit-log.webp "Audit log — shown with an example company")

## Step by step

1. Open **Audit log**. The newest entries are at the top, 30 per page.
2. To narrow it down, type the start of an action in **Action starts with… e.g. attendance** (for example `employee` or `settings`).
3. Or pick a record type in **All records**: Attendance, Attendance corrections, Leave requests, Employees, Team members, Zones, Shifts, Tasks, SOPs, Reports, Settings, Customers, Quotations, Work orders, Invoices, Payments or ChefoTrack plan. **Settings** finds company settings, billing settings and company profile changes together.
4. Click a row. A panel opens with **Record**, **Record id**, **IP**, **Role**, and the **Before**, **After** and **Details** data.

| Column | Meaning |
|---|---|
| When | Date and time |
| Who | Name and role, or **System** for automatic actions |
| Action | The action key |
| Record | The kind of record |
| IP | The address the request came from |

## Example

On Monday the owner of a Rourkela courier firm sees that rider Ajit's shift changed. In **Audit log** they type `employee.update` and open the entry: **Who** shows the admin Suman, **Before** shows the old `shiftId` and **After** the new one, Saturday 18:42.

## Frequently asked questions

### Can anyone delete or edit audit entries?

No. The log is append-only.

### Where do I see the full history of one employee?

Filter **Employees** and look for that person's name in the Before/After data, or use the employee profile's Attendance and Activity tabs for day-by-day history.

### Why does a settings change show `CompanySettings` in the Record column?

The **Record** column shows the stored record name: `CompanySettings` for company settings, `BizSettings` for billing settings and `Company` for the company profile. Pick **Settings** in **All records** to see all three together.
