---
id: work-orders-additional-work
title: "Additional work and customer approval"
slug: work-orders/additional-work
category: work-orders
order: 50
description: "Add extra work found on site to a work order, record the customer's approval or decline, and understand what is billed: only approved additional work goes on the invoice."
audience: [owner, admin, manager]
module: work-orders
permissions: [workorders.manage, quotations.approve]
status: available
keywords: [additional work, extra work, variation, change order, extra items, site extra, customer approval extra work, waiting approval, pending approval, declined extra work, scope change]
related: [work-orders/carry-out-work-order, work-orders/invoice-work-order, troubleshooting/additional-work-waiting-for-approval, quotations/quotation-approval]
reviewed: 2026-12-27
---

On site your team often finds more to do than was quoted: a burnt MCB, two more leaking joints, an extra room to clean. This article shows how to add that work to the job and record the customer's yes or no before it is billed.

## What it does

- **Additional work** adds new lines to a work order: service, SAC/HSN, quantity, unit, rate, discount and GST, with a note.
- New additional lines are **Waiting approval**. They are shown on the work order and its PDF, with their value, but they are **not billed** and not in the work order total.
- When the customer agrees, you select the lines and record **Customer approved** with how, who and when, the same way as a quotation approval. The lines become **Approved**, join the total, and will be invoiced.
- When the customer says no, you mark them **Declined**. They stay visible, struck through, and are never billed.

The customer approves additional work through you: there is no customer link for additional work.

## Why use it

- No surprise items on the invoice: every extra line has the customer's approval on record.
- The original quoted scope and the extras stay separate, so you can see exactly why the bill differs from the quotation.

## Who can use it

- **Adding** additional work needs *Create and update work orders* (`workorders.manage`).
- **Customer approved** needs *Record customer approvals* (`quotations.approve`).
- **Declined** needs `quotations.approve` or `workorders.manage`.

By default the owner and the Manager role have all three.

## Before you start

- The work order is not **Completed** (reopen it first) and not **Cancelled**.
- The work order is not on an issued invoice. After invoicing, extra work goes on a new work order.

## Where to find it

**Business → Work orders →** the work order → **Work** card → **Additional work**.

<!-- screenshot: /business/work-orders/[id] | Additional work section with two lines waiting approval, checkboxes and the Customer approved button -->
![Screenshot of the Work order page in the ChefoTrack Owner portal](/docs-assets/portal/work-order-detail.webp "Work order — shown with an example company")

## Step by step

### Add the extra work

1. In the **Work** card, click **Additional work**. The dialog says "Extra work found on site. It is not billed until the customer approves it."
2. Add each line: **Service** (pick from your catalogue or type), **HSN/SAC**, **Qty**, **Unit**, **Rate**, **Discount**, **GST**. Use **Add line** for more.
3. Type a **Note**, for example "Found two more leaking joints".
4. Click **Add for approval**. ChefoTrack shows "Added. It waits for the customer's approval."

The work order now shows a yellow note such as "1 additional line worth ₹826.00 wait for the customer's approval. They are not billed until approved." The value shown includes GST at the line rates. The list shows a badge such as "1 extra waiting approval".

### Ask the customer

Tell the customer by phone, WhatsApp or in person, or download the work order **PDF**, where each additional line is marked "Additional work, waiting for the customer's approval", and share it.

### Record the customer's approval

1. Under **Additional work**, tick the lines the customer approved.
2. Click **Customer approved**.
3. In **How did the customer approve?** choose **Signed document**, **E-mail**, **WhatsApp**, **Verbal / phone call**, **In person** or **Other**.
4. Check **Approved by**, set **When** (or leave empty for now), and add a **Note**. The note is required for WhatsApp, verbal and other approvals.
5. Click **Record approval** ("Approval recorded").

Each approved line shows "Approved by <name> via <method>, <date and time>" and the badge **Approved**. The work order total goes up.

### Record a decline

1. Tick the lines the customer declined.
2. Click **Declined**, add a **Reason (optional)** and click **Mark declined**.

Declined lines show struck through with the badge **Declined**.

## Fields explained

| Field | What to enter | Required | Notes |
|---|---|---|---|
| Service, HSN/SAC, Qty, Unit, Rate, Discount, GST | As on a quotation line | Service, Qty, Rate | Up to 50 lines at a time. The work order's own GST type (CGST + SGST or IGST) applies |
| Note | Why the extra work is needed | No | Shown in the history |
| How did the customer approve? | Signed document, E-mail, WhatsApp, Verbal / phone call, In person, Other | Yes | |
| Approved by | Who agreed | Yes | |
| When | When they agreed | No | Empty = now |
| Note (approval) | When and how they agreed | For WhatsApp, verbal, other | |

## Example

**Plumbing.** On WO-2027-0001 (taxable ₹4,600.00 after actual quantities, total ₹5,428.00), the plumber finds two leaking joints.

1. **Additional work**: "Leaking joint repair", 2 nos × ₹350.00, 18%. Note: "Found two more leaking joints under Ward 3 basin."
2. The yellow note shows the waiting value: `2 × ₹350.00 = ₹700.00`, CGST ₹63.00, SGST ₹63.00, **₹826.00**. The work order total is still ₹5,428.00.
3. The hospital's maintenance head agrees on WhatsApp. Tick the line → **Customer approved** → **WhatsApp**, **Approved by** "P. Sahu, Maintenance", **Note** "Approved on WhatsApp at 3 pm, 5 Jan".
4. The total becomes: taxable `₹4,600.00 + ₹700.00 = ₹5,300.00`; CGST `₹414.00 + ₹63.00 = ₹477.00`; SGST ₹477.00; **₹6,254.00**.

**Electrical.** During rewiring, 2 burnt MCBs are found: "MCB replacement", 2 nos × ₹450.00, 18%. The RWA secretary approves in person; record **In person**.

**AC maintenance.** During servicing, a capacitor has failed. Add "Capacitor replacement", 1 nos × ₹650.00. The customer declines because they will buy it themselves; mark it **Declined**.

## What happens next

- Approved additional lines can get actual quantities like any other line.
- The invoice for the work order bills the original lines and the approved additional lines, at the done quantities. Waiting and declined lines are left out.
- The **History** records "Additional work added" (with "… line(s) waiting for the customer's approval: <note>"), and the approval or decline with the name and method or the reason.

## Common mistakes

- **Completing the job without deciding the extras.** ChefoTrack asks for a completion note, and waiting lines will not be invoiced.
- **Adding extra work as a direct line edit.** Work orders from a quotation do not allow rewriting lines; use **Additional work** so the customer's approval is on record.
- **Expecting to change a decision.** Once a line is approved or declined, the decision cannot be changed. For work the customer later wants after all, add it again as additional work.
- **Expecting the customer to approve on the quotation link.** The link is for the quotation only; record additional work approvals yourself.

## Troubleshooting

- **Customer approved button missing**: you do not have *Record customer approvals*; ask someone who has it, or the owner.
- **Additional work button missing**: the work order is completed, cancelled or invoiced, or you cannot manage work orders.
- **"Recording a customer's approval needs the "Approve quotations" permission."**: the same as above; the permission is shown as *Record customer approvals* in Role permissions.
- Full guide: [Additional work is waiting for approval](/docs/troubleshooting/additional-work-waiting-for-approval).

## Frequently asked questions

### Does the work order's discount apply to approved extra work?

Yes. A document discount on the work order is shared across all approved lines, including approved additional work. A percentage discount therefore also reduces the extra work; a fixed ₹ discount is spread over more lines.

### Can I remove an additional line I added by mistake?

There is no delete for it. Mark it **Declined** with the reason "Added by mistake"; it is never billed.

### Can I bill the extra work if the customer approves after the job is complete?

Yes, as long as the work order is not on an issued invoice. The **Customer approved** and **Declined** buttons stay available on a completed work order while lines are waiting. Record the approval, then make the invoice. (Adding new additional work, however, needs the work order to be reopened first.)
