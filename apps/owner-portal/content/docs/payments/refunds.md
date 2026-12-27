---
id: payments-refunds
title: "Refund money to a customer"
slug: payments/refunds
category: payments
order: 60
description: "How to record a refund in ChefoTrack: which money can be refunded, the credit-note-then-refund flow for billed money, refund numbers (RF-2026-0001), and the Refunds list and report."
audience: [owner, accountant]
module: payments
permissions: [refunds.manage]
status: available
keywords: [refund, refund money, return money, give back payment, excess payment refund, overpayment, refund advance, cancel job refund, RF-2026-0001, refund after credit note, money back, paisa wapas]
related: [invoices/credit-notes, payments/apply-payments-to-invoices, payments/payment-status, payments/financial-reports, payments/advance-payments]
reviewed: 2026-12-27
---

This article shows how to record money you paid back to a customer, and what to do first when that money is already on an invoice.

## What it does

A refund records that you returned part or all of a **confirmed** payment to the customer. It gets its own number (for example `RF-2026-0004`), date, method ("Paid back by"), reference and reason, and is linked to the payment it came from. The person who records it is saved as **Approved by**.

Refunds can come **only from money not applied to any invoice**:

```
Refundable = Payment amount − applied to invoices − already refunded
```

So a refund never changes an invoice balance. To refund money that paid an invoice, first free it:

- issue a [credit note](/docs/invoices/credit-notes) on the invoice (the right way when the customer is owed money back for billed work), or
- take the money off the invoice if it was applied by mistake (see [Apply payments to invoices](/docs/payments/apply-payments-to-invoices#step-by-step-take-money-off-an-invoice)).

ChefoTrack records the refund; it does not send the money. Pay it back yourself by bank, UPI or cash.

## Why use it

Typical cases: an advance for a job that was called off, a customer who paid twice, or an overcharge corrected with a credit note.

## Who can use it

*Refund money* (`refunds.manage`). The owner and the Accountant role have it by default.

## Before you start

- The payment is **Confirmed**.
- Part of it is not applied to any invoice. The payment page shows "₹… of this payment is not applied to any invoice yet. Apply it to an invoice, or refund it."

## Where to find it

**Sidebar → Business → Payments →** open the payment **→ Refund**

All refunds: **Sidebar → Business → Credit notes & refunds → Refunds**.

<!-- screenshot: /business/payments/[id] | Refund money dialog with Amount, Date, Paid back by, Reference and Reason -->
![Screenshot of the Payment page in the ChefoTrack Owner portal](/docs-assets/portal/payment-detail.webp "Payment — shown with an example company")

## Step by step

1. Open the payment and click **Refund**. The **Refund money** dialog says "Up to ₹… (the part of this payment not applied to an invoice). To refund billed money, issue a credit note on the invoice first."
2. Check the **Amount** (filled with the whole free amount).
3. Check the **Date** (today by default; not in the future).
4. Choose **Paid back by** (a payment method).
5. Enter the **Reference**, for example the UTR of your transfer.
6. Type the **Reason** (at least 3 characters).
7. Click **Record refund**.

## Fields explained

| Field | What to enter | Required | Notes |
|---|---|---|---|
| Amount | Amount paid back, in ₹ | Yes | No more than the free amount |
| Date | When you paid it back | No | Today by default |
| Paid back by | Method | Yes | From your payment methods |
| Reference | UTR, cheque number… | No | |
| Reason | Why | Yes | Shown in the refunds list and report |

## Example

`INV-2026-0014` (₹11,116) is fully paid by `PAY-2026-0042`. You agree to take ₹1,180 off (₹1,000 + 18% GST) because one unit was not installed, and the customer wants the money back.

1. On the invoice, **⋯ → Credit note**, part of the invoice, ₹1,000 before GST at 18%, reason "One unit not installed". `CN-2026-0003` for ₹1,180. The invoice stays **Paid**; ₹1,180 is freed on `PAY-2026-0042`.
2. Open `PAY-2026-0042`, click **Refund**, amount ₹1,180, paid back by UPI, reference of your transfer, reason "Refund against CN-2026-0003".
3. `RF-2026-0004` is recorded.

## What happens next

- The payment's **Refunded** figure goes up and the refund is listed in its **Refunds** card. When refunds equal the whole payment, its status becomes **Refunded**.
- The payment's history records the refund; the audit log records who did it.
- The **Received** card on the payments page shows confirmed money after refunds.
- The refund appears in the **Refunds** report, the **Payments received** report (**Refunded** column), the **Payment methods** report and the customer's statement ("Refund paid to you").
- A payment with any refund can no longer be reversed.

## Common mistakes

- Trying to refund money that is still on an invoice: "All of this payment is applied to invoices. Issue a credit note on the invoice first; that frees the money to refund."
- Refunding a pending payment: "Only money that was received and confirmed can be refunded."

## Troubleshooting

- The **Refund** button is not shown: the payment is not confirmed, nothing is free on it, or you do not have *Refund money*.
- "Only Rs. … of this payment is not applied to an invoice. To refund more, first issue a credit note on the invoice (that frees the money), or take the money off the invoice.": reduce the amount or free more money first.

## Frequently asked questions

### Can I cancel a refund?

No. Refunds are permanent records.

### Does a refund have a PDF?

No. Refunds are listed on screen and in the Refunds report (PDF, Excel or CSV). The credit note, if any, has its own PDF.
