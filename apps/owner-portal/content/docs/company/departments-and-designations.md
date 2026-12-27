---
id: company-departments-designations
title: "Departments and designations"
slug: company/departments-and-designations
category: company
order: 20
description: "Create, rename and delete departments and designations in ChefoTrack, and use them to organise employees."
audience: [owner, admin]
module: company
permissions: [settings.manage]
status: available
keywords: [department, designation, job title, role title, teams, divisions, org structure, organisation structure, add department, delete department, desigination]
related: [company/supervisors-and-reporting, company/company-profile, employees/add-and-invite-employees]
reviewed: 2026-12-27
---

Departments and designations are two simple lists you use to label employees. This article shows how to manage them.

## What it does

- A **department** is the part of the business someone works in, for example *Service*, *Sales* or *Installation*.
- A **designation** is the person's job title, for example *Technician*, *Field Executive* or *Team Lead*.

Each employee can have one department and one designation, chosen on the employee form. You can filter the **Employees** list by department, and department names appear on the employee's profile and on the live map details.

Departments and designations are labels only. They do not change who can see whom; that is decided by the employee's **Supervisor** and by zones. See [Supervisors and reporting](/docs/company/supervisors-and-reporting).

## Who can use it

- Everyone who signs in to the portal can see the lists.
- Adding, renaming and deleting needs *Change company settings* (`settings.manage`). The owner always has it.

## Where to find it

**Sidebar → Company → Settings → Departments & designations**. The page shows two side-by-side sections, **Departments** and **Designations**, each with a count such as *4 departments*.

With *Change company settings* you can also add, rename or remove entries without leaving the employee form: the **Department** and **Designation** boxes on **Add employee** / edit employee have their own add and manage links.

<!-- screenshot: /settings?tab=org | Departments and Designations lists with the "New department" box and Add button -->
![Screenshot of the Settings → Departments & designations page in the ChefoTrack Owner portal](/docs-assets/portal/settings-org.webp "Settings → Departments & designations — shown with an example company")

## Step by step

### Add

1. In the **Departments** section, type a name in the **New department** box (or **New designation** in the other section).
2. Click **Add** (or press Enter).
3. You see *Department added* (or *Designation added*).

### Rename

1. Click the pencil button next to the name.
2. Type the new name.
3. Click the tick button to save, or the cross to cancel. You see *Renamed*.

Every employee who had the old name now shows the new one.

### Delete

1. Click the bin button next to the name.
2. Confirm with **Delete**.

You cannot delete a department or designation that an employee still uses. Move those employees to another one first.

## Fields explained

| Field | What to enter | Required | Notes |
|---|---|---|---|
| Name | e.g. Service | Yes | 1–80 characters. Must be unique within the list for your company. |

## Example

A solar installation company in Rourkela sets up:

| Departments | Designations |
|---|---|
| Installation | Installer |
| Service | Senior Installer |
| Sales | Field Sales Executive |
| Accounts | Team Lead |

Technician Prakash Kujur gets department **Installation** and designation **Senior Installer**.

## What happens next

The new names appear at once in the **Department** and **Designation** drop-downs on the employee form and in the **Employees** filters. Adding and deleting are recorded in the **Audit log**.

## Common mistakes

- Using departments to control access. A supervisor does not automatically see everyone in a department; assign them as the employees' **Supervisor** or as a zone supervisor.
- Adding the same name twice (for example *Sales* and *sales*). Keep one spelling.

## Troubleshooting

| Message | What to do |
|---|---|
| *N employee(s) still use this. Reassign them first.* | Edit those employees and pick another department or designation, then delete. |
| The **Add** button is greyed out | Type a name first. |
| No add box or buttons | You do not have *Change company settings*. |

## Frequently asked questions

### Can a department have sub-departments?

No. Departments are a flat list.

### Can an employee be in two departments?

No. Each employee has at most one department and one designation.

### Can I assign a department head?

Not as a field on the department. Use the **Supervisor** field on each employee instead.
