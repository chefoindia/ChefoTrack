---
id: users-roles-overview
title: "Roles in ChefoTrack: owner, admin, supervisor, accountant, manager and employee"
slug: users-roles/roles-overview
category: users-roles
order: 10
description: "The six roles in a ChefoTrack company, where each one signs in, what each can do by default, and which things only the owner can do."
audience: [owner, admin, supervisor, manager, accountant, employee]
module: users-roles
permissions: []
status: available
keywords: [roles, user roles, owner, admin, administrator, supervisor, accountant, manager, employee, access levels, who can do what, default permissions, role difference, staff roles]
related: [users-roles/permissions-catalogue, users-roles/team-members, users-roles/supervisor-scope, troubleshooting/user-does-not-have-permission]
reviewed: 2026-12-27
---

Every person in a ChefoTrack company has exactly one role. The role decides which app they use and what they may see and change.

## What it does

| Role (as shown in the portal) | Who it is for | Signs in to | Counted in the per-employee price? |
|---|---|---|---|
| **Owner** | The person who registered the company | Owner portal | No |
| **Admin** (Administrator) | Office manager or HR who runs ChefoTrack day to day | Owner portal | No |
| **Supervisor** | Team leader of field staff | Owner portal | No |
| **Accountant** | Handles invoices, payments and financial reports | Owner portal | No |
| **Manager** | Handles customers, quotations and work orders | Owner portal | No |
| **Employee** | Field staff who check in and share location | ChefoTrack Field (Android) only | Yes, while **Active** |

Owner-portal users are added on the **Team** page. Employees are added on the **Employees** page.

## What each role can do by default

The **owner always has every permission**, and nobody can take any away. For the other portal roles, the owner can change the defaults under **Settings → Role permissions** (see [Permissions catalogue](/docs/users-roles/permissions-catalogue)).

| Area | Admin | Supervisor | Accountant | Manager |
|---|---|---|---|---|
| View employees | Yes | Yes (own people only) | No | Yes |
| Add, edit, invite, suspend employees | Yes | No | No | No |
| View attendance | Yes | Yes | No | No |
| Manual attendance entries | Yes | No | No | No |
| Approve attendance corrections | Yes | Yes | No | No |
| Live map and location history | Yes | Yes | No | No |
| View zones | Yes | Yes | No | No |
| Create and edit zones | Yes | No | No | No |
| View breaks and leave | Yes | Yes | No | No |
| Approve leave | Yes | Yes | No | No |
| View reports | Yes | Yes | No | No |
| Export reports and routes | Yes | No | No | No |
| Receive notifications | Yes | Yes | Yes | Yes |
| Change company settings | No | No | No | No |
| Customers (view, add, edit) | No | No | Yes | Yes |
| Quotations | No | No | View | View, create, send, record approvals |
| Work orders | No | No | View | View, create, update |
| Invoices | No | No | View, create drafts, issue/cancel/credit | View |
| Payments | No | No | View, record, confirm | View, record |
| Refunds and financial reports | No | No | Yes | No |
| Document designs and billing settings | No | No | No | No |

The business rows apply only when the **Quotation & Billing** module is switched on.

> [!NOTE]
> Team alerts (check-ins, late arrivals, leave and correction requests, tracking problems, tasks) go to the owner, to admins, and to the supervisors of the employee concerned. Accountants and managers do not receive team alerts; they receive business notices (for example a payment waiting to be confirmed or a customer opening a quotation) that match their permissions.

Some pages are tied to the role itself, not to a permission:

| Page | Who sees it |
|---|---|
| Dashboard | Owner, admin, supervisor |
| Tasks | Owner, admin, supervisor (when Tasks is on) |
| SOPs | Owner and admin edit; supervisors read (when SOPs is on) |
| Team | Owner, admin |
| Billing (your ChefoTrack invoice) | Owner, admin |
| Audit log | Owner, admin |
| Settings | Everyone in the portal; changing needs *Change company settings* |

Accountants and managers land on **Business overview** after signing in; owners, admins and supervisors land on the **Dashboard**.

## Things only the owner can do

- Change **Role permissions**.
- Add **administrators**, and change anyone's role.
- **Export company data** and **Deactivate company** (Settings → Export & deactivate).
- Switch on the paid **Quotation & Billing** module.
- Everything else, because the owner holds every permission.

An admin can add and manage supervisors, accountants and managers, but not other admins.

## Supervisors see only their own people

A supervisor sees only employees who report to them and employees in zones they supervise. See [Supervisor scope](/docs/users-roles/supervisor-scope).

## Example

A Bhubaneswar facility-services company with 60 housekeeping staff uses:

- **Owner:** the proprietor, who also handles settings.
- **Admin:** the HR executive, who adds and deactivates staff.
- **Supervisors:** three site supervisors, each with about 20 employees.
- **Accountant:** the part-time accountant, who issues GST invoices to client buildings.

Only the 60 housekeeping staff are employees and are billed; the six portal users are not.

## Frequently asked questions

### Can one person be both a supervisor and an employee who checks in?

Not with one account. Each e-mail and mobile number can belong to only one ChefoTrack account, and portal users cannot sign in to ChefoTrack Field. A supervisor who also needs to check in needs a separate employee record with a different e-mail or mobile number.

### Can the company have two owners?

No. There is one owner per company. Give a second person the **Admin** role.

### Can I create my own custom role?

No. The roles are fixed. You can change what the admin, supervisor, accountant and manager roles may do under **Settings → Role permissions**.
