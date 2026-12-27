---
id: invoices-issue
title: "Issue an invoice and how invoice numbers work"
slug: invoices/issue-invoice
category: invoices
order: 40
description: "What issuing an invoice does in ChefoTrack: it gets the next number (INV-2026-0001), is locked, and advances from the quotation or work order are applied. Numbering rules, dates and due dates explained."
audience: [owner, accountant]
module: invoices
permissions: [invoices.issue]
status: available
keywords: [issue invoice, finalise invoice, finalize invoice, invoice number, invoice numbering, INV-2026-0001, number series, next invoice number, invoice date, due date, apply advance, advance adjustment, lock invoice, invoice prefix, financial year numbering]
related: [invoices/create-invoice, invoices/remaining-balance, payments/record-payment, settings/billing-settings, invoices/cancel-invoice, invoices/credit-notes]
reviewed: 2026-12-27
---

This article explains what happens when you issue a draft invoice, how its number is chosen, and how advances are applied to it.

## What it does

Issuing turns a **draft** into a real invoice:

- It gets the **next invoice number** of your invoice series, for example `INV-2026-0001`.
- Its lines, amounts, customer and GST are **locked**. From now on it is corrected only with a [credit note](/docs/invoices/credit-notes), or [cancelled](/docs/invoices/cancel-invoice) while no confirmed money is applied.
- It starts to count: in Outstanding and Overdue, in the dashboards and in the financial reports.
- Advances recorded against its quotation or work order are **applied** to it (unless you untick that).

## Why use it

A draft is invisible to your accounts. Only an issued invoice can be paid, e-mailed, reminded about or credited.

## Who can use it

Needs *Issue, cancel and credit invoices* (`invoices.issue`). The owner and the Accountant role have it by default.

## Before you start

- The draft is correct. Check it on screen and with **PDF**.
- The total is more than zero.
- If you are registered for GST and the invoice has GST, your **GSTIN** is saved in **Billing settings → Business**. Without it, issuing is refused.

## Where to find it

**Sidebar → Business → Invoices →** open the draft **→ Issue invoice**

<!-- screenshot: /business/invoices/[id] | Issue the invoice dialog with the invoice date and the Apply advances tick box -->
![Screenshot of the Invoice page in the ChefoTrack Owner portal](/docs-assets/portal/invoice-detail.webp "Invoice — shown with an example company")

## Step by step

1. Open the draft invoice.
2. Click **Issue invoice**. The **Issue the invoice** dialog shows the total and the customer.
3. Check the **Invoice date**. Change it if the invoice should carry another date.
4. Leave **Apply advances taken on the linked quotation or work order** ticked to use advances now, or untick it to apply money later by hand.
5. Click the button **Issue INV-…**. It shows the number the invoice will get.
6. A message confirms "Issued as INV-…", with "; advance applied" when an advance was used.

## How the number is chosen

The number is built from your invoice series under **Billing settings → Numbering**:

`Prefix` + `Year` + `Running number`, joined by the separator.

| Part | Default | Choices |
|---|---|---|
| Prefix | `INV` | Up to 12 letters, numbers, `-`, `/` or `_` |
| Year | Calendar year, `2026` | Financial year `2026-27`, Short FY `26-27`, Calendar year `2026`, No year |
| Separator | `-` | `-`, `/`, `_` or none |
| Digits | 4 (`0001`) | 1 to 8 |
| Start at | 1 | Any number from 1 |

Rules:

- **The year comes from the invoice date**, not from today. An invoice dated 28 March 2027 with financial-year numbering (year starting April) gets `INV-2026-27-…`.
- **Each prefix and year has its own counter.** With the default calendar-year numbering the counter starts again at `0001` on the first invoice dated in a new year (`INV-2027-0001`).
- **Numbers only go up.** A number is used once, inside the same database transaction as the issue, so two people issuing at the same moment never get the same number.
- **Cancelled invoices keep their number** and the number is never given again.
- **Drafts never use a number**, so deleting or cancelling drafts does not leave gaps.
- Changing the prefix or the year style starts a new sequence. **Start at** can move a sequence forward but never back below a number already used.

Payments (`PAY-`), receipts (`REC-`), credit notes (`CN-`), refunds (`RF-`), quotations (`QUO-`) and work orders (`WO-`) have their own series in the same table.

## Invoice date and due date

- The invoice date defaults to the day you created the draft, in your company's time zone. You can change it in the draft or in the issue dialog.
- The due date defaults to the invoice date plus **Invoices are due after (days)** (Billing settings → Defaults; 7 days to start with, 0 means due on the invoice date).
- The due date can never be before the invoice date. If you move the invoice date in the issue dialog to after the due date, the due date is reset to the new invoice date plus the default days.
- An invoice becomes **Overdue** from the day after its due date while a balance is left.

## How advances are applied

When **Apply advances taken on the linked quotation or work order** is ticked, ChefoTrack looks for payments from the same customer that were recorded against this invoice's quotation or work order and still have money not applied to any invoice:

1. **Confirmed** payments first, then **pending** ones, oldest first within each.
2. Each is applied up to what the invoice can still take (its grand total less what other payments already cover).
3. It stops when the invoice is covered.

Confirmed advances reduce the balance at once. Pending advances are applied too, but count only when someone confirms them. See [Payment status](/docs/payments/payment-status).

Advances are applied only to invoices made from a quotation or work order. For a direct invoice, apply money with **Apply received money** (see [Apply payments to invoices](/docs/payments/apply-payments-to-invoices)).

## Example

Kalinga Residency RWA approved a quotation and paid an advance of ₹5,000 by UPI. The accountant confirmed it (receipt `REC-2026-0031`). After the work, the work-order invoice totals ₹11,116.00.

Issuing with the box ticked:

- Number: `INV-2026-0014`.
- The ₹5,000 advance is applied.
- **Paid** ₹5,000.00, **Balance** ₹11,116.00 − ₹5,000.00 = **₹6,116.00**, status **Part paid**.
- The PDF payment summary shows "Invoice total Rs. 11,116.00", "Less: advance received - Rs. 5,000.00" and "Balance due Rs. 6,116.00".

## What happens next

- The history records **Issued** with the number. Each payment applied records "Applied to invoice".
- The invoice appears in **Unpaid**, **Part paid** or **Paid** depending on the advance.
- **Record payment**, **E-mail invoice**, **Send payment reminder**, **Apply received money** and **Credit note** become available.

## Common mistakes

- Issuing before checking the PDF. After issuing, the only corrections are credit notes or cancellation.
- Unticking the advance box and then forgetting the advance. The customer's page and the invoice page both show money received and not applied, with **Apply it here**.

## Troubleshooting

- "An invoice must be for more than zero.": the total is ₹0. Edit the draft.
- "Add your GSTIN under Business settings before issuing a tax invoice, or switch tax to "Not registered".": add your GSTIN in [Billing settings](/docs/settings/billing-settings).
- "This invoice is already issued as INV-…": someone else issued it a moment before you. Reload the page.

## Frequently asked questions

### Can I choose the invoice number myself?

No. The number always comes from the series. You can change the series format and the starting number in Billing settings → Numbering.

### Why did my numbering restart at 0001?

With year-based numbering each year has its own counter, so the first invoice dated in a new calendar year (or financial year, if you use FY numbering) is `0001`.

### Can I un-issue an invoice?

No. Cancel it (if no confirmed payment is applied) and make a new one, or correct it with a credit note.
