---
id: company-supervisors-reporting
title: "Supervisors, reporting lines and who sees whom"
slug: company/supervisors-and-reporting
category: company
order: 30
description: "How ChefoTrack links employees to a supervisor, how zone supervisors work, and exactly which employees each portal role can see."
audience: [owner, admin, supervisor]
module: company
permissions: [employees.manage]
status: available
keywords: [supervisor, reporting manager, reports to, team lead, hierarchy, org chart, employee hierarchy, manager of employee, team, zone supervisor, who can see, superviser]
related: [company/departments-and-designations, employees/add-and-invite-employees, users-roles/supervisor-scope, getting-started/dashboard]
reviewed: 2026-12-27
---

ChefoTrack has one simple reporting line: an employee can have one **Supervisor**. This article explains how it works and what each portal role can see.

## What it does

- On each employee you can pick a **Supervisor**: a supervisor, admin or the owner of your company.
- On each work zone you can pick **Zone supervisors**: they *see everyone assigned to this zone*.
- A person with the **supervisor** role sees only "their team": employees they supervise directly **plus** employees assigned to any zone they supervise. This applies to the dashboard, live map, attendance, breaks, leaves, location history and reports.

There is no multi-level org chart. A supervisor's own supervisor does not automatically see the supervisor's team, and departments do not give anyone extra visibility.

## Why use it

- A team lead in Berhampur sees only the 8 technicians they manage, not the whole company.
- Leave requests and correction requests from those technicians are visible to that team lead (with the default *Approve leave* and *Approve corrections* permissions).

## Who can use it

- Picking an employee's **Supervisor** is done on the employee form, which needs *Manage employees* (`employees.manage`). The **Supervisor** box is shown only to the **owner** and **admins**.
- Picking **Zone supervisors** is done on a zone and is also limited to the owner and admins.
- Inviting people with the supervisor role is done from **Sidebar → Company → Team** by the owner or an admin.

## Before you start

Invite the supervisor from **Team** with the **Supervisor** role. They appear in the **Supervisor** list on the employee form once invited.

## Where to find it

- Employee's supervisor: **Sidebar → People → Employees → Add employee** (or edit an employee) → **Supervisor**.
- Zone supervisors: **Sidebar → Places → Zones** → open or create a zone → **Zone supervisors** (only when Work zones is switched on).

<!-- screenshot: /employees | Employee form with the Supervisor drop-down open, showing names with their role in brackets -->
![Screenshot of the Employees page in the ChefoTrack Owner portal](/docs-assets/portal/employees.webp "Employees — shown with an example company")

## Step by step: give an employee a supervisor

1. Open **Employees** and click the employee, or click **Add employee**.
2. In **Supervisor**, pick a name. Each name shows the role in brackets, for example *Lipsa Nayak (Supervisor)*. Pick **— None —** to remove the supervisor.
3. Save the employee.

The list shows everyone on your **Team**, including accountants and managers. Only a supervisor, an admin or the owner is accepted; picking anyone else gives *The supervisor must be a supervisor, admin or owner of this company.*

## Who sees which employees

| Role | Employees they see |
|---|---|
| Company owner | Everyone |
| Admin | Everyone (within the permissions the owner gave admins) |
| Supervisor | Employees whose **Supervisor** is them, plus employees in zones where they are a **Zone supervisor** |
| Accountant, manager | Everyone their permissions allow (the "team" limit applies only to the supervisor role) |

Permissions decide **which pages** a role can open; the table above decides **which employees** a supervisor sees on those pages. The owner sets permissions under **Settings → Role permissions**.

## Example

**Utkal Pest Solutions** has 2 supervisors:

- Lipsa Nayak is the **Supervisor** of technicians UPS01–UPS05.
- Debasis Rout is the **Supervisor** of UPS06–UPS09, and a **Zone supervisor** of the zone *Cuttack Warehouse*, where UPS02 is also assigned.

Result: Lipsa sees 5 technicians. Debasis sees 5: UPS06–UPS09 plus UPS02 (through the zone). The owner sees all 9.

## What happens next

The change applies within about a minute of saving. A supervisor who is given new employees sees them on their next page load after that.

## Common mistakes

- Expecting a supervisor to see a whole department. Departments are labels only.
- Picking an accountant or manager as **Supervisor**. It is refused.
- Making someone a zone supervisor and forgetting that they will see every employee assigned to that zone, not only their direct reports.
- Expecting an admin to be limited to "their" employees. Admins see everyone.

## Troubleshooting

- **A supervisor sees nobody**: no employee has them as **Supervisor**, and they supervise no zone with assigned employees.
- **A supervisor cannot approve leave**: check **Settings → Role permissions** for the supervisor role (*Approve leave*, `leaves.approve`).
- **The Supervisor box is missing on the employee form**: only the owner and admins see it.

## Frequently asked questions

### Can an employee have two supervisors?

Only one **Supervisor** on the employee. A second person can see them as a zone supervisor of a zone the employee is assigned to.

### Is there a "reporting manager" field separate from Supervisor?

No. **Supervisor** is the reporting manager.

### Can a supervisor use the Android app to check in?

No. Supervisors use the Owner portal. Only employees use ChefoTrack Field. If a supervisor also needs to mark attendance, add them as an employee with a different e-mail or mobile number.
