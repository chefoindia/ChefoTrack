---
id: troubleshooting-additional-work-pending
title: "Additional work is waiting for approval"
slug: troubleshooting/additional-work-waiting-for-approval
category: troubleshooting
order: 240
description: "What to do when a work order says additional lines wait for the customer's approval, will not complete, or leaves extra work off the invoice."
audience: [owner, admin, manager]
module: work-orders
permissions: [workorders.manage, quotations.approve]
status: available
keywords: [waiting approval, pending approval, extra waiting approval, cannot complete work order, extra work not on invoice, additional work not billed, approve extra work, customer approved button missing]
related: [work-orders/additional-work, work-orders/carry-out-work-order, work-orders/invoice-work-order]
reviewed: 2026-12-27
---

This applies when **Extra work on a work order needs the customer's approval** is turned on in **Business → Billing settings → Defaults**. With it off (the default), extra work is billed as soon as it is added.

## Problem

A work order shows "… additional line(s) worth ₹… wait for the customer's approval. They are not billed until approved." You cannot complete the work order without a note, the invoice leaves the extra work out, or you cannot find how to approve it.

## Possible causes

1. **The customer's answer has not been recorded.** Additional work always starts as **Waiting approval** and only staff can record the answer; there is no customer link for it.
2. **Your role lacks** *Record customer approvals* (`quotations.approve`), so the **Customer approved** button is hidden.
3. **No line is ticked**, so **Customer approved** and **Declined** are greyed out.
4. **The work order is already on an issued invoice**, so nothing on it can change.

## How to identify the issue

| What you see | Cause |
|---|---|
| Yellow note on the work order; badge "… extra waiting approval" in the list; lines with the badge **Waiting approval** | 1 |
| Only the **Declined** button is shown under **Additional work** | 2 |
| Both buttons are visible but greyed out | 3 |
| "This work has been invoiced. Changes now need a credit note on the invoice, or a new work order for the extra work." | 4 |
| On **Complete**: "Some extra work still waits for approval: add a note to complete anyway." | 1 |
| On **Make invoice**: "WO-… has … additional line(s) waiting for the customer's approval. They will not be billed. Confirm to continue." | 1 |

## How to fix it

1. Get the customer's answer (phone, WhatsApp, e-mail, signed note). The work order **PDF** marks each line "Additional work, waiting for the customer's approval" if you want to show it to them.
2. Open the work order and, under **Additional work**, tick the lines the customer answered.
3. If they agreed: click **Customer approved**, choose how they approved, check **Approved by**, set **When**, add a **Note** (required for WhatsApp, verbal and other), and click **Record approval**.
4. If they refused: click **Declined**, add a reason if you like, and click **Mark declined**.
5. If **Customer approved** is missing, ask someone who can record approvals (by default the owner or a Manager), or ask the owner to grant *Record customer approvals* under **Settings → Role permissions**.
6. If you must finish the job before the customer answers, click **Complete** and write a completion note; the waiting lines will not be invoiced. You can still record the decision on the completed work order before making the invoice.
7. If the work order is already invoiced, the extra work cannot be added to it. Make a new work order for the extra work (**Business → Work orders → New work order**) and invoice it separately.

## Expected result

The yellow note disappears. Approved lines show "Approved by …" and are included in the work order total and the invoice; declined lines are struck through and never billed. The work order can be completed without a note.

## When to contact support

If the lines stay **Waiting approval** after you record the approval, or the approved work is missing from a new invoice, contact ChefoTech with the work order number.

- Phone / WhatsApp: **+91 99381 79834** (second number +91 97777 05759)
- E-mail: **chefoindia25@gmail.com**
