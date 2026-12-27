---
id: employees-profile
title: "The employee list and employee profile"
slug: employees/employee-profile
category: employees
order: 20
description: "Find employees, filter the list, and read an employee's profile: details, devices, last location, tracking session, monthly attendance, activity timeline and leave."
audience: [owner, admin, supervisor, manager]
module: employees
permissions: [employees.view]
status: available
keywords: [employee list, employee profile, employee details, employee history, staff list, search employee, employee devices, last location, activity timeline, employee attendance calendar, leave balance, tracking consent]
related: [employees/add-and-invite-employees, employees/edit-employee-details, employees/activate-suspend-deactivate, users-roles/supervisor-scope]
reviewed: 2026-12-27
---

This article explains the **Employees** list and everything you can see on one employee's profile page.

## What it does

- The **Employees** page lists everyone who uses ChefoTrack Field, with search and filters.
- Clicking a name opens that person's **profile**: their details, sign-in account, phones, last known location, tracking status, attendance for the month, a day-by-day activity timeline and their leave.

## Who can use it

- Needs the *View employees* permission (`employees.view`). Owners, admins, supervisors and managers have it by default; accountants do not.
- **Supervisors** see only their own people: employees who report to them, and employees in zones they supervise. See [Supervisor scope](/docs/users-roles/supervisor-scope).
- Some tabs need more permissions:
  - **Attendance** and **Activity** tabs: *View attendance* (`attendance.view`).
  - **Leaves** tab: *View leave* (`leaves.view`).
  - **Location history** button: *View location history* (`history.view`).
  - **Edit**, **Reset password**, **Resend invitation**, photo upload and status changes: *Manage employees* (`employees.manage`).

## Where to find it

**Sidebar → People → Employees**, then click a name.

## The employee list

<!-- screenshot: /employees | Employees list with search box, status filter, department and zone filters -->
![Screenshot of the Employees page in the ChefoTrack Owner portal](/docs-assets/portal/employees.webp "Employees — shown with an example company")

| Column | What it shows |
|---|---|
| Employee | Photo, name and employee ID |
| Department | Department, with the designation below it |
| Contact | E-mail, with the mobile number below it |
| Supervisor | The person the employee reports to |
| Zones | How many zones they are assigned to (only when Work zones is on) |
| Status | **Active**, **Invited**, **Suspended** or **Inactive** |

Filters:

- **Search name, ID, e-mail, phone** — finds part of any of these.
- Status buttons: **All**, **Active**, **Invited**, **Suspended**, **Inactive**.
- **All departments** — one department.
- **All zones** — one zone (only when Work zones is on).

The list shows 25 people per page, sorted by name.

## The profile page

<!-- screenshot: /employees/[id] | Employee profile header with Location history, Edit, Reset password and the more-actions menu -->
![Screenshot of the Employee profile page in the ChefoTrack Owner portal](/docs-assets/portal/employee-detail.webp "Employee profile — shown with an example company")

The header shows the photo, name, status, the tracking state (if they are checked in), employee ID, designation and department. Buttons:

- **Location history** — opens their route for today.
- **Edit** — change their details. See [Edit employee details](/docs/employees/edit-employee-details).
- **Reset password** — shown when their account is active.
- **Resend invitation** — shown while they have not activated yet. It reads **Send new password link** after a password reset.
- **⋯ (More actions)** — **Upload photo**, **Activate**, **Suspend**, **Deactivate**.

### Overview tab

| Card | What it shows |
|---|---|
| Details | E-mail, Mobile, Department, Designation, Supervisor, Shift (or "Company default"), Zones, Joining date, **Tracking consent** (when they accepted the location notice in the app, or "Not yet accepted in the app"), **Account** (account status and last sign-in) |
| Devices | Phones signed in to ChefoTrack Field: maker and model, Android version, app version and when last seen. Empty until the first sign-in. |
| Last location | A map pin of the last recorded position and its time. It is the last known position, not necessarily live. Locations are recorded only while the person is checked in. |
| Tracking session | When checked in: state, start time, last heartbeat, last location, and phone diagnostics (location permission, background permission, GPS, battery saver, battery, pending uploads). Otherwise: "Not tracking now. Tracking runs only between check-in and check-out." |

### Attendance tab

A month calendar with each day's status colour, check-in and check-out times and worked time, plus a table of the month's records (date, status, check-in, check-out, worked, flags such as **Manual**). Pick another month with the month box. Click a day to open its details.

### Activity tab

The **Activity timeline** for one date: check-ins and check-outs, breaks, zone entries and exits, and tracking starts, stops and interruptions, with times. Leave on that day is shown at the top. **Route** opens the map of that day.

### Leaves tab

A balance card for each leave type (available, used, pending and quota) and the list of leave requests made in the app with their status.

## Example

Priya Das, a supervisor at a Cuttack delivery firm, gets a call that rider Sunil Nayak's location is not updating. She opens **Employees → Sunil Nayak**. The **Tracking session** card shows state **GPS off** and diagnostics *GPS: Off*. She calls Sunil and asks him to switch location back on.

## Frequently asked questions

### Is there a page that shows every change made to an employee's record?

Not on the profile. Changes are recorded in the **Audit log** (owner and admins): choose **Employee** in the record filter. See [Audit log](/docs/settings/audit-log).

### Why can a supervisor not find an employee?

The employee does not report to them and is not in a zone they supervise. The owner or an admin can set the employee's supervisor or the zone's supervisors.

### Can employees see or edit their own profile in the app?

They can see their profile details in ChefoTrack Field, but they cannot change them. Changes are made by you in the portal.
