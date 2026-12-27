---
id: troubleshooting-no-permission
title: "User does not have permission"
slug: troubleshooting/user-does-not-have-permission
category: troubleshooting
order: 30
description: "Why an admin, supervisor, accountant or manager sees \"You don't have access\" or \"Missing permission\" in the ChefoTrack portal, and how the owner fixes it."
audience: [owner, admin, supervisor, accountant, manager]
module: users-roles
permissions: []
status: available
keywords: [no permission, you do not have access, dont have access, access denied, missing permission, forbidden, cannot see page, menu missing, this employee is not assigned to you, only the company owner can change permissions, read only settings]
related: [users-roles/permissions-catalogue, users-roles/roles-overview, users-roles/supervisor-scope]
reviewed: 2026-12-27
---

## Problem

A portal user sees one of these:

- **You don't have access to (page)** — *Your role doesn't include this permission. Ask your company owner if you need it.*
- **You don't have access to this. Missing permission: (key).**
- **You do not have permission to do this.**
- **This employee is not assigned to you.**
- *You can view these settings. Changing them needs the "Change company settings" permission.*
- *Only the company owner can change permissions.*
- A page is missing from their sidebar.

## Possible causes

1. Their **role** does not hold the permission (Settings → Role permissions).
2. The page belongs to certain **roles**, not a permission: Team, Billing and Audit log (owner and admins), Dashboard and Tasks (owner, admins, supervisors).
3. The **module is switched off** (Settings → Modules & features), so its page is hidden for everyone.
4. A **supervisor** is opening an employee outside their team or zones.
5. The action is **owner-only**: changing role permissions, adding administrators, changing roles, Export & deactivate, switching on Quotation & Billing.
6. An **admin** is trying to manage another admin.

## How to identify the issue

1. Note the exact message and, for *Missing permission*, the key (for example `reports.export`).
2. Check the person's role on **Team**.
3. As owner, open **Settings → Role permissions** and see whether that role has the permission ticked.
4. For supervisors, open the employee's profile as owner and check **Supervisor** and **Zones**.

## How to fix it

1. **Missing permission:** the owner opens **Settings → Role permissions**, ticks the permission for the role, and clicks **Save changes**. It applies within about a minute; the person may need to reload the page.
2. **Role-only page:** change the person's role on **Team → ⋯ → Edit name / role** (owner only), or ask someone with that role.
3. **Module off:** switch it on in **Settings → Modules & features**.
4. **Supervisor scope:** make the employee report to the supervisor (**Team → ⋯ → Set team**) or add the supervisor to the employee's zone.
5. **Owner-only action:** ask the owner to do it.

## Expected result

The page opens or the action succeeds. Permission changes apply to everyone with that role.

## When to contact support

If the owner has ticked the permission, saved, waited a few minutes and the person has signed out and in again, but still sees *Missing permission*, contact ChefoTech: **+91 99381 79834** (phone/WhatsApp), +91 97777 05759, **chefoindia25@gmail.com**, with the person's role and the exact message.
