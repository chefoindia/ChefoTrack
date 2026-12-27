---
id: work-orders-invoice
title: "Invoice a completed work order"
slug: work-orders/invoice-work-order
category: work-orders
order: 60
description: "Turn a completed work order into a draft invoice that bills the approved work at the quantities actually done, carries the advance, and locks the work order once issued."
audience: [owner, admin, manager, accountant]
module: work-orders
permissions: [invoices.manage, workorders.view]
status: available
keywords: [make invoice, bill work order, invoice from job, convert work order to invoice, final bill, billing after completion, invoice actual quantities, advance adjustment]
related: [invoices/create-invoice, invoices/issue-invoice, payments/advance-payments, work-orders/carry-out-work-order, work-orders/additional-work]
reviewed: 2026-12-27
---

When a job is finished, the work order becomes the invoice. This article explains what goes onto that invoice and what changes on the work order. Issuing, sending and collecting payment on the invoice are covered in [Create an invoice](/docs/invoices/create-invoice).

## What it does

**Make invoice** on a completed work order creates a **draft invoice** for the same customer that contains:

- every **approved** line (from the quotation, made directly, or approved additional work) at the **quantity actually done** (or the quoted quantity where none was recorded);
- lines whose done quantity is 0 are left out; additional lines still **waiting** or **declined** are left out;
- the work order's other charges, document discount, GST choice, place of supply, reverse charge, service location, title, notes and payment terms;
- a link to the work order and to its quotation.

A draft invoice has no number yet; it gets one when it is issued. Advances recorded against the quotation or the work order are applied when the invoice is issued.

```flow
Work order (Completed) -> Make invoice -> Draft invoice -> Issue -> Invoice number given, advance applied
```

## Why use it

- The bill matches the work done and the extras the customer approved, without retyping.
- The advance is not forgotten.
- A work order can be invoiced only once, so a job is never billed twice.

## Who can use it

- **Make invoice** needs *Create and edit draft invoices* (`invoices.manage`). By default: owner and Accountant. The Manager role can see invoices but not make them, unless the owner grants it.
- Issuing the invoice needs *Issue, cancel and credit invoices* (`invoices.issue`).

## Before you start

- The work order is **Completed**. If it is not, ChefoTrack asks you to confirm billing it now.
- Additional work is approved or declined. Lines still waiting are not billed; ChefoTrack asks you to confirm.
- Actual quantities are recorded where they differ from the quote.

## Where to find it

**Business → Work orders →** the completed work order → **Make invoice**.

<!-- screenshot: /business/work-orders/[id] | Completed work order with the green note and the Make invoice button -->
![Screenshot of the Work order page in the ChefoTrack Owner portal](/docs-assets/portal/work-order-detail.webp "Work order — shown with an example company")

## Step by step

1. Open the completed work order. The green note reads "The work is complete. Make the invoice: it bills the approved work at the quantities actually done, and applies the advance."
2. Click **Make invoice**. The page "New invoice" shows "Preparing the invoice".
3. If ChefoTrack warns, read the message:
   - "WO-… is not completed yet. Complete it first, or confirm that you want to bill it now."
   - "WO-… has 1 additional line(s) waiting for the customer's approval. They will not be billed. Confirm to continue."
   Click **Bill it now anyway** to continue, or **Go back** to fix it first.
4. The draft invoice opens: "Draft invoice ready. Check it, then issue it."
5. Check the lines and totals, then issue the invoice. See [Create an invoice](/docs/invoices/create-invoice).

## Example

**Plumbing, WO-2027-0001** (hospital, Cuttack), completed:

| Line | Quoted | Done | Billed |
|---|---|---|---|
| CPVC pipe laying (1 inch), ₹180.00/meter | 12 | 15 | `15 × ₹180.00 = ₹2,700.00` |
| Wash basin installation, ₹950.00 each | 2 | as quoted | `2 × ₹950.00 = ₹1,900.00` |
| Leaking joint repair (additional, approved), ₹350.00 each | 2 | as quoted | `2 × ₹350.00 = ₹700.00` |

Taxable ₹5,300.00; CGST 9% ₹477.00; SGST 9% ₹477.00; total **₹6,254.00**. When the invoice is issued, the ₹2,000.00 advance taken against QUO-2026-0018 is applied, leaving `₹6,254.00 − ₹2,000.00 = ₹4,254.00` to collect.

## What happens next

- The work order's **Money** card lists the invoice, and the work orders list shows the **Invoiced** badge.
- While the invoice is a draft, the work order can still be edited, but the draft invoice does not change with it: its lines were copied when it was made.
- Once the invoice is **issued**, the work order is locked: no edits, no status changes, no new additional work. The note reads "Invoiced: INV-… This work order can no longer change."
- If the invoice is later cancelled, the work order can be invoiced again.

## Common mistakes

- **Making the invoice before recording actual quantities.** The invoice copies the quantities at the moment it is made. Record actual quantities first, or edit the draft invoice.
- **Expecting waiting extra work on the invoice.** Only approved lines are billed. Record the approval first.
- **Trying to invoice the same job twice.** "This work is already on invoice INV-…. Open that invoice instead of creating a second one." ChefoTrack opens the existing invoice.

## Troubleshooting

- **No Make invoice button**: the work order is not completed, is already on an invoice (draft or issued), or you lack *Create and edit draft invoices*.
- **"None of the work on these work orders is approved for billing."**: every line is declined, waiting, or has a done quantity of 0.
- **"… is cancelled."**: a cancelled work order cannot be invoiced.

## Frequently asked questions

### Can I put several work orders on one invoice?

The server accepts several completed work orders of the same customer on one invoice, but the work order page creates an invoice for one work order at a time. There is no button to pick several.

### Can I invoice before the job is complete, for a running bill?

Yes, by confirming **Bill it now anyway**. The work order can then not be invoiced again, so a second running bill for the same work order is not possible.

### What if the customer paid an advance on the quotation?

It moved to the work order when the quotation was converted, and it is applied when the invoice is issued. While the invoice is a draft, a green note shows the advance and the balance the customer will owe after issue, for example "It is taken off this invoice when you issue it, so the customer will owe ₹4,254.00, not the full ₹6,254.00". The **Payments** card lists it as "applied on issue", and the **Issue the invoice** dialog shows the balance after issue.
