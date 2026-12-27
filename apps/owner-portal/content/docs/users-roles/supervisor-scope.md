---
id: users-roles-supervisor-scope
title: "Supervisor scope: which employees a supervisor can see"
slug: users-roles/supervisor-scope
category: users-roles
order: 40
description: "How ChefoTrack decides which employees a supervisor sees: direct reports and employees in zones they supervise, and how to change it."
audience: [owner, admin, supervisor]
module: users-roles
permissions: []
status: available
keywords: [supervisor scope, supervisor cannot see employee, direct reports, zone supervisor, team visibility, restrict supervisor, supervisor access, my team]
related: [users-roles/team-members, users-roles/roles-overview, employees/edit-employee-details, troubleshooting/user-does-not-have-permission]
reviewed: 2026-12-27
---

A supervisor in ChefoTrack never sees the whole company. This article explains exactly which employees they see and how to change that.

## What it does

A supervisor sees an employee when **either** of these is true:

1. The employee's **Supervisor** is this person (a direct report), **or**
2. The employee is assigned to a **zone** where this person is a **Zone supervisor**.

Everything employee-related is limited this way for supervisors: the Employees list and profiles, attendance, the live map, location history, breaks, leave, reports, and the team alerts they receive. Opening someone outside their scope gives *This employee is not assigned to you.*

Owners, admins, accountants and managers are not limited this way: within their permissions they see every employee.

## Who can use it

- The **owner** and **admins** decide a supervisor's scope.
- What a supervisor may *do* with their people (for example approve leave) comes from **Settings → Role permissions**. See [Permissions catalogue](/docs/users-roles/permissions-catalogue).

## Where to find it

- Direct reports: **Team → ⋯ → Set team**, or **Employees → (employee) → Edit → Supervisor**.
- Zone supervisors: **Zones → (zone) → Zone supervisors** (only when Work zones is switched on).

## Step by step

### Make employees report to a supervisor

1. Open **Team**.
2. On the supervisor's row click **⋯ → Set team**.
3. Tick the employees and click **Save team**.

### Make a supervisor responsible for a zone

1. Open **Zones** and edit the zone.
2. In **Zone supervisors** ("They see everyone assigned to this zone."), add the supervisor. Only supervisors and admins are offered.
3. Save the zone.

## Example

At a Bhubaneswar construction company:

- Supervisor **Ashok** has 8 direct reports.
- Ashok is also Zone supervisor of **Patia Site**, where 15 workers are assigned; 3 of them are already his direct reports.
- Ashok therefore sees 8 + 15 − 3 = **20** employees.

## What happens next

Changes reach the supervisor within about a minute, without signing out.

## Common mistakes

- **Expecting a supervisor to see someone because they work near a zone.** Only employees *assigned* to the zone count, not those who happen to be inside it.
- **Forgetting old zone assignments after turning Work zones off.** The Zones page is hidden then, but existing zone supervisor assignments still count towards what a supervisor sees. Remove them before switching zones off if you no longer want them.

## Frequently asked questions

### Can a supervisor add employees to their own team?

No. Only the owner and admins can set supervisors and zone supervisors.

### Does an admin chosen as an employee's supervisor see only that team?

No. Admins see every employee anyway. The supervisor link still decides who gets that employee's alerts.
