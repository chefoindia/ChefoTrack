---
id: work-orders-create
title: "Create a work order without a quotation"
slug: work-orders/create-work-order
category: work-orders
order: 30
description: "Make a work order directly for a small repair, an AMC visit or a repeat customer: customer, service location, schedule, team, what is to be done and the services with GST."
audience: [owner, admin, manager]
module: work-orders
permissions: [workorders.manage]
status: available
keywords: [new work order, direct work order, job without quotation, create job, repair job, service call, complaint visit, amc visit, quick job, job card]
related: [work-orders/understanding-work-orders, work-orders/carry-out-work-order, quotations/create-quotation, quotations/gst-discounts-and-totals]
reviewed: 2026-12-27
---

Not every job needs a quotation. For a small repair, a routine visit or a customer who has already agreed the rate, you can make the work order directly. This article shows how.

## What it does

**New work order** creates a work order with its own number (`WO-2026-…`), the customer and place of work, an optional date and team, a description of the job, and the services with prices and GST. All its lines count as approved work, so the work order can be invoiced when it is complete.

It uses the same editor as quotations, without the quotation-only fields (quotation date, validity, reference, advance).

## Why use it

- Log a breakdown call or an AMC visit in a minute and send it to the team.
- Bill the job afterwards from the same record, with the quantities actually used.

## Who can use it

People with *Create and update work orders* (`workorders.manage`). By default: owner and Manager.

## Before you start

- **Quotation & Billing** is on.
- The customer exists, or you add them from the editor (needs `customers.manage`).
- For larger or uncertain jobs, a quotation is usually better: the customer approves the price first. See [Create a quotation](/docs/quotations/create-quotation).

## Where to find it

**Sidebar → Business → Work orders → New work order**

<!-- screenshot: /business/work-orders/new | New work order editor with Customer, Work order details and Services -->

## Step by step

1. Go to **Business → Work orders** and click **New work order**. The page says "For a job without a quotation: a small repair, a repeat customer. Larger jobs usually start as a quotation."
2. **Customer**: choose the customer (or **New customer**).
3. **Service location**: **Same as billing address**, one of the customer's locations, or **Another address…**.
4. **Scheduled for**: the date of the job, or leave it empty.
5. **Title**: a short subject, for example "AC not cooling, 2nd floor cabin".
6. **What is to be done**: the job description for the team.
7. **Team**: choose one or more employees.
8. Under **Services**, add each line: **Service**, **Description**, **HSN/SAC**, **Qty**, **Unit**, **Rate**, **Discount**, **GST**. Add **Other charge (travel, transport…)** if needed. Set the document discount, place of supply, GST and round off in the grey box.
9. Under **Notes and terms**, check **Payment terms**, **Notes** and **Terms and conditions**. The terms are pre-filled with your invoice terms from Billing settings.
10. Click **Create work order**. ChefoTrack shows "Work order WO-2026-0010 created" and opens it.

## Fields explained

| Field | What to enter | Required | Notes |
|---|---|---|---|
| Customer | An active customer | Yes | |
| Service location | Where the work is done | No | |
| Scheduled for | Date of the job | No | With a date: **Scheduled**; without: **Pending** |
| Title | Short subject | No | Shown in lists and on the task title |
| What is to be done | Job description | No | Sent to the team in their task |
| Team | Employees | No | Needed to send tasks to phones |
| Services | Lines with qty, unit, rate, discount, GST | Yes | At least one line |
| Payment terms, Notes, Terms and conditions | Text | No | Defaults from Billing settings |

## Example

**AC maintenance breakdown call.** Coolbreeze Services (Bhubaneswar) gets a call from a regular customer, a clinic in Patia: one split AC is not cooling.

| Service | Qty | Unit | Rate | GST |
|---|---|---|---|---|
| AC breakdown visit | 1 | visits | ₹499.00 | 18% |
| Gas top-up (R32) | 1 | nos | ₹1,850.00 | 18% |

Same state, so CGST + SGST: taxable `₹499.00 + ₹1,850.00 = ₹2,349.00`; CGST 9% `₹44.91 + ₹166.50 = ₹211.41`; SGST ₹211.41; `₹2,349.00 + ₹422.82 = ₹2,771.82`, rounded to **₹2,772.00** (round off + ₹0.18).

**Scheduled for** today, **Team**: Ravi (technician). **Create work order**, then **Team tasks → Send** so the job appears in Ravi's ChefoTrack Field app.

**Electrical repair.** A shop owner reports a tripping MCB. Make a work order with "Electrical fault inspection", 1 visits × ₹350.00, and add parts used later through **Actual quantities** or **Additional work**.

## What happens next

- The work order opens as **Scheduled** (with a date) or **Pending**.
- Carry it out: [Carry out a work order](/docs/work-orders/carry-out-work-order).
- After it is complete: [Invoice a completed work order](/docs/work-orders/invoice-work-order).

## Common mistakes

- **Needing to change the lines after saving.** The work order page has no button to rewrite lines. Record **Actual quantities** for what was really done (a line can be set to 0), and add new work as **Additional work**, which then needs the customer's approval before it is billed.
- **Using a work order for a big job without the customer agreeing the price.** Make a quotation first so the approval is on record.

## Troubleshooting

- **"Some fields need attention."**: choose a customer and fill in each line's service, quantity and rate.
- **"One of the employees is not in your company."**: an employee was removed; choose the team again.

## Frequently asked questions

### Does a direct work order need the customer's approval?

No. Its lines count as approved work. Extra work added later is billed straight away too, unless you turn on **Extra work on a work order needs the customer's approval** in Billing settings.

### Can I ask for an advance on a direct work order?

There is no advance field on a work order. You can record a payment from the customer under **Business → Payments** and apply it to the invoice later.
