---
id: invoices-overview
title: "Invoices: how they work in ChefoTrack"
slug: invoices/invoices-overview
category: invoices
order: 10
description: "What an invoice is in ChefoTrack Quotation & Billing, how it differs from a quotation, the invoice statuses, the life of an invoice from draft to paid, and where its history is kept."
audience: [owner, accountant, manager]
module: invoices
permissions: [invoices.view, invoices.manage, invoices.issue]
status: available
keywords: [invoice, bill, tax invoice, gst invoice, invoice status, unpaid invoice, part paid, overdue invoice, draft invoice, invoice history, quotation vs invoice, billing, invoce, invioce, bill customer]
related: [invoices/create-invoice, invoices/issue-invoice, invoices/gst-on-invoices, invoices/remaining-balance, invoices/credit-notes, invoices/cancel-invoice, payments/record-payment]
reviewed: 2026-12-27
---

This article explains what invoices are in ChefoTrack, what each invoice status means, and how an invoice moves from a draft to paid.

## What it does

An invoice is the bill you give a customer for work done. In ChefoTrack it is part of the **Quotation & Billing** module and lives under **Business → Invoices**.

Every invoice has:

- a **customer** (copied onto the invoice when it is made, so later changes to the customer record do not change old invoices),
- **lines** (services with quantity, unit, rate, discount and GST rate), optional **other charges** such as travel, and an optional discount on the whole invoice,
- an **invoice date** and a **due date**,
- totals worked out by the server in whole paise: subtotal, discounts, taxable value, CGST + SGST or IGST, round off and the grand total,
- the money side: **Paid**, **Credited** and **Balance**.

An invoice starts as a **draft**. A draft has no number and can still be changed. When you **issue** it, it gets the next invoice number (for example `INV-2026-0001`) and its lines and amounts are locked for good. Mistakes after that are corrected with a [credit note](/docs/invoices/credit-notes), or by [cancelling](/docs/invoices/cancel-invoice) the invoice while no confirmed money is applied to it.

```flow
Draft (no number) -> Issued (Unpaid) -> Part paid -> Paid
```

## Why use it

- The invoice bills what was actually done: an invoice made from a work order takes only the approved lines, at the quantities actually done.
- Advances taken earlier on the quotation or work order are applied to the invoice automatically when you issue it.
- Only **confirmed** payments reduce the balance, so the outstanding figure is never overstated by a cheque that has not cleared.
- Numbers are never reused, even when an invoice is cancelled, which keeps your sales register in order.

## Quotation and invoice: the difference

| | Quotation | Invoice |
|---|---|---|
| What it is | An offer: the price you propose before the work | The bill for work done |
| Number | Given when the quotation is created (`QUO-2026-0001`) | Given only when the invoice is **issued** (`INV-2026-0001`) |
| Customer action | The customer approves or rejects it | The customer pays it |
| Changes | A sent quotation is changed by making a revision | An issued invoice never changes; it is corrected with a credit note |
| Counts as sales | No | Yes, once issued (drafts and cancelled invoices are left out) |

The usual flow in ChefoTrack is quotation, then work order, then invoice:

```flow
Quotation -> Approved by customer -> Work order -> Completed -> Invoice (draft) -> Issued -> Paid
```

You can also make an invoice directly, without a quotation or work order. See [Create an invoice](/docs/invoices/create-invoice).

## Who can use it

| Action | Permission | Who has it by default |
|---|---|---|
| See invoices and download their PDFs | *View invoices* (`invoices.view`) | Owner, Accountant, Manager |
| Create and edit drafts, duplicate, e-mail, send reminders | *Create and edit draft invoices* (`invoices.manage`) | Owner, Accountant |
| Issue, cancel and make credit notes | *Issue, cancel and credit invoices* (`invoices.issue`) | Owner, Accountant |

The owner can give these permissions to other roles under **Settings → Role permissions**.

## Before you start

- **Quotation & Billing** must be switched on under **Settings → Modules & features**. When it is off, saved invoices can still be opened and read, but nothing new can be made, and the pages show "Quotation & Billing is turned off".
- Fill in **Business → Billing settings** (business details, GSTIN, numbering, bank and UPI). See [Billing settings](/docs/settings/billing-settings).

## Where to find it

**Sidebar → Business → Invoices**

<!-- screenshot: /business/invoices | Invoices list with the Outstanding and Overdue cards and the status filter -->
![Screenshot of the Invoices page in the ChefoTrack Owner portal](/docs-assets/portal/invoices.webp "Invoices — shown with an example company")

The list shows three cards:

- **Invoiced (all time)**: the grand total of every issued invoice that is not a draft or cancelled.
- **Outstanding**: the balance still owed on issued invoices ("Issued, not fully paid"). Click it to filter the list.
- **Overdue**: the balance of invoices whose due date has passed, with the number of invoices. Click it to filter the list.

Filters above the list: **All**, **Drafts**, **Unpaid**, **Overdue**, **Paid**, **Cancelled / credited**, two date boxes (invoice date from and to) and a search box for **Number, customer, title** (it also searches the customer reference). The list columns are **Invoice**, **Customer**, **Date**, **Due**, **Status**, **Total** and **Balance**.

## Invoice statuses

The portal shows these status labels:

| Label in the portal | What it means | What can still happen |
|---|---|---|
| **Draft** | Not issued. No number. Not counted anywhere. | Edit, issue, duplicate, cancel |
| **Unpaid** | Issued, nothing confirmed paid or credited yet. | Payments, credit notes, e-mail, reminders, cancel |
| **Part paid** | Issued, some money confirmed or credited, balance still above zero. | More payments, credit notes, reminders |
| **Overdue** | Unpaid or Part paid, a balance is left and the due date has passed. Worked out each time the invoice is read, from today's date in your company's time zone. | Same as Unpaid / Part paid |
| **Paid** | Balance is zero (or below zero). | Credit notes |
| **Credited** | Credit notes add up to the whole invoice total. | Nothing more |
| **Cancelled** | Cancelled with a reason. The number stays used and is never given again. | Nothing more |

> [!NOTE]
> In financial reports and exports the same statuses appear with their stored names: **Issued** (shown as Unpaid in the portal), **Partially paid** (shown as Part paid), **Paid**, **Overdue**, **Credited**, **Cancelled**.

How the status is decided after every payment, credit note or reversal:

1. If credit notes add up to the whole grand total: **Credited**.
2. Otherwise, if the balance is zero or less: **Paid**.
3. Otherwise, if anything is paid or credited: **Part paid**.
4. Otherwise: **Unpaid**.

The balance is `Grand total − confirmed payments applied − credit notes`. See [Remaining balance](/docs/invoices/remaining-balance) for worked examples.

## The invoice page

Open an invoice from the list. You see:

- **Bill to** (customer and service location), **Invoice date**, **Due date**, **Reference**, **From** (links to the work order or quotation it came from) and **Place of supply**.
- The lines and other charges.
- **Payments**: every payment applied to it, with receipt number, method, kind (Advance, Against invoice, On account), status and the amount applied. "Only confirmed money counts towards the balance."
- **Credit notes and refunds** linked to it.
- **Payment terms**, **Notes** and **Terms**.
- **Amount**: subtotal, discounts, other charges, GST, round off, **Total**, and for issued invoices **Paid**, **Credited** and **Balance**.
- **History**.

Notes at the top warn you about a draft, an overdue balance, payments recorded but not yet confirmed, and money this customer has paid that is not applied to any invoice yet ("Apply it here").

## Invoice history

Every invoice keeps a history list (**History** card on the right). Each entry has what happened, who did it and when. Entries include **Created** (with "From work order" or "From quotation"), **Edited**, **Issued** (with the number), **Sent** and **Reminded** (with the e-mail address), **Credit note** (with the credit note number and reason) and **Cancelled** (with the reason). Payments keep their own history on the payment page.

Nothing in Quotation & Billing is deleted: cancelled invoices, failed payments and credit notes all stay on record.

## Common mistakes

- Expecting a draft to have a number. It gets one only when issued.
- Trying to edit an issued invoice. Use a credit note instead.
- Recording a payment and expecting the balance to drop straight away. A **pending** payment does not reduce the balance until it is confirmed.

## Frequently asked questions

### Does a draft invoice count in my sales or outstanding figures?

No. Drafts and cancelled invoices are left out of the Invoiced, Outstanding and Overdue figures and out of the financial reports.

### Can I delete an invoice?

No. A draft or an issued invoice with no confirmed payments can be cancelled with a reason. It stays on record as Cancelled.

### Why does the portal say "Unpaid" when the report says "Issued"?

They are the same status. The portal shows the friendlier label.
