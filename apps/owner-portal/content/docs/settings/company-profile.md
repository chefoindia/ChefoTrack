---
id: settings-company-profile
title: "Company profile, departments and designations"
slug: settings/company-profile
category: settings
order: 20
description: "Edit your company name, phone, industry, time zone, address and logo, find your company code, and manage the department and designation lists in ChefoTrack."
audience: [owner, admin]
module: settings
permissions: [settings.manage]
status: available
keywords: [company profile, company name, company code, logo, upload logo, time zone, timezone, company address, industry, departments, designations, job title, add department, rename department, delete department]
related: [settings/overview, employees/edit-employee-details, settings/shifts-and-holidays]
reviewed: 2026-12-27
---

This article covers the **Company profile** and **Departments & designations** sections of Settings.

## What it does

- **Company profile** holds the details ChefoTrack shows about your company, your logo, and the **time zone** used to decide what "today" is for attendance.
- It also shows your **company code**, which employees type when they sign in with their employee ID.
- **Departments & designations** are the two lists you pick from on each employee record.

## Who can use it

Everyone in the portal can read these sections. Saving needs *Change company settings* (`settings.manage`), which only the owner has by default.

## Where to find it

- **Sidebar → Company → Settings → Company profile**
- **Sidebar → Company → Settings → Departments & designations**

<!-- screenshot: /settings?tab=company | Company profile section showing the company code line, logo and the form -->
![Screenshot of the Settings → Company page in the ChefoTrack Owner portal](/docs-assets/portal/settings-company.webp "Settings → Company — shown with an example company")

## Step by step: update the company profile

1. Open **Settings → Company profile**.
2. Change the fields you need.
3. Click **Save changes**. You see *Company profile saved*.

To change the logo, click **Upload logo** and choose a PNG or JPG. You see *Logo updated*. The logo appears in the portal sidebar.

## Fields explained

| Field | What to enter | Required | Notes |
|---|---|---|---|
| Company name | Your trading name | Yes | 2 to 120 characters |
| Phone | Office number | No | Up to 20 characters |
| Industry | For example Facility services | No | Up to 80 characters |
| Time zone | Usually Asia/Kolkata | Yes | Changing it shifts how **future** days are counted |
| Address | Street and area | No | Up to 240 characters |
| City | For example Bhubaneswar | No | Up to 80 characters |
| State | For example Odisha | No | Up to 80 characters |
| PIN | For example 751024 | No | Up to 12 characters |

The line under the section title shows **Company code** and **registered e-mail**. Neither can be changed here.

## Departments and designations

<!-- screenshot: /settings?tab=org | Departments and Designations lists side by side with the Add box -->
![Screenshot of the Settings → Departments & designations page in the ChefoTrack Owner portal](/docs-assets/portal/settings-org.webp "Settings → Departments & designations — shown with an example company")

1. Open **Settings → Departments & designations**.
2. To add: type a name in **New department** (or **New designation**) and click **Add**. Names can be up to 80 characters.
3. To rename: click the pencil, type the new name, and click the tick. Employees using it show the new name at once.
4. To delete: click the bin and confirm **Delete**. A department or designation still used by employees cannot be deleted: *(n) employee(s) still use this. Reassign them first.*

You can also add, rename and remove entries from inside the **Add employee** and **Edit** forms, using **New** and **Edit list**.

## Example

Odisha Agro Sales sets up:

- **Departments:** Sales, Collections, Delivery
- **Designations:** Area sales officer, Collection executive, Delivery associate

Later it merges Collections into Sales: the admin edits the four collection executives to department **Sales**, then deletes **Collections**.

## Common mistakes

- **Changing the time zone in the middle of a month.** Past days stay as they were; only future days use the new zone. Change it only if it was set wrongly.
- **Expecting to change the company code.** It is fixed. Contact ChefoTech support if there is a real need.

## Frequently asked questions

### Where do employees find the company code?

It is in every invitation message, in the **Share employee app** window on the Employees page, and here in Company profile.

### How do I change the registered e-mail?

It cannot be changed in the portal. Contact ChefoTech support: +91 99381 79834 or chefoindia25@gmail.com.
