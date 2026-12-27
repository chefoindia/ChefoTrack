---
id: troubleshooting-convert-quotation
title: "Cannot convert a quotation to a work order"
slug: troubleshooting/cannot-convert-quotation-to-work-order
category: troubleshooting
order: 230
description: "Why the Make work order button is missing or refuses to work, and how to fix it."
audience: [owner, admin, manager]
module: work-orders
permissions: [workorders.manage, quotations.approve]
status: available
keywords: [make work order missing, cannot convert quotation, convert error, not approved, already converted, work order already exists, quotation to job not working]
related: [work-orders/convert-quotation-to-work-order, quotations/quotation-approval, quotations/revise-quotation]
reviewed: 2026-12-27
---

## Problem

You want to start the job from a quotation, but the **Make work order** button is not there, or clicking **Create work order** shows an error.

## Possible causes

1. **The quotation is not approved** (it is Draft, Sent, Viewed, Expired, Rejected, Revised or Cancelled).
2. **A work order already exists** for this quotation.
3. **Your role lacks** *Create and update work orders* (`workorders.manage`).
4. **Quotation & Billing is turned off.**
5. **An employee chosen in Team** is no longer in your company.
6. **You are looking at a different version** than the one the customer approved.

## How to identify the issue

| What you see | Cause |
|---|---|
| Status badge is not **Approved**; error "Only an approved quotation becomes a work order. Record the customer's approval first." | 1 |
| The green approval note ends with "Work order WO-…", and no **Make work order** button; or error "A work order already exists for this quotation." | 2 |
| Quotation is Approved, no work order link, no button, and other people have it | 3 |
| Yellow bar "Quotation & Billing is turned off…" | 4 |
| "One of the employees is not in your company." | 5 |
| "This is an older version. The current one is …" at the top | 6 |

## How to fix it

1. **Not approved**: if the customer has agreed, click **Record approval** and fill in how, who and when. For an expired quotation, the dialog confirms the customer accepted the old prices. If the customer has not agreed, send the quotation or its approval link and wait for their answer. See [Customer approval, rejection, expiry and advance](/docs/quotations/quotation-approval).
2. **Already converted**: click the work order number in the green note. ChefoTrack also opens the existing work order when you try again. One quotation becomes one work order; for another job, make a new work order directly.
3. **Permission**: ask the owner to give your role *Create and update work orders* under **Settings → Role permissions**.
4. **Module off**: the owner turns on **Quotation & Billing** under **Settings → Modules & features**.
5. **Employee**: close the dialog, reload the page, open **Make work order** again and choose the team from the current list.
6. **Version**: open the version the customer approved, normally the latest, from the **Versions** card. Approvals and conversions should be done on that version.

## Expected result

ChefoTrack shows "Work order WO-2026-… created" and opens the new work order, **Scheduled** if you gave a date, otherwise **Pending**.

## When to contact support

If the quotation is Approved, has no work order, your role has the permission, the module is on, and conversion still fails, contact ChefoTech with the quotation number and the exact message.

- Phone / WhatsApp: **+91 99381 79834** (second number +91 97777 05759)
- E-mail: **chefoindia25@gmail.com**
