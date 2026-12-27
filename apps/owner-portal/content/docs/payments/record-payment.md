---
id: payments-record
title: "Record a payment from a customer"
slug: payments/record-payment
category: payments
order: 10
description: "How to record money received in ChefoTrack: full, partial and on-account payments, payment methods (Cash, UPI, Bank transfer, NEFT / RTGS, Cheque, Card, Other), references, applying to invoices, pending versus received, and duplicate protection."
audience: [owner, accountant, manager]
module: payments
permissions: [payments.record, payments.confirm]
status: available
keywords: [record payment, receive payment, payment entry, customer paid, upi payment, cash payment, cheque payment, neft, rtgs, bank transfer, utr number, partial payment, part payment, full payment, payment against invoice, on account payment, payment methods, money received, paisa mila, payment add]
related: [payments/payment-status, payments/apply-payments-to-invoices, payments/advance-payments, payments/payment-receipts, invoices/remaining-balance, settings/billing-settings, troubleshooting/payment-balance-incorrect]
reviewed: 2026-12-27
---

This article shows how to record money a customer has paid you, and how ChefoTrack decides whether it counts yet.

```video
title: Record a payment from a customer
src: /docs-assets/video/record-payment.mp4
captions: /docs-assets/video/record-payment.vtt
poster: /docs-assets/video/record-payment.webp
duration: 0:33
transcript: Business → Payments → Record payment.
Choose the customer. Their unpaid invoices are listed.
Enter the amount, date and how they paid.
Money is first recorded as pending, until you confirm it has arrived.
Confirm it when the money is in your bank. The receipt is numbered then.
```

## What it does

A payment record says: this customer paid this amount, on this date, by this method, with this reference. Each payment gets a number such as `PAY-2026-0042`.

A payment is one of three types, set automatically:

| Type (as shown) | When |
|---|---|
| **Against invoice** | You applied it to one or more invoices while recording it |
| **Advance** | You recorded it from a quotation (**Record advance payment**) before the work is billed |
| **On account** | Neither: the money is held for the customer to apply later or refund |

A payment is saved either as **pending** (recorded, not yet checked in the bank) or as **received** (confirmed). Only confirmed money counts as received, reduces invoice balances and gets a receipt number such as `REC-2026-0031`. See [Payment status](/docs/payments/payment-status).

## Why use it

- Invoice balances, outstanding and overdue figures, customer statements and reports all come from payment records.
- Keeping pending and confirmed apart means an uncleared cheque or an unverified UPI screenshot never shows as money in the bank.

## Who can use it

| Action | Permission | Default roles |
|---|---|---|
| Record a payment (as pending) | *Record payments* (`payments.record`) | Owner, Accountant, Manager |
| Record it as already received, or confirm it later | *Confirm, fail or reverse payments* (`payments.confirm`) | Owner, Accountant |

A Manager can record payments but they stay **pending** until the owner or an accountant confirms them. The form says "It is recorded as pending. Someone with the "Confirm payments" permission confirms it."

## Before you start

- **Quotation & Billing** is on under **Settings → Modules & features**.
- The customer exists.
- To apply the payment to an invoice, the invoice is issued and still has a balance.
- The method you need is switched on in **Billing settings → Payment methods and lists**.

## Where to find it

- **Sidebar → Business → Payments → Record payment**
- On an invoice: **Record payment** (fills in the customer, the invoice and its balance less money already pending on it)
- On a customer's page: **Record payment**
- On **Business overview**: **Record payment**
- For an advance, on a quotation: **⋯ → Record advance payment**. See [Advance payments](/docs/payments/advance-payments).

<!-- screenshot: /business/payments | Record payment dialog with Apply to invoices, the Oldest first button and the "The money is in our account" tick box -->
![Screenshot of the Payments page in the ChefoTrack Owner portal](/docs-assets/portal/payments.webp "Payments — shown with an example company")

## Step by step

1. Click **Record payment**.
2. Choose the **Customer**.
3. Enter the **Amount** received in rupees.
4. Check **Date received** (today by default; it cannot be in the future).
5. Choose the **Method**.
6. Enter the **Reference**: the UTR or transaction ID for UPI and bank transfers, the cheque number and bank for a cheque. Optional for cash.
7. Under **Apply to invoices** (shown when the customer has unpaid invoices), enter how much goes to each invoice, or click **Oldest first** to fill the invoices with the earliest due date first. Anything not applied "stays with the customer as credit, to apply later or refund."
8. Optional: add **Notes**.
9. If you have the confirm permission, **The money is in our account (or cash is in hand)** is already ticked. Keep it ticked when the money is really in your account (or cash is in hand); untick it to record the payment as pending and confirm it later.
10. Click **Record as received** (ticked) or **Record as pending** (not ticked).

You see "Payment PAY-… recorded and confirmed (receipt REC-…)" or "Payment PAY-… recorded. It counts once confirmed."

## Fields explained

| Field | What to enter | Required | Notes |
|---|---|---|---|
| Customer | Who paid | Yes | One payment belongs to one customer |
| Amount | Amount received, in ₹ | Yes | More than 0 |
| Date received | The day the money came in | No | Today by default; not in the future |
| Method | How it was paid | Yes | First method in your list is pre-selected |
| Reference | UTR, transaction ID, cheque number and bank | No | Up to 120 characters. Used to catch the same payment entered twice |
| Apply to invoices | Amount per open invoice | No | No more than the payment, and no more than each invoice's balance |
| Notes | Anything useful | No | Prints on the receipt |
| The money is in our account (or cash is in hand) | Ticked already; untick to record as pending | No | Only shown with `payments.confirm` |

## Payment methods

The methods offered come from **Billing settings → Payment methods and lists**. ChefoTrack starts with:

| Method | Typical reference |
|---|---|
| **Cash** | None needed |
| **UPI** | The 12-digit UPI transaction / UTR number |
| **Bank transfer** | The UTR or transaction ID |
| **NEFT / RTGS** | The UTR number |
| **Cheque** | Cheque number and bank, for example "004512, SBI Saheed Nagar" |
| **Card** | The card slip or transaction ID |
| **Other** | Whatever identifies the payment |

You can rename them, switch them off, or add your own (for example "Razorpay"). At least one must stay on. ChefoTrack does not connect to a bank, UPI app or payment gateway: every payment is entered by a person.

## Full, partial and multiple payments

- **Full payment**: apply the whole invoice balance. The invoice becomes **Paid** once the payment is confirmed.
- **Partial payment**: apply less than the balance. The invoice becomes **Part paid** once confirmed; record the rest later as another payment.
- **One payment for several invoices**: enter an amount against each invoice (or use **Oldest first**).
- **Several payments for one invoice**: record each payment separately and apply each to the same invoice. ChefoTrack never lets the total applied exceed the invoice total less credit notes.

## Duplicate protection

If a payment from the same customer with the **same amount and the same reference** already exists (and is not failed or reversed), ChefoTrack stops and shows "A payment with this reference and amount is already recorded (PAY-…). Record it anyway only if it really is a second payment." Click **It is a second payment: record it** only if it really is. Saving twice from the same open form (for example a double click or a slow network) never creates two payments.

## Example

Kalinga Residency RWA owes ₹6,116 on `INV-2026-0014`. Their treasurer sends ₹6,116 by UPI and shares the UTR 412345678901.

1. Open `INV-2026-0014` and click **Record payment**. Customer, invoice and ₹6,116 are filled in.
2. **Method**: UPI. **Reference**: 412345678901.
3. You checked the bank app, so keep **The money is in our account** ticked and click **Record as received**.

Result: `PAY-2026-0042`, receipt `REC-2026-0031`, type Against invoice, status Confirmed. The invoice shows Paid ₹11,116, Balance ₹0, status **Paid**.

## What happens next

- **Pending**: everyone with the *Confirm, fail or reverse payments* permission gets an in-app notification "Payment to confirm". The payment reserves its share of the invoices but does not reduce their balances.
- **Received (confirmed)**: a receipt number is given, invoice balances drop, and the receipt PDF is available. See [Payment receipts](/docs/payments/payment-receipts).
- The payment's history records **Recorded** (and **Confirmed**) and "Applied to invoice"; the invoice's payment list shows it.

## The payments list

**Business → Payments** shows three cards: **Received** (confirmed money, after refunds), **Waiting to be confirmed** (click to filter) and **Failed or reversed** (count). Filters: **All**, **Pending**, **Confirmed**, **Failed / reversed**, **Refunded**, a method list, dates and a search box. Columns: **Payment** (with receipt number), **Customer**, **Date**, **Method**, **Type**, **Status**, **Amount**.

## Common mistakes

- Leaving "The money is in our account" ticked for a UPI screenshot you have not checked in the bank. Untick it, record it as pending, and confirm when you see the money.
- Recording a cheque as received on the day you get it. Record it as pending and confirm when it clears.
- Leaving the reference empty for UPI or bank transfers, which turns off duplicate protection for that payment.
- Recording an advance with **Record payment** instead of **Record advance payment** on the quotation. It then becomes **On account** and is not applied automatically at invoicing.

## Troubleshooting

- "A payment cannot be dated in the future.": change **Date received**.
- "Choose a payment method from the list.": the method no longer exists in Billing settings. Choose another method. (A method that is switched off is only hidden from the list.)
- "Invoice INV-… can take at most Rs. … more (other payments already cover the rest).": another payment (often a pending one) already covers part of the invoice.
- "You can record this payment as pending; someone with the "Confirm payments" permission confirms it.": you do not have the confirm permission.
- See [Payment balance is incorrect](/docs/troubleshooting/payment-balance-incorrect).

## Frequently asked questions

### Can I edit a payment after saving it?

No. Amount, date, method and customer cannot be changed. While it is pending, mark it **Failed** with a reason and record it again. Once confirmed, **Reverse** it (if no refund was made from it) and record it again. The reference can be corrected when confirming.

### Can I delete a payment?

No. Payments are never deleted; failed and reversed payments stay on record and are not counted.

### Does ChefoTrack collect payments online?

No. It records payments made outside ChefoTrack. The invoice PDF can show a UPI QR code for the balance and your bank details, so the customer can pay you directly.
