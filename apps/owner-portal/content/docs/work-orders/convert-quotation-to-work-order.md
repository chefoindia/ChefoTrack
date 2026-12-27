---
id: work-orders-convert-quotation
title: "Convert an approved quotation to a work order"
slug: work-orders/convert-quotation-to-work-order
category: work-orders
order: 20
description: "Turn an approved quotation into its work order with one click: set the date, choose the team and the work description. Lines, prices, GST and advances carry over; a quotation becomes exactly one work order."
audience: [owner, admin, manager]
module: work-orders
permissions: [workorders.manage]
status: available
keywords: [convert quotation, make work order, quotation to work order, quote to job, start job, create job from quotation, assign team, schedule job, job card from quotation]
related: [quotations/quotation-approval, work-orders/understanding-work-orders, work-orders/carry-out-work-order, troubleshooting/cannot-convert-quotation-to-work-order]
reviewed: 2026-12-27
---

When the customer approves a quotation, the next step is the work order: the job your team will carry out. This article shows how to make it from the quotation and what is copied.

```video
title: Turn an approved quotation into a work order
src: /docs-assets/video/quotation-to-work-order.mp4
captions: /docs-assets/video/quotation-to-work-order.vtt
poster: /docs-assets/video/quotation-to-work-order.webp
duration: 0:39
transcript: Open the quotation the customer agreed to.
Record how the customer approved: link, WhatsApp, e-mail or signature.
Now click Make work order: the services are copied to the job.
Pick the start date and the team, then create it.
When the work is done, make the GST invoice from the work order.
```

## What it does

**Make work order** on an approved quotation creates a new work order that:

- gets the next work order number, for example `WO-2026-0009`;
- copies the customer, service location, title, all lines (service, description, SAC/HSN, quantity, unit, rate, discounts, GST rate), other charges, document discount, place of supply, GST choice, reverse charge, round off, totals, notes, terms and payment terms;
- remembers the quoted total, so the work order can show **Quoted** next to the current value when actual quantities or approved extra work change it;
- takes the **Scheduled for** date, **Team** and **Work description** you enter;
- starts as **Scheduled** if you gave a date, otherwise **Pending**;
- takes over every advance payment recorded against that quotation.

The quotation records "Converted to work order: Work order WO-2026-0009" in its history and links to the work order. **One approved quotation becomes exactly one work order.**

## Why use it

- Nothing is retyped: the approved scope and prices are the job.
- The advance follows the job, so it is applied on the final invoice.
- The link between quotation, work order and invoice is kept, so anyone can trace a bill back to what the customer approved.

## Who can use it

People with *Create and update work orders* (`workorders.manage`). By default: owner and Manager.

## Before you start

- The quotation must be **Approved**, by the customer on the link or recorded by staff. See [Customer approval, rejection, expiry and advance](/docs/quotations/quotation-approval).
- The quotation must not already have a work order.
- **Quotation & Billing** is on.
- To choose a team, the employees must be added in ChefoTrack.

## Where to find it

**Sidebar → Business → Quotations →** the approved quotation → **Make work order**.

<!-- screenshot: /business/quotations/[id] | Approved quotation with the green approval note and the Make work order button -->
![Screenshot of the Quotation page in the ChefoTrack Owner portal](/docs-assets/portal/quotation-detail.webp "Quotation — shown with an example company")

## When to use it

As soon as the customer approves, even if the date is not fixed yet. A work order without a date stays **Pending** and you schedule it later.

## Step by step

1. Open the approved quotation. The green note shows who approved it and how.
2. Click **Make work order**. The dialog "Make a work order" says "The approved lines and prices are copied. Advances already taken move with the job."
3. **Scheduled for**: pick the date, or leave it empty if the date is not fixed yet.
4. **Team**: choose the employees who will do the job. If the quotation had someone in **Assigned to**, they are already selected.
5. **Work description**: pre-filled with the quotation title. Write what is to be done, for example "Rewire Block C basement, replace 5 switch boards, fix DB."
6. Click **Create work order**.
7. ChefoTrack shows "Work order WO-2026-0009 created" and opens it.

## Fields explained

| Field | What to enter | Required | Notes |
|---|---|---|---|
| Scheduled for | Date the work is planned | No | With a date the work order is **Scheduled**, without it **Pending** |
| Team | Employees doing the work | No | Up to 50; must be employees of your company. If you leave it empty, the quotation's **Assigned to** employee (if any) is used |
| Work description | What is to be done | No | Defaults to the quotation title; up to 4,000 characters |

## Example

**Plumbing.** A plumbing firm in Cuttack has **QUO-2026-0018** approved by the hospital on the link:

| Service | Qty | Rate | GST |
|---|---|---|---|
| CPVC pipe laying (1 inch) | 12 meters | ₹180.00 | 18% |
| Wash basin installation | 2 nos | ₹950.00 | 18% |

Total: `12 × ₹180.00 = ₹2,160.00` and `2 × ₹950.00 = ₹1,900.00`, taxable ₹4,060.00; CGST 9% ₹365.40 and SGST 9% ₹365.40; `₹4,060.00 + ₹365.40 + ₹365.40 = ₹4,790.80`, rounded to **₹4,791.00** (round off + ₹0.20). An advance of ₹2,000 was received by UPI and confirmed.

1. **Make work order**, **Scheduled for** 5 Jan 2027, **Team**: Sanjay (plumber) and Bikash (helper), **Work description**: "Lay new CPVC line from shaft to Ward 3 washroom, fit 2 basins."
2. **Create work order** → **WO-2027-0001**, status **Scheduled**. The number takes the year of the day it is created.
3. The work order's **Value** card shows the ₹4,791.00 total and **Advance received** ₹2,000.00.

**Housekeeping.** An approved monthly housekeeping quotation for an office park becomes a work order with no date (**Pending**); the supervisor schedules it once the start date is agreed.

## What happens next

- The work order opens with the copied lines under **Work**, the team, and the schedule.
- On the quotation, **Make work order** disappears and the approval note links to the work order.
- Advances recorded on the quotation, on any of its versions, appear in the work order's **Money** card and are applied when the invoice is issued.
- Next: [Carry out a work order](/docs/work-orders/carry-out-work-order). To send the job to the team's phones, use **Team tasks → Send**.

## Common mistakes

- **Converting before approval.** **Make work order** appears only on approved quotations. Record the approval first.
- **Expecting to change the price on the work order.** Lines from a quotation cannot be rewritten. Record **Actual quantities** for what was really done, or add **Additional work** for the customer to approve. To change the price itself, revise the quotation before converting.
- **Converting an older approved version.** If you revised an approved quotation, the earlier version stays **Approved**. Convert the version the customer finally approved. Only one version can become a work order: after that, the others say "Work order … already exists for another version of this quotation."
- **Leaving the team empty and then sending tasks.** **Send** needs at least one team member: "Assign at least one employee to the work order first."

## Troubleshooting

- **"Only an approved quotation becomes a work order. Record the customer's approval first."**: record the approval.
- **"A work order already exists for this quotation."**: ChefoTrack opens the existing work order.
- **"One of the employees is not in your company."**: an employee was removed; reload and choose the team again.
- Full guide: [Cannot convert a quotation to a work order](/docs/troubleshooting/cannot-convert-quotation-to-work-order).

## Frequently asked questions

### Can I make two work orders from one quotation, for two visits?

No. One quotation becomes one work order. For separate jobs, make separate quotations, or make a second work order directly (**Business → Work orders → New work order**).

### Can I combine several quotations into one work order?

No. Each approved quotation becomes its own work order.

### Does the quotation change after conversion?

No. Its lines and totals stay as approved. Its history adds "Converted to work order".

### Can I undo a conversion?

No. If the job is called off, cancel the work order (**Cancel work order**, with a reason). The approved quotation stays approved and cannot be converted again.
