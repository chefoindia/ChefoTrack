---
id: users-roles-permissions
title: "Role permissions: every permission and how to change it"
slug: users-roles/permissions-catalogue
category: users-roles
order: 20
description: "The complete list of ChefoTrack permissions with plain-words meanings and defaults, and how the company owner changes what admins, supervisors, accountants and managers may do."
audience: [owner, admin]
module: users-roles
permissions: []
status: available
keywords: [permissions, role permissions, access control, grant access, change permissions, permission list, rights, privileges, settings.manage, employees.manage, give supervisor access, restrict admin]
related: [users-roles/roles-overview, users-roles/team-members, troubleshooting/user-does-not-have-permission, settings/overview]
reviewed: 2026-12-27
---

This article lists every permission in ChefoTrack and shows how the owner changes which roles hold them.

## What it does

A permission allows one kind of action, for example *Approve leave*. Each staff role (Admin, Supervisor, Accountant, Manager) holds a list of permissions. The **owner** always holds all of them. Employees hold none; they use ChefoTrack Field only.

Permissions are set **per role, for the whole company**. You cannot give one supervisor a permission that other supervisors do not have.

## Who can use it

- Only the **company owner** can change permissions. The server answers anyone else with *Only the company owner can change permissions.*
- Admins and other staff can open the page and read it.

## Where to find it

**Sidebar → Company → Settings → Role permissions**

<!-- screenshot: /settings?tab=permissions | Role permissions table with Owner, Admin, Supervisor, Accountant and Manager columns -->
![Screenshot of the Settings → Role permissions page in the ChefoTrack Owner portal](/docs-assets/portal/settings-permissions.webp "Settings → Role permissions — shown with an example company")

## Step by step

1. Open **Settings** and choose **Role permissions** (under **Rules**).
2. Find the permission row. Each row shows the plain name and the key below it.
3. Tick or untick the box in the **Admin**, **Supervisor**, **Accountant** or **Manager** column. The **Owner** column is always ticked and cannot be changed.
4. Click **Save changes**. You see *Permissions saved — they apply within a minute*.

Click **Discard** to undo unsaved ticks.

## The permissions catalogue

Defaults are what a new company starts with.

### Employees

| Permission (as shown) | Key | What it allows | Default roles |
|---|---|---|---|
| View employees | `employees.view` | Open the Employees list and profiles | Admin, Supervisor, Manager |
| Manage employees | `employees.manage` | Add employees, edit them, upload photos, resend invitations, reset passwords, activate, suspend and deactivate | Admin |

### Attendance

| Permission | Key | What it allows | Default roles |
|---|---|---|---|
| View attendance | `attendance.view` | Open the Attendance register, an employee's Attendance and Activity tabs, dashboard attendance | Admin, Supervisor |
| Edit attendance (manual entries) | `attendance.manage` | Add or change attendance by hand | Admin |
| Approve corrections | `corrections.approve` | Approve or reject employees' requests to fix a check-in or check-out time | Admin, Supervisor |

### Tracking

| Permission | Key | What it allows | Default roles |
|---|---|---|---|
| View live map | `tracking.view` | Open the Live map | Admin, Supervisor |
| View location history | `history.view` | Open Location history (routes of past days) | Admin, Supervisor |

### Zones

| Permission | Key | What it allows | Default roles |
|---|---|---|---|
| View zones | `zones.view` | Open the Zones page | Admin, Supervisor |
| Manage zones | `zones.manage` | Create, edit and remove work zones | Admin |

### Breaks & leave

| Permission | Key | What it allows | Default roles |
|---|---|---|---|
| View breaks | `breaks.view` | Open the Breaks page | Admin, Supervisor |
| View leave | `leaves.view` | Open the Leaves page and employees' Leaves tab | Admin, Supervisor |
| Approve leave | `leaves.approve` | Approve or reject leave requests | Admin, Supervisor |

### Reports

| Permission | Key | What it allows | Default roles |
|---|---|---|---|
| View reports | `reports.view` | Open Reports | Admin, Supervisor |
| Export reports & routes | `reports.export` | Download reports and route files | Admin |

### Other

| Permission | Key | What it allows | Default roles |
|---|---|---|---|
| Receive notifications | `notifications.view` | For admins and supervisors: receive team alerts (late arrivals, leave requests, tracking problems…) | Admin, Supervisor, Accountant, Manager |
| Change company settings | `settings.manage` | Save changes in Settings (company profile, shifts, departments and designations, holidays, modules, rules, notifications, retention) | Nobody (owner only) |

### Customers & quotations

| Permission | Key | What it allows | Default roles |
|---|---|---|---|
| View customers | `customers.view` | Open Customers | Accountant, Manager |
| Add and edit customers | `customers.manage` | Create and edit customers | Accountant, Manager |
| View quotations | `quotations.view` | Open Quotations | Accountant, Manager |
| Create, edit and send quotations | `quotations.manage` | Make, change and send quotations | Manager |
| Record customer approvals | `quotations.approve` | Mark a quotation approved by the customer | Manager |
| View work orders | `workorders.view` | Open Work orders | Accountant, Manager |
| Create and update work orders | `workorders.manage` | Create work orders and update their progress | Manager |

### Billing

| Permission | Key | What it allows | Default roles |
|---|---|---|---|
| View invoices | `invoices.view` | Open Invoices and Credit notes & refunds | Accountant, Manager |
| Create and edit draft invoices | `invoices.manage` | Make and change draft invoices | Accountant |
| Issue, cancel and credit invoices | `invoices.issue` | Issue invoices, cancel them and raise credit notes | Accountant |
| View payments | `payments.view` | Open Payments | Accountant, Manager |
| Record payments | `payments.record` | Record money received | Accountant, Manager |
| Confirm, fail or reverse payments | `payments.confirm` | Confirm a recorded payment, mark it failed, or reverse it | Accountant |
| Refund money | `refunds.manage` | Record refunds to customers | Accountant |
| Financial reports | `finance.reports` | Open Financial reports | Accountant |
| Design document templates | `templates.manage` | Open Document designs | Nobody (owner only) |
| Billing settings (GST, numbering, bank) | `finance.settings` | Open Billing settings | Nobody (owner only) |

The Customers & quotations and Billing permissions matter only while the matching modules are on (**Settings → Modules & features**).

## Example

A Berhampur courier company wants supervisors to export daily route reports for their own riders. The owner opens **Settings → Role permissions**, ticks **Export reports & routes** in the **Supervisor** column and clicks **Save changes**. Within a minute every supervisor can export — still only for their own riders.

## What happens next

- Changes apply to everyone in that role within about a minute, without signing out.
- The change is written to the **Audit log** as `settings.permissions`, with before and after lists.
- Menu items for pages a person can no longer open disappear from their sidebar after the portal reloads their details.

## Common mistakes

- **Giving supervisors *Manage employees* and expecting them to set supervisors.** The **Supervisor** field in the employee form is shown to the owner and admins only.
- **Expecting *Change company settings* to unlock Role permissions or Export & deactivate.** Those stay owner-only.
- **Taking *View employees* away from supervisors.** They then cannot open employee profiles, even of their own team.

## Frequently asked questions

### Why can I not tick boxes on this page?

Only the owner can change permissions. Others see *Only the company owner can change permissions.*

### What happens if someone tries something they are not allowed to do?

The page shows *You don't have access to (page)* with *Your role doesn't include this permission. Ask your company owner if you need it.*, or an action fails with *You don't have access to this. Missing permission: (key).* See [User does not have permission](/docs/troubleshooting/user-does-not-have-permission).
