---
id: troubleshooting-payment-balance-incorrect
title: "Payment balance is incorrect"
slug: troubleshooting/payment-balance-incorrect
category: troubleshooting
order: 81
description: "Why an invoice still shows a balance after the customer paid, why the balance went up again, or why outstanding looks too high or too low, and how to fix it."
audience: [owner, accountant, manager]
module: payments
permissions: [payments.record, payments.confirm]
status: available
keywords: [balance wrong, invoice still unpaid, payment not reflecting, payment not counted, outstanding wrong, balance not updating, paid but showing due, pending payment, advance not adjusted, balance increased, invoice reopened, overdue after payment, part paid wrong]
related: [invoices/remaining-balance, payments/payment-status, payments/apply-payments-to-invoices, payments/advance-payments, invoices/credit-notes]
reviewed: 2026-12-27
---

## Problem

An invoice shows a balance (or **Unpaid** / **Part paid** / **Overdue**) although the customer has paid, the balance went back up, or the customer's outstanding figure looks wrong.

## Possible causes

1. **The payment is still pending.** Pending payments do not reduce the balance until someone confirms them.
2. **The payment is not applied to this invoice.** It was recorded on account, against another invoice, or as an advance on a quotation that is not linked to this invoice.
3. **The advance was not applied when issuing** (the tick box was cleared, or the invoice was made directly rather than from the work order).
4. **The payment was marked Failed or Reversed** (for example a bounced cheque). Its money no longer counts and the invoice opened again.
5. **Money was taken off the invoice** from the payment page.
6. **The payment was recorded against another customer.**
7. **A credit note** reduced the balance more or less than expected.

The formula is `Balance = Grand total − confirmed payments applied − credit notes`. See [Remaining balance](/docs/invoices/remaining-balance).

## How to identify the issue

1. Open the invoice. Read the notes at the top:
   - "₹… is recorded against this invoice but not confirmed yet, so it is not counted as paid." means cause 1.
   - "This customer has ₹… received and not yet applied to an invoice." means cause 2 or 3.
2. Look at the **Payments** card on the invoice: each payment with its status. Failed or reversed ones are cause 4.
3. Open the payment from **Business → Payments** (search by customer, reference or receipt number). Check its **Status**, **Customer**, **Applied to** list and **History** (look for "Taken off", "Reversed", "Failed").
4. Look at the **Credit notes and refunds** card on the invoice.

## How to fix it

1. **Pending:** someone with *Confirm, fail or reverse payments* opens the payment and clicks **Confirm received** once the money is in the bank.
2. **Not applied:** on the invoice click **⋯ → Apply received money** (or **Apply it here**), or on the payment click **Apply to invoice**, and apply the amount.
3. **Applied to the wrong invoice:** on the payment, **Take off this invoice** (needs the confirm permission), then apply it to the right invoice.
4. **Wrong customer:** a payment cannot be moved to another customer. If it is pending, mark it **Failed** ("Recorded against the wrong customer"); if confirmed and not refunded, **Reverse** it. Then record it again for the right customer.
5. **Bounced or failed:** the balance is correct. Record the new payment when the customer pays again.
6. **Wrong credit note:** credit notes cannot be removed. If too much was credited, make a new invoice for the difference.

## Expected result

The invoice's **Paid**, **Credited** and **Balance** match the confirmed payments and credit notes, and the status is **Paid** when nothing is owed.

## When to contact support

If the Payments card shows confirmed payments that add up to the total but the invoice still shows a balance, note the invoice and payment numbers and contact ChefoTech support: phone/WhatsApp **+91 99381 79834** (or +91 97777 05759), e-mail **chefoindia25@gmail.com**.
