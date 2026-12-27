---
id: zones-assign-zones
title: "Assign zones to employees and supervisors"
slug: zones/assign-zones
category: zones
order: 30
description: "Decide which employees belong to which work zone, and which supervisors look after a zone — and what that changes for check-in, alerts and who sees whom."
audience: [owner, admin]
module: zones
permissions: [zones.manage]
status: available
keywords: [assign zone, assign employees to site, zone assignment, zone supervisor, site supervisor, outside assigned zone, employee zones, bulk assign]
related: [zones/create-work-zone, zones/how-geofencing-works, zones/geofenced-check-in, location/live-tracking]
reviewed: 2026-12-27
---

Assigning a zone tells ChefoTrack where a person is expected to work. Zone supervisors are the managers who look after everyone in that zone.

## What it does

**Assigning employees to a zone:**

- At check-in, the person is checked against **their assigned zones** (not every zone of the company). "People assigned to a zone are checked against it at check-in and alert when they leave it."
- Zone entry and exit events are recorded for their assigned zones.
- The Live map shows **Outside all assigned zones** when they are checked in but not inside any of them, and the **Outside assigned** filter lists them.

An employee with **no** zones assigned is checked against **every active zone**.

**Zone supervisors:**

- A supervisor sees everyone assigned to the zones they supervise — on the Live map, in Location history, attendance and other employee lists — in addition to the employees they supervise directly.
- They receive that employee's notifications (check-in, zone entry/exit, tracking interrupted …) if supervisors have *View notifications* (on by default).

## Who can use it

- Assigning employees from the Zones page needs *Manage zones* (`zones.manage`) — owner and admins by default.
- The **Zone supervisors** field in the zone editor is shown only to the owner and admins.
- Assigning zones from an employee's form needs *Manage employees* (`employees.manage`).

## Before you start

- **Work zones** must be on (**Settings → Modules & features**).
- Create the zone first: [Create a work zone](/docs/zones/create-work-zone).
- For zone supervisors, invite the person under **Team** with the Supervisor or Admin role.

## Where to find it

- **Sidebar → Places → Zones → ⋯ (Actions) → Assign employees** — many people to one zone.
- **Sidebar → People → Employees → an employee → Edit → Zones** — many zones to one person.
- **Zones → ⋯ → Edit → Zone supervisors** — supervisors of a zone.

## Step by step

### Assign employees to a zone

1. Open **Zones**.
2. In the zone's **⋯** menu choose **Assign employees**. The panel "Assign employees — *zone name*" opens.
3. In **Assigned employees**, pick the people. Remove someone by clearing them from the list.
4. Below, **Inside now** lists who the server currently has inside the zone ("Nobody is inside this zone right now (as far as the server knows)." if empty).
5. Save. You see "Assignments saved".

<!-- screenshot: /zones | Assign employees panel with the Assigned employees picker and the Inside now list -->
![Screenshot of the Zones page in the ChefoTrack Owner portal](/docs-assets/portal/zones.webp "Zones — shown with an example company")

### Assign zones from the employee form

1. Open the employee and click **Edit**.
2. In **Zones** ("Where this person is expected to work."), pick one or more zones.
3. Save.

### Add zone supervisors

1. Open **Zones → ⋯ → Edit**.
2. In **Zone supervisors**, pick supervisors or admins (up to 50).
3. Click **Save zone**.

## Example

A housekeeping contractor in Bhubaneswar has three customer sites: **AIIMS Gate 2** (300 m), **Esplanade Mall** (200 m) and **Utkal Hospital** (150 m). It assigns 12 housekeepers to AIIMS Gate 2 and makes Manas Pradhan its zone supervisor. Manas now sees those 12 on his Live map and gets their notifications, but not the staff at the other two sites. If one of the 12 tries to check in at Esplanade Mall with **Require being inside a zone** on, the check-in is refused because Esplanade Mall is not one of their zones.

## What happens next

- Assignments take effect within about a minute (permissions are cached briefly).
- The zone list updates its "*N* assigned" count.
- Each change is recorded in the **Audit log** (`zone.assign`).

## Common mistakes

- **Assigning a roaming employee to one site** with geofenced check-in on: they cannot check in anywhere else. Leave such staff unassigned (they are checked against all active zones) or assign every site they visit.
- **Expecting a zone supervisor to manage zones.** Supervisors do not have *Manage zones* by default; they only see the people.
- **Deleting a zone** removes it from all employees' assignments; reassign them if you recreate it.

## Frequently asked questions

### Can an employee belong to several zones?
Yes. Check-in uses the nearest of their zones; entry and exit are recorded for each.

### Can a supervisor be the supervisor of several zones?
Yes. They see everyone assigned to any of those zones.
