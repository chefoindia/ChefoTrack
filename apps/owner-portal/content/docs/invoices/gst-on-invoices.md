---
id: invoices-gst
title: "GST on invoices: CGST, SGST, IGST and SAC/HSN"
slug: invoices/gst-on-invoices
category: invoices
order: 30
description: "Exactly how ChefoTrack works out GST on an invoice: place of supply, CGST + SGST or IGST, discounts before tax, other charges, rounding to the paisa and to the rupee, SAC/HSN codes, reverse charge and businesses not registered for GST. With worked numbers."
audience: [owner, accountant]
module: invoices
permissions: [invoices.manage]
status: available
keywords: [gst, cgst, sgst, igst, gst calculation, tax invoice, place of supply, inter state, intra state, sac code, hsn code, reverse charge, round off, gst summary, bill of supply, not registered gst, gst rate 18, gstin, tax breakup, gst galat]
related: [invoices/create-invoice, invoices/issue-invoice, settings/billing-settings, invoices/credit-notes, payments/financial-reports, troubleshooting/invoice-total-looks-wrong]
reviewed: 2026-12-27
---

This article explains how ChefoTrack calculates GST on invoices, step by step, so you can check any figure on an invoice yourself.

## What it does

Every invoice (and quotation and work order) has a GST mode:

| GST mode (as shown in the form) | When to use it | Tax printed |
|---|---|---|
| **CGST + SGST (same state)** | Place of supply is in the same state as your GST registration | Half the rate as CGST, half as SGST |
| **IGST (another state)** | Place of supply is in another state | The full rate as IGST |
| **No GST** | No tax on this document | Nothing |

All amounts are stored in **whole paise**. GST is worked out **line by line**, and each line's tax is rounded **half up** to the nearest paisa (0.5 paise becomes 1 paisa). The totals are the sums of the rounded line figures.

## Why use it

You get a GST-correct tax invoice without manual calculation: the right split between CGST, SGST and IGST, tax charged on the discounted value, a GST summary by rate, and a taxable value per line for your returns.

## Who can use it

Anyone who can create invoices (`invoices.manage`) chooses the GST mode and rates on a draft. GST registration, rates and rounding are set in [Billing settings](/docs/settings/billing-settings) by someone with *Billing settings (GST, numbering, bank)* (`finance.settings`), the owner by default.

## Before you start

Under **Business → Billing settings**:

- **Business** tab: enter your **GSTIN**. ChefoTrack checks its format and check digit offline (it does not contact the GST portal) and sets **State (for GST)** from its first two digits.
- **GST** tab: **Registered for GST** on, the **Rates offered on lines** (0%, 5%, 12%, 18% and 28% to start with), the **Default rate for new lines** (18% to start with), **Ask for SAC / HSN codes** and **Round the total to whole rupees**.

## How the GST mode is chosen

1. **Place of supply** defaults to the state in the customer's GSTIN (its first two digits) when the customer has a valid GSTIN; otherwise the state of the customer's billing address; otherwise your own state.
2. ChefoTrack suggests **CGST + SGST** when the place of supply is your state and **IGST** when it is another state. If your own state or the place of supply is not known, it suggests CGST + SGST.
3. You can change the mode on the draft. If the mode and place of supply disagree, the form says "Place of supply suggests CGST + SGST" (or IGST).
4. When **Registered for GST** is off, every document is **No GST** and the GST selector is locked.

An invoice made from a work order keeps the work order's GST mode and place of supply.

## How the total is worked out

For each line:

1. **Gross** = quantity × rate. Quantity keeps up to 3 decimals.
2. **Line discount**: a percent of the gross, or a fixed amount (never more than the gross).
3. **Net** = gross − line discount.

Then for the whole document:

4. **Discount on the whole document** (percent of the sum of nets, or an amount) is shared across the lines in proportion to their net amounts. The shares always add up exactly to the discount.
5. **Taxable value of the line** = net − its share of the document discount.
6. **GST of the line** = taxable value × rate. For CGST + SGST each half is `taxable × rate ÷ 2`, rounded half up to the paisa, so CGST and SGST are always equal. For IGST it is `taxable × rate`, rounded.
7. **Other charges** (travel, transport…) are taxed at their own rate and are **not** discounted.
8. **Total before rounding** = taxable value of all lines + other charges + all GST.
9. If **Round off to rupees** is on, the total is rounded to the nearest rupee (50 paise and above go up) and the difference is the **Round off** line.

> [!IMPORTANT]
> Tax is charged on the value **after** discounts. A 10% discount on the whole invoice reduces the GST too.

## Example

Sharma Cooling Services (GSTIN state 21, Odisha) bills a customer in Bhubaneswar. All lines at 18%:

| Line | Taxable value | CGST 9% | SGST 9% |
|---|---|---|---|
| AC servicing, 4 × ₹850 | ₹3,400.00 | ₹306.00 | ₹306.00 |
| Gas top-up, 2 × ₹2,250 less 10% (₹450) | ₹4,050.00 | ₹364.50 | ₹364.50 |
| Copper pipe, 3.5 × ₹420 | ₹1,470.00 | ₹132.30 | ₹132.30 |
| Travel charges (other charge) | ₹500.00 | ₹45.00 | ₹45.00 |
| **Total** | **₹9,420.00** | **₹847.80** | **₹847.80** |

₹9,420.00 + ₹847.80 + ₹847.80 = ₹11,115.60, rounded to **₹11,116.00** (round off + ₹0.40).

The same invoice for a customer in Kolkata (West Bengal, state 19) is **IGST 18%**: ₹612.00 + ₹729.00 + ₹264.60 + ₹90.00 = **₹1,695.60** IGST. Same grand total, ₹11,116.00.

**Discount on the whole document, two rates.** Line A ₹6,000 at 18% and line B ₹4,000 at 12%, with 10% off the whole document (₹1,000):

- A gets ₹600 of the discount (6,000 of 10,000), taxable ₹5,400, GST 18% = ₹972.00 (CGST ₹486 + SGST ₹486).
- B gets ₹400, taxable ₹3,600, GST 12% = ₹432.00 (CGST ₹216 + SGST ₹216).
- Total: ₹9,000 + ₹1,404 = **₹10,404.00**.

## What the PDF shows

- **Totals**: **Subtotal**, **Discount** (line and document discounts together), each other charge, **Taxable value** (only when there is a discount or an other charge), **CGST** and **SGST** or **IGST**, **Round off**, **Grand total**, then **Amount in words**.
- **GST summary**: a table by rate with **GST rate**, **Taxable value**, **CGST**, **SGST** (or **IGST**) and **Total tax**. Taxable value here includes other charges taxed at that rate. Not printed for No GST.
- Line columns depend on the template: the built-in Formal Tax Invoice shows **SAC/HSN**, **Qty**, **Unit**, **Rate**, **Taxable**, **GST** (rate) and **Total** (the line with its GST).
- **Place of supply** prints as the state name and code, for example "Odisha (21)", and **Reverse charge** as Yes or No. Neither is printed on No GST invoices.
- The title is **TAX INVOICE** when you are registered for GST and the invoice has GST; otherwise **INVOICE**.

## SAC / HSN codes

- Enter the code in the **HSN/SAC** column of each line. Up to 12 letters and numbers.
- The column appears in the form only when **Ask for SAC / HSN codes** is on (Billing settings → GST).
- On the PDF the **SAC/HSN** column is printed only when that setting is on **and** at least one line has a code. If no line has a code, the column is left out so the invoice does not look unfinished.
- The **Service-wise sales** report groups sales by service name, unit and SAC/HSN.

## Reverse charge

Switch on **Reverse charge** on the draft when the recipient pays the GST. The PDF then shows **Reverse charge: Yes** and adds to the notes: "Tax on this invoice is payable by the recipient under reverse charge." The tax amounts are still worked out and shown.

## Not registered for GST

Switch off **Registered for GST** in Billing settings → GST. Then:

- every new document is **No GST**, with no GST column and no GST summary,
- the PDF title is **INVOICE**, and your GSTIN is not printed in the letterhead,
- an invoice can be issued without a GSTIN.

## What happens next

When you issue the invoice, its GST figures are fixed. They appear in the **Invoices (sales register)** and **GST summary** reports. A [credit note](/docs/invoices/credit-notes) reverses GST at the invoice's own mode (CGST + SGST or IGST).

## Common mistakes

- **Wrong state in Billing settings.** CGST + SGST versus IGST depends on your state and the place of supply. Your state follows your GSTIN.
- **Customer GSTIN from another state but work done locally.** The place of supply defaults to the GSTIN's state. Change **Place of supply** on the draft if needed.
- **Expecting other charges to be discounted.** They never are.

## Troubleshooting

- "Add your GSTIN under Business settings before issuing a tax invoice, or switch tax to "Not registered".": you are registered for GST but have no GSTIN saved. Add it in Billing settings → Business.
- "That GSTIN is not valid. It has 15 characters, like 21AAACB1234C1Z5, and the last one is a check digit.": check the GSTIN for typing mistakes.
- "Your GSTIN is registered in … ; the state must match.": the state you chose differs from the GSTIN's state.
- See also [Invoice total looks wrong](/docs/troubleshooting/invoice-total-looks-wrong).

## Frequently asked questions

### Why is CGST + SGST sometimes one paisa different from what I expect?

Each line's CGST and SGST are each rounded half up to the paisa. On ₹4,050 at 18%, each half is ₹364.50 exactly. On an amount where 9% gives a fraction of a paisa, each half is rounded separately, so the total GST can differ by a paisa from 18% of the grand taxable value.

### Can one invoice have lines at different GST rates?

Yes. Each line and each other charge has its own rate. The GST summary shows one row per rate.

### Does ChefoTrack file my GST return?

No. Use the **GST summary** and **Invoices (sales register)** reports (CSV, Excel or PDF) for your return or your accountant.
