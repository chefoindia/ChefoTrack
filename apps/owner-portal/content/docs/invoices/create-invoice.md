---
id: invoices-create
title: "Create an invoice"
slug: invoices/create-invoice
category: invoices
order: 20
description: "How to make a draft invoice in ChefoTrack: from a completed work order (billing the actual work done) or directly for a customer, every field explained, with a worked Indian GST example."
audience: [owner, accountant]
module: invoices
permissions: [invoices.manage]
status: available
keywords: [create invoice, new invoice, make invoice, invoice from work order, bill work order, standalone invoice, direct invoice, draft invoice, edit draft invoice, duplicate invoice, copy invoice, other charges, travel charges, due date, payment terms, actual quantity, invoice banana, raise invoice, generate bill]
related: [invoices/issue-invoice, invoices/gst-on-invoices, invoices/remaining-balance, invoices/invoices-overview, settings/billing-settings, troubleshooting/invoice-total-looks-wrong]
reviewed: 2026-12-27
---

This article shows how to make a draft invoice, either from a completed work order or directly for a customer, and what every field on the invoice form does.

## What it does

Creating an invoice makes a **draft**. A draft has no number, is not counted in any total or report, and can be edited as often as you like. When it is right, you [issue it](/docs/invoices/issue-invoice): only then does it get its number and lock.

There are two ways to make an invoice in the portal:

1. **From a completed work order** with **Make invoice**. ChefoTrack fills the invoice for you with the approved work at the quantities actually done.
2. **Directly**, with **New invoice**, typing the lines yourself. Use this for work that did not go through a quotation or work order.

## Why use it

- Billing from the work order means you bill what was actually done, not what was quoted. Extra work the customer has not approved is left out.
- Advances taken on the quotation or work order are applied automatically when the invoice is issued.
- The draft step lets you check everything before a number is used up.

## Who can use it

Needs the *Create and edit draft invoices* permission (`invoices.manage`). The owner and the Accountant role have it by default. Without it, **New invoice**, **Make invoice**, **Edit** and **Duplicate** are not shown.

## Before you start

- **Quotation & Billing** is switched on under **Settings → Modules & features**.
- The customer exists under **Business → Customers**. In the direct form you can also add a new customer from the customer picker if you have *Add and edit customers* (`customers.manage`).
- For a work-order invoice: the work order is **Completed**.
- Your GST details, rates and default due days are set under [Billing settings](/docs/settings/billing-settings).

## Where to find it

- From a work order: **Sidebar → Business → Work orders →** open the completed work order **→ Make invoice**.
- Directly: **Sidebar → Business → Invoices → New invoice**. Also from a customer's page and from the **Business overview**.

<!-- screenshot: /business/invoices/new | New invoice form with the Customer, Invoice details and lines sections -->

## Step by step: from a completed work order

1. Open **Business → Work orders** and open the work order.
2. When its status is **Completed**, click **Make invoice**. (The button is not shown once the work order is on an invoice that is not cancelled.)
3. ChefoTrack prepares the invoice ("Preparing the invoice") and opens the draft with the message "Draft invoice ready. Check it, then issue it."
4. Check the lines, dates and totals. To change anything, click **Edit**, make the change and click **Save draft**.
5. When it is right, click **Issue invoice**. See [Issue an invoice](/docs/invoices/issue-invoice).

What ChefoTrack copies from the work order:

| Copied | How |
|---|---|
| Lines | Only lines with approval **approved**. Each line uses the **actual quantity** done if one was entered, otherwise the quoted quantity. Lines with quantity 0 are dropped. |
| Other charges | All of the work order's other charges. |
| Discount on the whole document | The work order's discount. |
| GST mode, place of supply, reverse charge | From the work order. |
| Service location, title, notes, payment terms | From the work order. |
| Customer | The work order's customer (it cannot be changed on this invoice). |

If the work is already on another invoice, ChefoTrack opens that invoice instead with the message "This work is already on invoice INV-… Open that invoice instead of creating a second one." Cancelling that invoice frees the work order to be invoiced again.

> [!NOTE]
> The portal makes one invoice per work order. There is no button to put several work orders on one invoice.

## Step by step: a direct invoice

1. Open **Business → Invoices** and click **New invoice**.
2. In **Customer**, pick the customer. Type to search by name, phone, GSTIN or city.
3. Choose the **Service location**: **Same as billing address**, one of the customer's saved locations, or **Another address…** (then fill **Place name**, **City** and **Address**).
4. Check the **Invoice date** (today by default) and **Due date** (invoice date plus the default from Billing settings, 7 days unless you changed it).
5. Optional: fill **Customer reference / PO** and a **Title** such as "AC servicing, Block B".
6. Add the lines. For each line: type the **Service** (saved services from your catalogue are suggested and fill the rate, unit, GST and SAC), an optional description, **HSN/SAC**, **Qty**, **Unit**, **Rate**, an optional **Discount** (percent or amount) and the **GST** rate. Click **Add line** for more lines. Use the arrows to move a line up or down, or the buttons to duplicate or remove it.
7. Optional: click **Other charge (travel, transport…)** to add a charge with its own amount and GST rate. Other charges are not discounted.
8. Optional: set **Discount on the whole document** (percent or amount).
9. Check **Place of supply** and **GST** (**CGST + SGST (same state)**, **IGST (another state)** or **No GST**). If they do not agree, the form says which one the place of supply suggests. See [GST on invoices](/docs/invoices/gst-on-invoices).
10. Check **Round off to rupees** and, if it applies, **Reverse charge**.
11. Check **Payment terms**, **Notes** and **Terms and conditions** (filled from your Billing settings defaults).
12. Click **Save draft**. The draft opens with "Draft invoice saved".

The totals on the right update as you type. They are only a preview; the server works out the stored figures again in whole paise when you save.

If you leave the form without saving, ChefoTrack keeps your typing in this browser. The next time you open the form it offers **Restore them** or **Discard**.

## Fields explained

| Field | What to enter | Required | Notes |
|---|---|---|---|
| Customer | The customer being billed | Yes | Locked on invoices made from a work order or quotation |
| Service location | Where the work was done | No | Prints as a second address block when the template shows it |
| Invoice date | The date of the invoice | Yes | Can be changed again when you issue |
| Due date | The date payment is due | No | Defaults to invoice date + "Invoices are due after (days)". Cannot be before the invoice date |
| Customer reference / PO | The customer's purchase order or reference | No | Prints as **Reference**; searchable in the list |
| Title | A short subject | No | Shown in the list and on the statement |
| Service | The name of the service | Yes, per line | At least one line is needed |
| HSN/SAC | The code for the service | No | Column shown only when **Ask for SAC / HSN codes** is on |
| Qty | Quantity, up to 3 decimals | Yes | Must be more than 0 |
| Unit | nos, hours, days, sq ft… | No | The list comes from Billing settings |
| Rate | Price per unit in ₹ | Yes | Stored in paise |
| Discount | Percent or amount off this line | No | A percent cannot be over 100% |
| GST | The GST rate of the line | No | Rates come from Billing settings; hidden when GST is off |
| Other charge | A name, amount and GST rate | No | Not discounted |
| Discount on the whole document | Percent or amount | No | Shared across the lines in proportion before tax |
| Place of supply | The state where the service is supplied | No | Defaults from the customer's GSTIN, else their billing state |
| GST | CGST + SGST, IGST or No GST | No | Locked to No GST when you are not registered for GST |
| Round off to rupees | On or off | No | The difference prints as **Round off** |
| Reverse charge | On when the customer pays the GST | No | Adds a line to the PDF notes |
| Payment terms | For example "50% advance on acceptance, balance on completion." | No | Prints under Terms |
| Notes, Terms and conditions | Free text | No | Defaults from Billing settings |

## Example

Sharma Cooling Services in Bhubaneswar (registered in Odisha) bills Kalinga Residency RWA, also in Bhubaneswar:

| Line | Calculation | Taxable |
|---|---|---|
| AC servicing, 4 nos × ₹850 | 4 × ₹850 = ₹3,400 | ₹3,400.00 |
| Gas top-up, 2 nos × ₹2,250, 10% discount | 2 × ₹2,250 = ₹4,500 − ₹450 | ₹4,050.00 |
| Copper pipe, 3.5 meters × ₹420 | 3.5 × ₹420 = ₹1,470 | ₹1,470.00 |
| Travel charges (other charge) | | ₹500.00 |

All at 18% GST, same state, so CGST 9% + SGST 9%:

- Subtotal: ₹3,400 + ₹4,500 + ₹1,470 = **₹9,370.00**
- Discount: **− ₹450.00**
- Taxable value: ₹8,920 + ₹500 = **₹9,420.00**
- CGST: ₹306.00 + ₹364.50 + ₹132.30 + ₹45.00 = **₹847.80**
- SGST: **₹847.80**
- Before rounding: ₹9,420.00 + ₹1,695.60 = ₹11,115.60
- Round off: **+ ₹0.40**
- **Grand total: ₹11,116.00** ("Rupees Eleven Thousand One Hundred Sixteen Only")

## What happens next

- The draft is saved with the status **Draft** and no number. It is not counted anywhere yet.
- For a work-order invoice, the work order now links to this invoice and its **Make invoice** button disappears.
- The invoice history records **Created** ("From work order", "From quotation" or nothing for a direct invoice).
- Next, [issue the invoice](/docs/invoices/issue-invoice).

## Edit or duplicate a draft

- **Edit**: on a draft, click **Edit**, change it and click **Save draft**. The history records **Edited**. An issued invoice cannot be edited: the page says "Invoice INV-… is issued and can no longer be edited. Use a credit note to correct it."
- **Duplicate**: in the **⋯** menu of any invoice, **Duplicate** makes a new draft with the same customer and lines, dated today, with a new due date, and not linked to any work order or quotation. The history records "Copied from INV-…".

## Common mistakes

- Expecting extra work that the customer has not approved to be billed. Only approved lines are copied from the work order.
- Choosing **IGST** for a customer in your own state, or the other way round. Check **Place of supply**.
- Setting a due date before the invoice date. The form refuses it: "Before the invoice date".

## Troubleshooting

- "Choose a customer" or "Add at least one line.": fill the customer and at least one service line.
- "This customer has no billing address; it will be blank on the PDF.": add the address on the customer.
- "The total is zero. Check the rates.": a rate is missing.
- Totals look different from your calculator: see [Invoice total looks wrong](/docs/troubleshooting/invoice-total-looks-wrong).

## Frequently asked questions

### Can I invoice an approved quotation directly?

Not from the quotation page: there is no invoice button on a quotation. Convert the approved quotation to a work order, complete it and click **Make invoice**, so the actual work is billed. A quotation that already has a work order is always billed through its work order.

### Can I bill a work order that is not completed?

The **Make invoice** button appears only on completed work orders. Complete the work order first.

### Does changing a rate in the service catalogue change my invoices?

No. Lines keep the rate they were saved with.
