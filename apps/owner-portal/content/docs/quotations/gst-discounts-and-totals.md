---
id: quotations-gst-totals
title: "GST, discounts, round off and totals on quotations"
slug: quotations/gst-discounts-and-totals
category: quotations
order: 30
description: "Exactly how ChefoTrack works out line amounts, line and document discounts, CGST + SGST or IGST, other charges, round off and the grand total on quotations, work orders and invoices, with worked examples."
audience: [owner, admin, manager, accountant]
module: quotations
permissions: [quotations.view, quotations.manage]
status: available
keywords: [gst calculation, cgst, sgst, igst, place of supply, inter state, intra state, tax mode, discount before tax, document discount, round off, rounding, reverse charge, no gst, tax breakup, gst by rate, paise]
related: [quotations/create-quotation, customers/create-customers, quotations/understanding-quotations, invoices/create-invoice]
reviewed: 2026-12-27
---

This article explains, step by step, how ChefoTrack arrives at every figure on a quotation. The same rules are used for work orders and invoices, so the invoice for a job adds up the same way the quotation did.

## What it does

For each document ChefoTrack works out:

1. each line's amount, its discount, its share of the document discount, its taxable value and its GST;
2. the GST on each other charge;
3. the totals, the round off and the grand total;
4. a GST summary by rate.

All money is kept in whole paise. Figures are rounded to the paisa **line by line**, half up (half a paisa or more goes up), the way GST invoices are usually printed. The browser shows running totals as you type; when you save, the server works everything out again with the same rules and stores those figures.

## Why use it

- GST is charged on the discounted value, as the law expects.
- CGST and SGST are always equal, and line totals always add up to the document total.
- The quotation, the work order and the invoice for the same job give the same figures for the same quantities.

## Who can use it

Anyone who can create quotations, work orders or invoices sees these figures. Your GST setup is in **Business → Billing settings → GST**, which needs *Billing settings (GST, numbering, bank)* (`finance.settings`).

## Before you start

Set up in **Billing settings**:

- **Business** tab: your **GSTIN** and **State (for GST)**. The state must match the first two digits of your GSTIN.
- **GST** tab: **Registered for GST** (off means no GST on any document), the rates you offer, **Default rate for new lines** (18% unless changed), **Ask for SAC / HSN codes**, and **Round the total to whole rupees** (on by default).

## Where to find it

On the quotation editor (**Business → Quotations → New quotation**): the GST column on each line, the grey box under the lines (**Discount on the whole document**, **Place of supply**, **GST**, **Round off to rupees**, **Reverse charge**) and the **Total** panel.

<!-- screenshot: /business/quotations/new | Grey box with Discount on the whole document, Place of supply, GST and Round off, and the Total panel -->
![Screenshot of the New quotation page in the ChefoTrack Owner portal](/docs-assets/portal/new-quotation.webp "New quotation — shown with an example company")

## How each figure is worked out

### 1. Line amount

`Line amount = Qty × Rate`, rounded to the paisa. Quantity can have up to 3 decimals.

### 2. Line discount

- **%**: `Line amount × discount %`, rounded to the paisa. 0% to 100%.
- **₹**: the amount typed, never more than the line amount.

`Line after discount = Line amount − line discount`

### 3. Discount on the whole document

- **%**: a percentage of the sum of all lines after their own discounts.
- **₹**: the amount typed, never more than that sum.

The document discount is then **shared across the lines in proportion to their amounts after line discount**. The paise left over by the split go to the lines with the largest remainders, so the shares always add up exactly to the discount. Other charges get no share.

`Taxable value of a line = Line after discount − its share of the document discount`

### 4. GST on each line

ChefoTrack decides the tax type from the **Place of supply**:

| Your state vs place of supply | GST on the line |
|---|---|
| Same state | **CGST** = taxable × (rate ÷ 2), rounded to the paisa; **SGST** = the same amount |
| Another state | **IGST** = taxable × rate, rounded to the paisa |
| No GST chosen, or your business not registered | No tax |

CGST and SGST are each worked out on half the rate and rounded separately, so they are always equal.

### 5. Other charges

Each other charge (travel, transport…) is taxed at its own GST rate on its full amount. It is not discounted.

### 6. Totals and round off

- **Subtotal** = sum of line amounts (before any discount).
- **Item discounts** = sum of line discounts. **Discount** = the document discount.
- **Other charges** = sum of charges before GST.
- **CGST**, **SGST**, **IGST** = sums of the line and charge amounts.
- Before rounding: `taxable values + other charges + CGST + SGST + IGST`.
- With **Round off to rupees** on, the total is rounded to the nearest rupee (50 paise and more go up). The difference prints as **Round off** (plus or minus).

When more than one GST rate is used, **GST by rate** under the Total panel shows the taxable value and tax for each rate.

### Place of supply and the GST choice

- The **Place of supply** is filled from the customer: the state of their GSTIN if it is valid, otherwise the state of their billing address, otherwise your own state.
- The **GST** choice follows it: same as your state → **CGST + SGST (same state)**; different → **IGST (another state)**; your business not registered → **No GST** (and the choice is locked). If your state or the place of supply is empty, ChefoTrack uses CGST + SGST.
- You can change either by hand. Once you pick the GST choice yourself, it no longer follows the place of supply, and ChefoTrack shows "Place of supply suggests …" when the two disagree.
- The service location does not change the place of supply.

### Reverse charge

The **Reverse charge** switch does not change any figure. On an invoice it prints "Reverse charge: Yes" and the note "Tax on this invoice is payable by the recipient under reverse charge."

## Example

**Electrical work, same state.** Bright Electricals (Odisha) quotes Sunrise Apartments RWA (Odisha), so the GST is CGST + SGST at 18% (9% + 9%). Document discount ₹500, transport ₹300 at 18%, round off on.

**Step 1–2, lines and line discounts**

| Line | Qty × Rate | Line amount | Line discount | After discount |
|---|---|---|---|---|
| Labour: concealed wiring | 120 × ₹85.00 | ₹10,200.00 | — | ₹10,200.00 |
| Switch board installation | 8 × ₹650.00 | ₹5,200.00 | 10% = ₹520.00 | ₹4,680.00 |
| 8-way MCB distribution board | 1 × ₹3,450.00 | ₹3,450.00 | — | ₹3,450.00 |
| **Total** | | **₹18,850.00** | **₹520.00** | **₹18,330.00** |

**Step 3, share of the ₹500 document discount**

| Line | Share | Taxable value |
|---|---|---|
| Concealed wiring | `₹500 × 10,200 ÷ 18,330 = ₹278.232…` → ₹278.23 | `₹10,200.00 − ₹278.23 = ₹9,921.77` |
| Switch board installation | `₹500 × 4,680 ÷ 18,330 = ₹127.659…` → ₹127.66 | `₹4,680.00 − ₹127.66 = ₹4,552.34` |
| MCB distribution board | `₹500 × 3,450 ÷ 18,330 = ₹94.108…` → ₹94.11 | `₹3,450.00 − ₹94.11 = ₹3,355.89` |
| **Total** | **₹500.00** | **₹17,830.00** |

**Step 4–5, GST**

| | Taxable | CGST 9% | SGST 9% |
|---|---|---|---|
| Concealed wiring | ₹9,921.77 | `₹892.959…` → ₹892.96 | ₹892.96 |
| Switch board installation | ₹4,552.34 | `₹409.710…` → ₹409.71 | ₹409.71 |
| MCB distribution board | ₹3,355.89 | `₹302.030…` → ₹302.03 | ₹302.03 |
| Transport (other charge) | ₹300.00 | ₹27.00 | ₹27.00 |
| **Total** | | **₹1,631.70** | **₹1,631.70** |

**Step 6, total**

`₹17,830.00 + ₹300.00 + ₹1,631.70 + ₹1,631.70 = ₹21,393.40`, rounded to **₹21,393.00**, **Round off − ₹0.40**.

**AC maintenance, another state.** Coolbreeze (Odisha) quotes a customer whose GSTIN starts with 19 (West Bengal), so the GST is IGST 18%.

| Line | Qty × Rate | Taxable | IGST 18% |
|---|---|---|---|
| Split AC servicing | 6 visits × ₹749.00 | ₹4,494.00 | ₹808.92 |
| Gas top-up (R32) | 2 nos × ₹1,850.00 | ₹3,700.00 | ₹666.00 |
| **Total** | | **₹8,194.00** | **₹1,474.92** |

`₹8,194.00 + ₹1,474.92 = ₹9,668.92` → **₹9,669.00**, round off **+ ₹0.08**. For a customer in Odisha the same quotation shows CGST ₹737.46 and SGST ₹737.46 instead, and the same total.

**Housekeeping, percentage discount.** A facility company quotes an office: "Daily housekeeping, 2 staff", 1 month × ₹42,000.00, and "Deep cleaning", 2,400 sq ft × ₹4.50 = ₹10,800.00, with a 5% document discount and 18% GST in the same state.

- Discount: `5% × (₹42,000.00 + ₹10,800.00) = ₹2,640.00`, shared ₹2,100.00 and ₹540.00.
- Taxable: ₹39,900.00 and ₹10,260.00 = ₹50,160.00.
- CGST 9%: ₹3,591.00 + ₹923.40 = ₹4,514.40; SGST the same.
- `₹50,160.00 + ₹4,514.40 + ₹4,514.40 = ₹59,188.80` → **₹59,189.00**, round off + ₹0.20.

**Why CGST and SGST are rounded separately.** 3 switches × ₹333.33 = ₹999.99. CGST 9% is `₹89.9991` → ₹90.00, SGST ₹90.00. Total `₹999.99 + ₹180.00 = ₹1,179.99`; with round off on, **₹1,180.00** (+ ₹0.01); with it off, ₹1,179.99.

## What happens next

The figures are stored with the quotation. When it becomes a work order and then an invoice, the same rules are applied to the quantities actually done and the approved extra work.

## Common mistakes

- **Expecting the document discount to reduce other charges.** It does not; travel and transport are charged in full.
- **Overriding the GST choice and forgetting it.** After you pick CGST + SGST or IGST yourself, changing the place of supply no longer changes it. Watch for "Place of supply suggests …".
- **Comparing with a calculator that rounds only the total.** ChefoTrack rounds each line to the paisa first, so a total worked out on the sum can differ by a few paise.
- **A state mismatch in Billing settings.** "Your GSTIN is registered in …; the state must match." Fix your own state on the **Business** tab.

## Frequently asked questions

### Is GST charged before or after the discount?

After. Line discounts and the document discount are taken off first; GST is charged on what remains.

### Can different lines have different GST rates?

Yes. Each line and each other charge has its own rate. The PDF and **GST by rate** show the tax for each rate.

### What if my business is not registered for GST?

Turn off **Registered for GST** in **Billing settings → GST**. Every new document then has no GST and the GST choice is locked to **No GST**.

### Can I turn off round off for one quotation?

Yes. Switch off **Round off to rupees** on that quotation. The default comes from Billing settings.
