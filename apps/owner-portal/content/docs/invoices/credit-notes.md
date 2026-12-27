---
id: invoices-credit-notes
title: "Credit notes: correct an issued invoice"
slug: invoices/credit-notes
category: invoices
order: 80
description: "How to issue a full or partial credit note against an invoice in ChefoTrack, how GST is reversed, the limits, what happens to money already paid, numbering (CN-2026-0001), the credit note PDF and the Credit notes & refunds list."
audience: [owner, accountant, manager]
module: invoices
permissions: [invoices.issue, invoices.view]
status: available
keywords: [credit note, credit memo, reduce invoice, invoice correction, gst reversal, full credit, partial credit, discount after invoice, overcharged customer, return, CN-2026-0001, credit note pdf, reverse gst, sales return, invoice mistake]
related: [invoices/remaining-balance, payments/refunds, invoices/cancel-invoice, invoices/gst-on-invoices, payments/financial-reports]
reviewed: 2026-12-27
---

This article shows how to correct an invoice that is already issued by giving the customer a credit note, and what that does to GST, the balance and money already paid.

## What it does

A credit note reduces what the customer owes on one issued invoice **without changing the invoice**. It has its own number (for example `CN-2026-0001`), a date, a reason, and its own PDF titled **CREDIT NOTE** showing "Against invoice", the invoice date, the place of supply, the credited lines and the GST reversed.

There are two kinds:

| Kind (in the dialog) | What is credited | GST |
|---|---|---|
| **The whole invoice** (full) | The invoice's whole grand total, one line per GST rate ("Full credit, 18% items"), plus a "Round off" line if the invoice was rounded | The invoice's own CGST, SGST or IGST, exactly |
| **Part of the invoice** (partial) | Lines you type: a description, the amount **before GST** and the GST rate | Worked out at the invoice's GST mode: CGST + SGST for a same-state invoice, IGST for an inter-state one, none for a No GST invoice |

A partial credit note whose total equals the whole invoice total is saved as a full credit note.

## Why use it

An issued invoice can never be edited. A credit note is the correct way to give a discount after billing, take back a charge for work not done, or correct an overcharge, and it reverses the GST in your GST summary report.

## Who can use it

- Issue a credit note: *Issue, cancel and credit invoices* (`invoices.issue`). Owner and Accountant by default.
- See credit notes and their PDFs: *View invoices* (`invoices.view`).

## Before you start

- The invoice must be **Unpaid**, **Part paid**, **Paid** or **Overdue**. Not a draft, not cancelled, not already fully **Credited**.
- A **full** credit note is possible only when the invoice has no credit note yet. After a partial one, credit the rest with another partial credit note.

## Where to find it

- Issue: **Sidebar → Business → Invoices →** open the invoice **→ ⋯ (More actions) → Credit note**.
- List: **Sidebar → Business → Credit notes & refunds**, tab **Credit notes**.

<!-- screenshot: /business/invoices/[id] | Credit note dialog with Part of the invoice selected, one line and the Reason -->
![Screenshot of the Invoice page in the ChefoTrack Owner portal](/docs-assets/portal/invoice-detail.webp "Invoice — shown with an example company")

## Step by step

1. Open the invoice and click **⋯ → Credit note**. The dialog **Credit note on INV-…** opens.
2. In **Credit**, choose **Part of the invoice** or **The whole invoice (₹…)**.
3. For part of the invoice: for each line type **What is credited**, the amount **Before GST**, and choose the **GST rate** (the rates from Billing settings; not shown for No GST invoices). Click **Add line** for more. The dialog shows "About ₹… with GST (the server works out the exact figure)."
4. Type the **Reason**, at least 3 characters, for example "One unit was not installed".
5. Click **Issue credit note**. You see "Credit note CN-… issued".

## Fields explained

| Field | What to enter | Required | Notes |
|---|---|---|---|
| Credit | Part of the invoice, or The whole invoice | Yes | |
| What is credited | A description per line | No | "Credit" is used when empty |
| Before GST | Amount without GST, in ₹ | Yes, per line | More than 0 |
| GST rate | The rate of the credited item | Yes, per line | Usually the rate the item was billed at |
| Reason | Why the credit is given | Yes | Prints on the PDF under **Reason** |

The date of the credit note is today (in your company's time zone).

## Limits

- The credit note total (with GST) must be more than zero.
- All credit notes on an invoice together can never exceed the invoice's grand total. Otherwise: "The most that can still be credited on this invoice is Rs. …".
- Up to 50 lines per credit note.

## What happens to the balance and to payments

After the credit note:

```
Balance = Grand total − Paid − Credited
```

- On an unpaid or part-paid invoice, the balance drops by the credit note total.
- If payments already cover more than the new amount due, ChefoTrack takes the extra back off those payments (pending payments first, then the most recent confirmed ones). That money shows as **Not applied** on the payment, free to [refund](/docs/payments/refunds) or apply to another invoice of the same customer. The payment's history records "Credit note CN-… on INV-…".
- When credit notes add up to the whole grand total, the invoice becomes **Credited** and all the money applied to it is freed.

## Example

`INV-2026-0014`, total ₹11,116.00 (same-state, 18%), Paid ₹8,000, Balance ₹3,116. One gas top-up of the two billed was not needed. You credit ₹2,025 before GST at 18% (half of the ₹4,050 line):

- CGST: ₹2,025 × 9% = ₹182.25. SGST: ₹182.25.
- Credit note total: ₹2,025.00 + ₹182.25 + ₹182.25 = **₹2,389.50**.
- New balance: ₹11,116.00 − ₹8,000.00 − ₹2,389.50 = **₹726.50**. Status: Part paid.

If the invoice had been fully paid (Paid ₹11,116), the balance would stay ₹0, status **Paid**, and ₹2,389.50 would be freed on the payment for a refund.

## What happens next

- The credit note appears under the invoice (**Credit notes and refunds** card) with **PDF** and download buttons, and in **Business → Credit notes & refunds**.
- The invoice history records **Credit note** with the number and reason.
- The **GST summary** report lists it as "Less: credit notes" with negative taxable value and tax, by rate and supply type, in the period of the credit note's date. The **Credit notes** report and the customer's **Statement** (as a credit) include it too.

## The Credit notes & refunds list

**Business → Credit notes & refunds** has two tabs:

- **Credit notes**: columns **Credit note**, **Invoice** (link), **Customer**, **Date**, **Reason**, **Amount**, and PDF buttons. Search by number, invoice number, customer or reason.
- **Refunds** (needs *View payments*): **Refund**, **From payment**, **Customer**, **Date**, **Method**, **Reason**, **Amount**.

"Both are permanent records: nothing here is ever deleted."

## Common mistakes

- Typing the amount **with** GST in **Before GST**. The GST is added on top.
- Choosing a different GST rate from the one billed, which makes the GST reversal wrong.
- Expecting the credit note to return money to the customer. It only reduces what is owed; paying money back is a separate [refund](/docs/payments/refunds).

## Troubleshooting

- "This invoice already has a credit note. Credit the rest as a partial credit note.": choose **Part of the invoice**.
- "Credit notes are issued against issued invoices only.": issue the draft first, or for a cancelled invoice do nothing.
- "This invoice is already fully credited.": nothing more can be credited.

## Frequently asked questions

### Can I edit or delete a credit note?

No. Credit notes are permanent. If one is wrong, issue another credit note only where it reduces the amount further; a credit note cannot add to an invoice. For an over-credit, make a new invoice for the difference.

### Does a credit note change the invoice PDF?

The invoice lines do not change. The invoice PDF's payment summary shows "Less: credit notes" and the new balance, and the status label shows CREDITED when the whole invoice is credited.

### What design does the credit note PDF use?

Your default **Credit note** design under **Business → Document designs**; the built-in default is **Formal Credit Note**.
