---
id: invoices-remaining-balance
title: "Remaining balance: how Paid, Credited and Balance are worked out"
slug: invoices/remaining-balance
category: invoices
order: 50
description: "The exact formula ChefoTrack uses for an invoice's Paid, Credited and Balance, how advances, partial payments, pending payments, credit notes, failed and bounced payments change it, with step-by-step worked examples in rupees."
audience: [owner, accountant, manager]
module: invoices
permissions: [invoices.view]
status: available
keywords: [remaining balance, balance due, outstanding amount, partial payment, part payment, advance adjustment, amount paid, credited amount, invoice balance calculation, pending payment balance, overpaid invoice, paid in excess, how much customer owes, baki amount, due amount]
related: [payments/record-payment, payments/payment-status, invoices/credit-notes, payments/apply-payments-to-invoices, payments/customer-payment-history, troubleshooting/payment-balance-incorrect]
reviewed: 2026-12-27
---

This article explains how ChefoTrack works out how much a customer still owes on an invoice, with worked examples you can check line by line.

## What it does

Every issued invoice shows three money figures in the **Amount** card:

- **Paid**: confirmed payments applied to this invoice.
- **Credited**: credit notes issued against this invoice.
- **Balance**: what is still owed.

```
Balance = Grand total − Paid − Credited
```

where

- **Paid** = the sum of the amounts applied to this invoice from payments whose status is **Confirmed** (or **Refunded**: a payment refunded in full stays counted for the part that was applied to an invoice), less anything later taken off the invoice.
- **Credited** = the sum of all credit notes on this invoice.

ChefoTrack works these figures out again from the payments and credit notes every time a payment is confirmed, failed, reversed, applied or taken off, and every time a credit note is issued. You never type them.

> [!IMPORTANT]
> **Pending payments do not reduce the balance.** A pending payment applied to an invoice reserves its share (so the invoice cannot be over-paid), but the balance and the **Paid** figure change only when it is confirmed.

## Why use it

You always see the real amount owed: not inflated by a cheque that has not cleared, and not reduced by money that was promised but never arrived.

## Who can use it

Anyone with *View invoices* (`invoices.view`) sees the figures. Recording payments needs `payments.record`; confirming them needs `payments.confirm`; credit notes need `invoices.issue`.

## Where to find it

- **Business → Invoices**: the **Balance** column (shown as "—" for drafts and cancelled invoices).
- The invoice page: the **Amount** card on the right.
- The invoice PDF: the **Payment summary** section.
- The customer page: **Outstanding** card and the **Statement** tab.

<!-- screenshot: /business/invoices/[id] | Amount card showing Total, Paid, Credited and Balance, and the pending payment note -->
![Screenshot of the Invoice page in the ChefoTrack Owner portal](/docs-assets/portal/invoice-detail.webp "Invoice — shown with an example company")

## What the PDF payment summary shows

On an issued invoice, the **Payment summary** section prints:

| Row | Value |
|---|---|
| Invoice total | The grand total |
| Less: advance received | Confirmed payments of kind **Advance** applied to it |
| Less: payments received | Other confirmed payments applied to it |
| Less: credit notes | Credited amount |
| **Balance due** (or **Paid in excess** if below zero) | The balance |

Rows with nothing in them are left out. Pending payments are not listed.

## Example 1: advance, partial payment, pending cheque, credit note

Invoice `INV-2026-0014` for Kalinga Residency RWA, grand total **₹11,116.00**.

| Step | What happens | Paid | Credited | Balance | Status |
|---|---|---|---|---|---|
| 1 | Issued. A ₹5,000 UPI advance on the quotation was confirmed earlier and is applied | ₹5,000.00 | ₹0.00 | 11,116 − 5,000 = **₹6,116.00** | Part paid |
| 2 | A ₹3,000 cheque is recorded as **pending** and applied | ₹5,000.00 | ₹0.00 | **₹6,116.00** (unchanged) | Part paid |
| 3 | The cheque clears; someone clicks **Confirm received** | ₹8,000.00 | ₹0.00 | 11,116 − 8,000 = **₹3,116.00** | Part paid |
| 4 | A partial credit note: ₹1,000 before GST at 18%, same state = ₹1,000 + ₹90 CGST + ₹90 SGST = ₹1,180 | ₹8,000.00 | ₹1,180.00 | 11,116 − 8,000 − 1,180 = **₹1,936.00** | Part paid |
| 5 | ₹1,936 received by bank transfer, recorded as received | ₹9,936.00 | ₹1,180.00 | 11,116 − 9,936 − 1,180 = **₹0.00** | Paid |

During step 2 the invoice page says "₹3,000.00 is recorded against this invoice but not confirmed yet, so it is not counted as paid." The **Record payment** button suggests ₹6,116 − ₹3,000 = ₹3,116, and no new payment can put more than ₹3,116 on this invoice until the cheque is confirmed, failed or taken off.

## Example 2: the cheque bounces

Continue from step 3 above (Paid ₹8,000, Balance ₹3,116). The bank returns the ₹3,000 cheque. Someone opens the payment and clicks **Reverse** with the reason "Cheque bounced".

- The cheque's ₹3,000 is released from the invoice.
- **Paid** = ₹5,000.00, **Balance** = 11,116 − 5,000 = **₹6,116.00**, status **Part paid**.
- If the due date has passed, the invoice shows **Overdue** again.

A payment that was still **pending** when you found out it did not come through is marked **Failed** instead. It never counted, so the balance does not change, and its reserved share is freed.

## Example 3: paid in full, then a credit note

Invoice total ₹11,116.00, fully paid by one confirmed payment of ₹11,116.00. Later you agree to credit ₹1,180 (₹1,000 + 18% GST).

- Credited becomes ₹1,180. Paid plus credited would be ₹12,296, more than the total.
- ChefoTrack takes the extra ₹1,180 back off the payment's allocation (pending payments first, then the most recent confirmed payment). That payment now has **₹1,180 not applied**.
- Paid = ₹11,116 − ₹1,180 = ₹9,936. Balance = 11,116 − 9,936 − 1,180 = **₹0.00**, status stays **Paid**.
- The freed ₹1,180 can be [refunded](/docs/payments/refunds) or applied to another invoice of the same customer.

## Example 4: one payment across two invoices

Kalinga Residency RWA owes ₹6,116 on `INV-2026-0014` (due 12 Nov) and ₹2,950 on `INV-2026-0019` (due 30 Nov). They send ₹10,000 by NEFT.

In **Record payment**, enter ₹10,000 and click **Oldest first**: ₹6,116 goes to `INV-2026-0014` and ₹2,950 to `INV-2026-0019`. The form says "₹934.00 stays with the customer as credit, to apply later or refund." After confirmation both invoices are **Paid** and the payment shows ₹934 **Not applied**.

## What happens next

When the balance reaches ₹0 the invoice becomes **Paid**. When credit notes equal the whole total it becomes **Credited**. The customer's **Outstanding** and the **Outstanding invoices** report always use the same balance.

## Common mistakes

- Recording a payment as pending and forgetting to confirm it. Check **Payments → Pending**.
- Expecting a refund to change an invoice's balance. Refunds come only from money not applied to an invoice; they never change a balance.
- Recording an advance without linking it to the quotation or work order. Use **Record advance payment** on the quotation so it is applied when the invoice is issued.

## Troubleshooting

See [Payment balance is incorrect](/docs/troubleshooting/payment-balance-incorrect).

## Frequently asked questions

### Can the balance go below zero?

The figure can, for example on old records, and the PDF then prints **Paid in excess**. ChefoTrack normally prevents it: a payment cannot be applied beyond what the invoice can take, and a credit note on a fully paid invoice frees the extra money instead.

### Does a refund increase the balance again?

No. Refunds are made only from money that is not applied to any invoice.

### Why does the customer's statement show a different figure from one invoice's balance?

The statement is a running ledger of all invoices, payments, credit notes and refunds of that customer, including money not yet applied to an invoice. See [Customer payment history and statement](/docs/payments/customer-payment-history).
