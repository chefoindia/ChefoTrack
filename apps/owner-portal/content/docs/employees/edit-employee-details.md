---
id: employees-edit
title: "Edit employee details"
slug: employees/edit-employee-details
category: employees
order: 30
description: "Change an employee's name, employee ID, e-mail, mobile number, department, designation, supervisor, shift, zones, joining date and photo, and what each change affects."
audience: [owner, admin]
module: employees
permissions: [employees.manage]
status: available
keywords: [edit employee, change employee details, update phone number, change mobile number, wrong phone number, change email, change employee id, change department, change designation, assign supervisor, change shift, assign zone, employee photo, departments and designations]
related: [employees/employee-profile, employees/add-and-invite-employees, users-roles/team-members, settings/company-profile]
reviewed: 2026-12-27
---

This article explains how to change an employee's details after they have been added, and what happens to their sign-in when you do.

## What it does

The **Edit** form on the employee profile changes the same fields you filled in when adding them. Changes apply immediately. The name, e-mail and mobile number are also copied to the employee's sign-in account.

## Who can use it

- Needs *Manage employees* (`employees.manage`): the owner and admins by default.
- Only the **owner** and **admins** can see and change the **Supervisor** field.
- Adding, renaming or removing departments and designations needs *Change company settings* (`settings.manage`).

## Where to find it

**Sidebar → People → Employees → (employee) → Edit**

## Step by step

1. Open **Employees** and click the employee.
2. Click **Edit**. The **Edit (name)** form opens with the current values.
3. Change what you need.
4. Click **Save changes**. You see *Employee updated*.

<!-- screenshot: /employees/[id] | Edit employee form with the Department field showing the New and Edit list links -->
![Screenshot of the Employee profile page in the ChefoTrack Owner portal](/docs-assets/portal/employee-detail.webp "Employee profile — shown with an example company")

## What each change does

| Field | Rules | Effect |
|---|---|---|
| Full name | 2 to 80 characters | Shown everywhere at once, including the app. |
| Employee ID | 1 to 30 letters, numbers, `-`, `_`; unique in your company | The employee must use the **new** ID with the company code next time they sign in. Tell them. |
| E-mail | Must not belong to another ChefoTrack account | Becomes their sign-in e-mail. Clearing it removes e-mail sign-in. |
| Mobile | 10 to 15 digits; must not belong to another ChefoTrack account | Becomes their sign-in mobile number. |
| Department / Designation | From your lists | Used in filters and reports. |
| Supervisor | A supervisor, admin or the owner | The new supervisor sees this person; the old one stops seeing them (unless through a zone) within about a minute. |
| Shift | One of your shifts, or **Default shift** | Decides late marks, early departure and working days from now on. |
| Zones | Up to 50 (when Work zones is on) | Decides geofenced check-in and which zone supervisors see the person. |
| Joining date | Not in the future | Shown on the profile. |

The form always keeps at least one of e-mail or mobile; if you clear both you see *Give an e-mail or a mobile number so they can sign in*.

## Change the photo

Click the camera button on the profile picture, or **⋯ → Upload photo**, and choose an image. You see *Photo updated*.

## Manage departments and designations from the form

Next to **Department** and **Designation**:

- **New** — type a name (up to 80 characters) and click **Add**. If the name already exists, the existing one is picked instead of making a copy.
- **Edit list** — rename an entry with the pencil, or remove it with the bin. A department or designation still used by any employee cannot be removed: *(n) employee(s) still use this. Reassign them first.* Click **Done** when finished.

You can do the same under **Settings → Departments & designations**.

## Example

Technician Anil Sahoo changed his SIM. His old number 90000 11111 was entered when he joined. Open **Employees → Anil Sahoo → Edit**, change **Mobile** to 90000 22222 and click **Save changes**. From now on Anil can sign in with 90000 22222. His password does not change, and nothing else is affected.

## Common mistakes

- **Changing the employee ID without telling the employee.** Their old ID stops working for sign-in at once.
- **Entering a number another account already uses** (for example a family member who is also on ChefoTrack). You see *Another account already uses this phone number.* Each number can belong to only one ChefoTrack account.
- **Looking for the Supervisor field as a non-admin.** It is shown to the owner and admins only.

## Frequently asked questions

### Does editing sign the employee out?

No. Editing details does not sign them out. Only suspending, deactivating or resetting the password does.

### Can I set many employees' supervisor at once?

Yes, from the supervisor's side: **Team → ⋯ → Set team**. See [Team members](/docs/users-roles/team-members#set-the-team-of-a-supervisor).

### Can the employee change their own phone number in the app?

No. Ask them to tell you, and change it here.
