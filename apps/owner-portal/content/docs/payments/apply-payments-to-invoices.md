---
id: payments-apply-to-invoices
title: "Apply payments to invoices (allocation)"
slug: payments/apply-payments-to-invoices
category: payments
order: 30
description: "How ChefoTrack links money to invoices: applying one payment to several invoices, several payments to one invoice, money held on account, the Oldest first fill, the over-allocation guard, and taking money off an invoice."
audience: [owner, accountant, manager]
module: payments
permissions: [payments.record, payments.confirm]
status: available
keywords: [apply payment, allocate payment, payment allocation, adjust payment against invoice, on account, unapplied money, customer credit, advance adjustment, knock off, settle invoice, split payment, one payment many invoices, take payment off invoice, unallocate, excess payment]
related: [payments/record-payment, payments/payment-status, invoices/remaining-balance, payments/refunds, payments/advance-payments]
reviewed: 2026-12-27
---

This article explains how a payment is applied to one or more invoices, how to apply money that was recorded earlier without an invoice, and how to take it off an invoice again.

## What it does

A payment has an amount; its **allocations** say how much of it goes to which invoice. Whatever is not applied stays with the customer as **Not applied** money (customer credit) that you can apply later or [refund](/docs/payments/refunds).

```
Not applied = Amount − applied to invoices − refunded
```

Rules ChefoTrack enforces:

- A payment can be applied only to invoices of **the same customer**.
- Only **issued** invoices that are **Unpaid** or **Part paid** (including overdue ones) can receive money.
- An invoice can never take more than `Grand total − Credited − money already applied` (pending and confirmed payments both count here). Otherwise: "Invoice INV-… can take at most Rs. … more (other payments already cover the rest)."
- You cannot apply more than the payment's **Not applied** amount.
- Pending payments can be applied, but reduce the balance only once confirmed.

## Why use it

Correct allocation is what makes each invoice show the right **Paid** and **Balance**, and what makes the customer's outstanding and the ageing report correct.

## Who can use it

- Apply money (while recording, or later): *Record payments* (`payments.record`).
- Take money off an invoice: *Confirm, fail or reverse payments* (`payments.confirm`), because it can turn a paid invoice back into an unpaid one. The **Take off this invoice** button shows only to people with this permission. By default the owner and the **Accountant** have it; the **Manager** can apply money but not take it off.

## Before you start

The invoice is issued and still has a balance. The payment is **Pending** or **Confirmed** and has money not applied.

## Where to find it

- While recording: **Record payment → Apply to invoices**.
- From the payment: **Business → Payments →** open the payment **→ Apply to invoice**.
- From the invoice: **Business → Invoices →** open the invoice **→ ⋯ → Apply received money** (shown when this customer has money not applied). The note "This customer has ₹… received and not yet applied to an invoice. **Apply it here**" also opens it (this note counts confirmed money only).
- Take off: on the payment page, in the **Applied to** card, the button **Take off this invoice** next to each invoice.

<!-- screenshot: /business/invoices/[id] | Apply received money dialog listing the customer's payments with Free and Apply columns -->
![Screenshot of the Invoice page in the ChefoTrack Owner portal](/docs-assets/portal/invoice-detail.webp "Invoice — shown with an example company")

## Step by step: apply from the payment

1. Open the payment. If part of it is free, the page says "₹… of this payment is not applied to any invoice yet. Apply it to an invoice, or refund it."
2. Click **Apply to invoice**. The **Apply to invoices** dialog lists this customer's open invoices with their due dates and balances, already filled oldest first.
3. Change the amounts if needed.
4. Click **Apply ₹…**. You see "Applied".

## Step by step: apply from the invoice

1. Open the invoice and click **⋯ → Apply received money**.
2. The dialog lists every payment of this customer with money free (**Payment**, **Free**, **Apply**), filled in up to the invoice balance.
3. Change the amounts if needed and click **Apply ₹…**.

## Step by step: take money off an invoice

1. Open the payment. In **Applied to**, click **Take off this invoice** next to the invoice.
2. Type the **Reason**, for example "Applied to the wrong invoice".
3. Click **Take off**. "The amount becomes free on this payment, to apply elsewhere or refund."

The invoice's balance goes back up and its status is recalculated. The allocation is kept on the payment as released, with the reason, so the history is complete.

## Example

Bhubaneswar Dental Clinic pays ₹20,000 by NEFT on 10 December. Open invoices:

| Invoice | Due | Balance |
|---|---|---|
| INV-2026-0008 | 15 Nov | ₹7,080.00 |
| INV-2026-0017 | 5 Dec | ₹9,440.00 |
| INV-2026-0023 | 24 Dec | ₹5,900.00 |

**Oldest first** (by due date) fills ₹7,080 + ₹9,440 = ₹16,520, then ₹20,000 − ₹16,520 = ₹3,480 to `INV-2026-0023`. Result after confirming: the first two are **Paid**, `INV-2026-0023` is **Part paid** with ₹5,900 − ₹3,480 = **₹2,420** left, and nothing is left unapplied.

If the clinic had paid ₹25,000, all three would be paid (₹22,420) and ₹2,580 would stay as **Not applied**: "₹2,580.00 stays with the customer as credit, to apply later or refund."

## What happens next

- An **On account** payment becomes **Against invoice** the first time it is applied. An **Advance** keeps its type.
- Each invoice's balance and status update immediately (for confirmed payments).
- The payment's history records "Applied" with the amounts, or "Taken off" with the invoice and reason.

## Common mistakes

- Applying a pending payment and expecting the invoice to show as paid. It shows the pending amount in a note, but the balance waits for confirmation.
- Trying to apply one customer's payment to another customer's invoice. Not allowed; record it against the right customer.

## Troubleshooting

- "Invoice INV-… can take at most Rs. … more (other payments already cover the rest).": a pending payment may already be reserving part of the invoice. Confirm it, mark it failed, or take it off.
- "You are applying Rs. … but only Rs. … of this payment is free.": reduce the amounts.
- "Issue the invoice before applying money to it.": the invoice is still a draft.
- "Invoice INV-… is paid; nothing more can be applied." (or cancelled, credited): choose an open invoice.
- "Invoice INV-… is for another customer.": a payment can only go to its own customer's invoices.
- See [Payment balance is incorrect](/docs/troubleshooting/payment-balance-incorrect).

## Frequently asked questions

### What happens to money not applied to any invoice?

It stays on the payment as **Not applied**. The customer page and the customer's open invoices show it, so it can be applied later. It can also be refunded. In the **Payments received** report it appears in the **Unapplied** column.

### Can I apply a failed or reversed payment?

No. Only pending and confirmed payments can be applied.

### Is there automatic allocation?

Only for advances at issue time (see [Issue an invoice](/docs/invoices/issue-invoice#how-advances-are-applied)) and the **Oldest first** suggestion. Otherwise you choose the amounts.
