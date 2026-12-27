---
id: ts-leave-not-visible
title: "Leave request is not visible"
slug: troubleshooting/leave-request-not-visible
category: troubleshooting
order: 30
description: "Why a leave request does not appear for the approver or the employee, or the Leaves tab or page is missing, and how to fix it."
audience: [owner, admin, supervisor, employee]
module: leaves
permissions: [leaves.view]
status: available
keywords: [leave not showing, leave request missing, cannot see leave, leaves tab missing, leaves page missing, leave not received, pending leave not visible, apply button missing]
related: [leaves/approve-leave, leaves/apply-for-leave, leaves/leave-types-and-balances, users-roles/permissions-catalogue]
reviewed: 2026-12-27
---

## Problem

- An employee says they applied for leave, but the owner, admin or supervisor cannot find it, or
- the **Leaves** tab is missing in the app or the **Leaves** page is missing in the portal, or
- the employee does not see the decision.

## Possible causes

1. **The request was never sent.** The app showed an error (for example not enough balance, overlapping dates, dates all weekly offs or holidays, or no internet).
2. **The list filter.** The portal opens on **Pending**; an approved, rejected or cancelled request is under another filter. An employee filter may also be set.
3. **Supervisor scope.** Supervisors see only employees assigned to them.
4. **Missing permission.** The user lacks *View leave* (`leaves.view`).
5. **Leave requests are switched off** in **Settings → Modules & features**, which hides the app tab and the portal page.
6. **The employee cancelled it**; it is under **Cancelled**.
7. **The app list is out of date.** It shows the last loaded copy until refreshed.

## How to identify the issue

1. Ask the employee to open **Leaves** in the app and pull down. Is the request in **Requests**, and with what status?
2. In the portal, open **Leaves**, choose **All** and select the employee in the filter.
3. Open the employee's profile → **Leaves** tab.
4. Check **Settings → Modules & features → Leave requests**.
5. For a supervisor, check that the employee's **Supervisor** is that person, and that **Settings → Role permissions** gives supervisors *View leave*.

## How to fix it

1. If the request is not in the employee's list, apply again and read any error message.
2. In the portal, switch the filter to **All** and clear the employee filter.
3. Assign the employee to the right supervisor, or let the owner or an admin decide.
4. Grant *View leave* and *Approve leave* to the role under **Settings → Role permissions** (owner only).
5. Switch **Leave requests** on.
6. The employee pulls down on **Leaves** to see the latest decision, and checks the bell (**Notifications**).

## Expected result

The request appears under the right status in **Leaves** for the approver, and the employee sees the same status and any note in the app.

## When to contact support

If the employee's app shows the request as **Pending** but the owner sees nothing under **All** with no filters, contact ChefoTech with the employee's name, the leave dates and a screenshot: phone/WhatsApp **+91 99381 79834** (or +91 97777 05759), e-mail **chefoindia25@gmail.com**.
