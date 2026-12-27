---
id: payments-advance
title: "Advance payments on quotations and work orders"
slug: payments/advance-payments
category: payments
order: 40
description: "How to ask for and record an advance in ChefoTrack: the advance on a quotation (percent or fixed), recording it with Record advance payment, seeing it on the work order, and how it is applied automatically when the invoice is issued."
audience: [owner, accountant, manager]
module: payments
permissions: [payments.record, payments.confirm]
status: available
keywords: [advance payment, advance, token amount, booking amount, deposit, mobilisation advance, advance against quotation, advance on work order, advance adjustment, adjust advance in invoice, 50 percent advance, advance receipt, upfront payment]
related: [payments/record-payment, invoices/issue-invoice, invoices/remaining-balance, payments/payment-status, settings/billing-settings]
reviewed: 2026-12-27
---

This article shows how to record an advance against a quotation and how ChefoTrack takes it off the final invoice automatically.

## What it does

An advance is money received **before** the work is billed. In ChefoTrack it is a payment of type **Advance**, linked to the quotation (and to its work order, if one exists). It stays unapplied until the invoice for that quotation or work order is issued; then it is applied to the invoice automatically.

A quotation can also **ask** for an advance. The quotation editor has **Advance on acceptance** (**No advance**, **Percentage** or **Fixed amount**); the default comes from **Billing settings → Defaults → Advance asked on quotations**. The amount asked is printed on the quotation PDF as "Advance on acceptance (50%)" (with a UPI QR code for it when a UPI ID is saved) and pre-fills the advance payment.

## Why use it

- The customer gets a receipt for the advance at once (once it is confirmed).
- You never have to remember to deduct it: the invoice PDF shows "Less: advance received" and the balance due.

## Who can use it

*Record payments* (`payments.record`) to record it; *Confirm, fail or reverse payments* (`payments.confirm`) to record it as received or confirm it later.

## Before you start

The quotation's status is **Sent**, **Viewed** or **Approved**. Drafts and rejected, expired or converted quotations do not show the option.

## Where to find it

**Sidebar → Business → Quotations →** open the quotation **→ ⋯ (More actions) → Record advance payment**

The work order page lists the advances in its money card, with an **Advance received** total of confirmed advances (after refunds).

<!-- screenshot: /business/quotations/[id] | Quotation More actions menu with Record advance payment -->
![Screenshot of the Quotation page in the ChefoTrack Owner portal](/docs-assets/portal/quotation-detail.webp "Quotation — shown with an example company")

## Step by step

1. Open the quotation and click **⋯ → Record advance payment**.
2. The **Record advance payment** dialog opens with the customer and, if the quotation asks for one, the advance amount filled in. The note says "This is an advance against the quotation or work order. It is applied to the invoice automatically when the invoice is issued."
3. Check **Amount**, **Date received**, **Method** and **Reference**.
4. **The money is in our account (or cash is in hand)** is ticked already: click **Record as received**. If you still have to check the bank or the cheque, untick it and click **Record as pending**.

There is no **Apply to invoices** section here, because the work is not billed yet.

## How the advance reaches the invoice

```flow
Advance recorded on quotation -> Quotation converted to work order -> Work completed -> Make invoice -> Issue invoice -> Advance applied
```

When you issue the invoice with **Apply advances taken on the linked quotation or work order** ticked (the default), ChefoTrack takes this customer's payments linked to the invoice's quotation or work order that still have money free, confirmed ones first and then pending ones, oldest first, and applies them up to the invoice total. See [Issue an invoice](/docs/invoices/issue-invoice#how-advances-are-applied).

## Example

Quotation `QUO-2026-0052` for Kalinga Residency RWA: total ₹11,800, **Advance on acceptance** 50% = ₹5,900.

1. The RWA pays ₹5,900 by UPI. Record advance payment, tick confirmed: `PAY-2026-0040`, receipt `REC-2026-0029`, type Advance.
2. The quotation is approved and converted to `WO-2026-0031`. Its page shows **Advance received ₹5,900.00**.
3. On site, one extra item is approved; the invoice made from the completed work order totals ₹12,980.
4. Issue: the advance is applied. Paid ₹5,900, balance ₹12,980 − ₹5,900 = **₹7,080**, status Part paid. The PDF shows "Less: advance received - Rs. 5,900.00".

If the final invoice had been smaller than the advance, for example ₹5,000, only ₹5,000 would be applied and ₹900 would stay free on the advance payment, to refund or apply to another invoice.

## What happens next

- The advance appears in **Business → Payments** with type **Advance**, and in the **Payments received** report (with **Type** "Advance") once confirmed.
- Until invoiced, it shows as money not applied on the customer's page.

## Common mistakes

- Recording the advance from **Business → Payments → Record payment** instead of from the quotation. It is then **On account**, not linked to the quotation, and is not applied automatically; use **Apply received money** on the invoice instead.
- Unticking the advance box when issuing and forgetting to apply it later.

## Troubleshooting

- The advance was not applied when issuing: check that the invoice was made from the work order of that quotation (a direct invoice has no link), and that the advance was not failed or reversed. Apply it by hand with **⋯ → Apply received money**.
- See [Payment balance is incorrect](/docs/troubleshooting/payment-balance-incorrect).

## Frequently asked questions

### Can I record an advance on a work order directly?

The portal records advances from the quotation. If the quotation already has a work order, the advance is linked to that work order too. A work order made without a quotation has no advance button; record the money as a normal payment and apply it to the invoice later.

### Can I refund an advance if the job is called off?

Yes, if it is confirmed and not applied to an invoice. Open the payment and click **Refund**. See [Refunds](/docs/payments/refunds).

### Is GST charged on the advance?

ChefoTrack records advances as payments, not as tax documents. It does not issue a GST receipt voucher or calculate GST on advances; the GST is on the invoice.
