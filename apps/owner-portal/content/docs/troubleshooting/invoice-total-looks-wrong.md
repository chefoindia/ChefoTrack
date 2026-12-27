---
id: troubleshooting-invoice-total-looks-wrong
title: "Invoice total looks wrong"
slug: troubleshooting/invoice-total-looks-wrong
category: troubleshooting
order: 80
description: "Why an invoice's subtotal, GST or grand total differs from what you expected, and how to check and correct it: discounts before tax, other charges, CGST/SGST versus IGST, round off, actual quantities from the work order."
audience: [owner, accountant]
module: invoices
permissions: [invoices.manage, invoices.issue]
status: available
keywords: [invoice total wrong, wrong gst, gst calculation wrong, total mismatch, round off wrong, igst instead of cgst, cgst sgst wrong, discount wrong, invoice amount different from quotation, wrong quantity on invoice, paisa difference, calculation error, total galat]
related: [invoices/gst-on-invoices, invoices/create-invoice, invoices/credit-notes, settings/billing-settings]
reviewed: 2026-12-27
---

## Problem

The grand total, GST or taxable value on an invoice is not what you or your customer worked out, or it differs from the quotation.

## Possible causes

1. **The invoice bills the actual work, not the quotation.** An invoice made from a work order uses the actual quantities done and only the approved lines; extra work approved on site is added, lines not approved are dropped.
2. **Discounts are taken before GST.** A line discount or a discount on the whole document reduces the taxable value, so GST is lower than rate × the undiscounted amount.
3. **The document discount is shared across lines in proportion.** With lines at different GST rates, each line's tax is on its own share.
4. **Other charges** (travel, transport…) are taxed at their own rate and are **never discounted**.
5. **The wrong GST mode**: CGST + SGST used where IGST was due, or the other way round, because of the place of supply, the customer's GSTIN state or your own state in Billing settings. (The total is the same; the split is different.)
6. **Round off**: the total is rounded to the nearest rupee, and the difference prints as **Round off**. Or round off is off and the total has paise.
7. **Paisa rounding per line**: each line's CGST and SGST are rounded half up to the paisa separately, which can differ by a paisa from a calculation on the total.
8. **A wrong rate, quantity or GST rate** on a line.

## How to identify the issue

1. Open the invoice and look at the **Amount** card: subtotal, discount, other charges, CGST/SGST or IGST, round off, total.
2. Open **PDF** and look at the **GST summary** table (taxable value and tax by rate).
3. For each line check: quantity × rate, minus line discount, minus its share of the document discount = taxable value; taxable value × GST rate = tax.
4. Check **Place of supply** and the GST mode in the invoice details.
5. For an invoice from a work order, open the work order and compare the approved lines and actual quantities.

Worked check: 2 × ₹2,250 = ₹4,500, less 10% = ₹4,050 taxable; 9% CGST = ₹364.50 and 9% SGST = ₹364.50; line total ₹4,779.00. See more in [GST on invoices](/docs/invoices/gst-on-invoices#example).

## How to fix it

1. **If the invoice is a draft:** click **Edit**, correct the lines, discount, GST mode, place of supply or round off, and click **Save draft**. The server recalculates everything.
2. **If the work order quantities are wrong:** the invoice keeps the quantities it was made with. Cancel the draft (**⋯ → Cancel invoice**), correct the actual quantities on the work order, and click **Make invoice** again.
3. **If the invoice is already issued and the total is too high:** issue a [credit note](/docs/invoices/credit-notes) for the difference, at the same GST rate.
4. **If it is issued with the wrong GST mode or wrong customer, and no confirmed payment or credit note is on it:** cancel it with a reason and make a corrected invoice. Otherwise issue a full credit note and make a new invoice.
5. **If the total is too low:** make a second invoice for the difference. Issued invoices cannot be increased.
6. If your state is wrong for every invoice, correct **State (for GST)** or your GSTIN under **Business → Billing settings → Business**.

## Expected result

The Amount card, the PDF totals and the GST summary agree with your line-by-line check.

## When to contact support

If a draft's totals still do not match the line-by-line calculation after saving, note the invoice number, the line, and your expected figure, and contact ChefoTech support: phone/WhatsApp **+91 99381 79834** (or +91 97777 05759), e-mail **chefoindia25@gmail.com**.
