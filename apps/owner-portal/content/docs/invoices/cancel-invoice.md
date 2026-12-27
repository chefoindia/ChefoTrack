---
id: invoices-cancel
title: "Cancel an invoice"
slug: invoices/cancel-invoice
category: invoices
order: 70
description: "When an invoice can be cancelled in ChefoTrack and when you must use a credit note instead, what cancelling does to the number, pending payments and the work order, step by step."
audience: [owner, accountant]
module: invoices
permissions: [invoices.issue]
status: available
keywords: [cancel invoice, void invoice, delete invoice, invoice cancelled, cancel bill, wrong invoice, invoice number reused, cancel draft invoice, invoice mistake, cancel karna]
related: [invoices/credit-notes, invoices/invoices-overview, invoices/issue-invoice, troubleshooting/cannot-cancel-invoice, payments/apply-payments-to-invoices]
reviewed: 2026-12-27
---

This article explains when you can cancel an invoice, what happens when you do, and what to do instead when cancelling is not allowed.

## What it does

Cancelling marks an invoice **Cancelled** with your reason. It is not deleted:

- It stays in the invoice list (filter **Cancelled / credited**) and can be opened and printed. The PDF prints **CANCELLED** across each page.
- An issued invoice **keeps its number**, and that number is never given to another invoice. The next invoice gets the next number.
- It no longer counts in Invoiced, Outstanding, Overdue or the sales and GST reports. In the **Invoices (sales register)** report it is listed with status Cancelled and balance 0, and left out of the totals.
- Money from **pending** payments that was applied to it is released back to those payments, free to apply elsewhere.
- Work orders billed on it are unlinked, so they can be invoiced again.

## Why use it

Use it when an invoice should never have been issued: the wrong customer, a duplicate, or work that was called off, and no money has been confirmed on it.

## Who can use it

Needs *Issue, cancel and credit invoices* (`invoices.issue`). The owner and the Accountant role have it by default.

## Before you start

You can cancel an invoice only when **all** of these are true:

| Rule | If not, the message is |
|---|---|
| It is not already cancelled | "This invoice is already cancelled." |
| No **confirmed** payment is applied to it (Paid is ₹0) | "Confirmed payments are applied to this invoice. Issue a credit note instead, and refund or re-apply the money." |
| It has no credit notes | "This invoice has credit notes. Issue a further credit note for the rest instead." |

Pending payments do not block cancelling. Drafts can be cancelled too.

## Where to find it

**Sidebar → Business → Invoices →** open the invoice **→ ⋯ (More actions) → Cancel invoice**

<!-- screenshot: /business/invoices/[id] | Cancel invoice dialog with the Reason box -->
![Screenshot of the Invoice page in the ChefoTrack Owner portal](/docs-assets/portal/invoice-detail.webp "Invoice — shown with an example company")

## Step by step

1. Open the invoice.
2. Click **⋯ → Cancel invoice**.
3. Read the dialog: "A cancelled invoice stays on record and its number is never reused. If money was received, use a credit note instead." (For a draft: "The draft is kept as cancelled.")
4. Type the **Reason** (at least 3 characters), for example "Raised for the wrong customer".
5. Click **Cancel invoice**.
6. You see "Invoice cancelled", and the page shows "Cancelled: *reason*. Its number stays used and is never given again."

## What happens next

- Status **Cancelled**; the history records **Cancelled** with the reason; the audit log records who did it.
- Each pending payment that was on it shows the freed amount on its page ("freed: Invoice INV-… cancelled"). Apply it to the correct invoice or let the person who confirms payments decide.
- The work order shows **Make invoice** again.

## Example

`INV-2026-0021` (₹2,360) was issued to Utkal Traders by mistake; it should have gone to Utkal Traders' sister concern. A ₹2,360 UPI payment was recorded against it as **pending**. Nothing is confirmed, so you can cancel:

- `INV-2026-0021` becomes Cancelled. The next invoice is `INV-2026-0022`; 0021 is never reused.
- The pending UPI payment now has ₹2,360 not applied. Because a payment belongs to one customer, it cannot be applied to the sister concern's invoice. If the money really came from the sister concern, mark this payment **Failed** (it was recorded against the wrong customer) and record it again for the right customer.

## When you cannot cancel: use a credit note

If a confirmed payment is applied, or a credit note exists, issue a [credit note](/docs/invoices/credit-notes) for the amount that should not be charged. A **full** credit note (the whole invoice) sets the invoice to **Credited** and frees all the money applied to it, which you can then refund or apply to another invoice.

Alternatively, if the payment was applied to this invoice by mistake, someone with *Confirm, fail or reverse payments* can open the payment and **Take the money off this invoice**. When Paid is back to ₹0 and there are no credit notes, the invoice can be cancelled.

## Common mistakes

- Cancelling to "edit" an invoice: you lose that number for good. For a small correction, use a partial credit note.
- Cancelling an invoice that the customer has already paid: not allowed. Use a credit note and then refund.

## Troubleshooting

See [Cannot cancel an invoice](/docs/troubleshooting/cannot-cancel-invoice).

## Frequently asked questions

### Can I undo a cancellation?

No. Make a new invoice (for example with **Duplicate** on the cancelled one, which copies its lines into a new draft).

### Will there be a gap in my invoice numbers?

Yes, but the cancelled invoice keeps the number and stays on record, so the gap is explained. Drafts never use numbers.
