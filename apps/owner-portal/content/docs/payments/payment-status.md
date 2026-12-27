---
id: payments-status
title: "Payment status: pending, confirmed, failed, reversed and refunded"
slug: payments/payment-status
category: payments
order: 20
description: "What each payment status means in ChefoTrack, how to confirm a pending payment, mark it failed, and reverse a confirmed payment such as a bounced cheque, and what each change does to invoice balances."
audience: [owner, accountant, manager]
module: payments
permissions: [payments.view, payments.confirm]
status: available
keywords: [payment status, pending payment, confirm payment, confirmed payment, failed payment, reverse payment, payment reversal, bounced cheque, cheque bounce, cheque returned, dishonoured cheque, upi failed, chargeback, refunded payment, verify payment, payment approval, payment not counted]
related: [payments/record-payment, payments/apply-payments-to-invoices, payments/refunds, payments/payment-receipts, invoices/remaining-balance, troubleshooting/payment-balance-incorrect]
reviewed: 2026-12-27
---

This article explains the five payment statuses and how to move a payment from one to another: confirming it, marking it failed, or reversing it.

## What it does

Every payment has one status:

| Status | Meaning | Counts as received? | Reduces invoice balances? | Receipt |
|---|---|---|---|---|
| **Pending** | Recorded, not yet checked in the bank or cash | No | No (it reserves its share of the invoice) | No receipt number; the PDF is not available from the payment page |
| **Confirmed** | The money is in your account or cash is in hand | Yes | Yes | **Payment receipt** with a `REC-` number |
| **Failed** | Was pending and never arrived | No, never | No; its reserved share is freed | No |
| **Reversed** | Was confirmed, then taken back (a bounced cheque, money returned by the bank) | No longer | No longer; the invoices open again | Keeps its receipt number; the PDF now prints as **PAYMENT ACKNOWLEDGEMENT** marked **REVERSED** |
| **Refunded** | Confirmed, and refunds now add up to the whole amount | Shown as refunded | No: refunds come only from money not applied to invoices | Receipt status reads **REFUNDED** (a partly refunded payment's receipt reads **PARTLY REFUNDED**) |

```flow
Pending -> Confirmed -> Refunded
Pending -> Failed
Confirmed -> Reversed
```

A payment that is partly refunded stays **Confirmed**; its refunded amount is shown on it.

## Why use it

The two-step record-then-confirm flow lets anyone who takes the money (for example a Manager on site) record it at once, while only someone who can check the bank decides that it counts.

## Who can use it

- See payments: *View payments* (`payments.view`). Owner, Accountant, Manager by default.
- **Confirm received**, **Failed**, **Reverse**: *Confirm, fail or reverse payments* (`payments.confirm`). Owner and Accountant by default. A Manager cannot.

## Before you start

Check your bank statement, UPI app or cash box so you know whether the money really arrived.

## Where to find it

**Sidebar → Business → Payments →** filter **Pending** (or click the **Waiting to be confirmed** card) **→** open the payment.

People with the confirm permission also get an in-app notification "Payment to confirm: Rs. … from *customer*" each time a payment is recorded as pending.

<!-- screenshot: /business/payments/[id] | Pending payment page with the Failed and Confirm received buttons -->
![Screenshot of the Payment page in the ChefoTrack Owner portal](/docs-assets/portal/payment-detail.webp "Payment — shown with an example company")

## Step by step: confirm a pending payment

1. Open the payment. It says "Not confirmed yet, so it is not counted as received and does not reduce any invoice balance."
2. Click **Confirm received**. The dialog **Confirm the money was received** opens.
3. Check or correct the **Reference** (the UTR, cheque or transaction number as seen in the bank).
4. Optional: add a **Note**, for example "Seen in the bank statement".
5. Click **Confirm**.

The payment gets its receipt number, the invoices it is applied to are recalculated, and the receipt PDF becomes available.

## Step by step: mark a pending payment failed

Use this when the money never came: a UPI payment that did not go through, a cheque you never deposited, a payment entered by mistake.

1. Open the pending payment and click **Failed**.
2. Under **What happened**, type the reason (at least 3 characters), for example "UPI shows failed in the customer's app".
3. Click **Mark failed**.

"It is kept on record, never counted, and anything it was applied to is freed." A confirmed payment cannot be marked failed: "A confirmed payment cannot be marked failed. Reverse it instead (for example, a bounced cheque)."

## Step by step: reverse a confirmed payment (bounced cheque)

1. Open the confirmed payment and click **Reverse**.
2. Type the **Reason**, for example "Cheque 004512 returned, insufficient funds".
3. Click **Reverse payment**.

The money comes off every invoice it was applied to and "The invoices it paid open again." Reversing is not possible once any refund has been made from the payment ("Part of this payment was refunded, so it cannot be reversed."), and the **Reverse** button is hidden then.

## Example

On 3 December you record a ₹3,000 cheque from Kalinga Residency RWA against `INV-2026-0014` (balance ₹6,116) as **pending**.

- 3 December: balance still ₹6,116. The invoice notes "₹3,000.00 is recorded against this invoice but not confirmed yet".
- 6 December, cheque clears: **Confirm received**. Receipt `REC-2026-0035`. Balance ₹3,116, **Part paid**.
- 9 December, the bank returns the cheque: **Reverse** with the reason. Balance back to ₹6,116. If the due date has passed, the invoice shows **Overdue**.
- The customer pays again by NEFT: record a new payment.

## What happens next

- Every change is written to the payment's **History** (Recorded, Confirmed, Failed, Reversed, with who did it and when) and to the audit log.
- Invoices are recalculated in the same step, so their status and balance are right straight away.
- Failed and reversed payments appear under **Failed / reversed** and in the **Failed or reversed** count on the payments page. They are left out of all received totals and reports.

## Common mistakes

- Confirming a cheque on the day it is received. Wait until it clears.
- Marking failed a payment that was actually received but entered with the wrong amount. Failed is correct here too: mark it failed with the reason "Wrong amount entered" and record it again correctly.
- Trying to reverse a payment that was partly refunded. Not possible; contact support if a refunded payment later bounces.

## Troubleshooting

- "This payment is already confirmed." (or failed, reversed, refunded): someone else changed it first. Reload the page.
- "This payment is not confirmed yet: mark it failed instead.": a pending payment is marked **Failed**, not reversed.
- See [Payment balance is incorrect](/docs/troubleshooting/payment-balance-incorrect).

## Frequently asked questions

### Can a failed or reversed payment be made confirmed again?

No. Record a new payment. The old one stays on record for the audit trail.

### Does a reversed payment keep its receipt number?

Yes. The receipt number stays with the payment; new receipts never reuse it.

### Who is told when a payment is waiting?

Everyone whose role has *Confirm, fail or reverse payments* gets an in-app notification.
