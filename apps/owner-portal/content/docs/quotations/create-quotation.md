---
id: quotations-create
title: "Create a quotation"
slug: quotations/create-quotation
category: quotations
order: 20
description: "Step by step: pick the customer and service location, add services with SAC/HSN, quantity, unit, rate, discount and GST, add travel or other charges, set validity, advance and terms, and save the quotation as a draft."
audience: [owner, admin, manager]
module: quotations
permissions: [quotations.manage]
status: available
keywords: [new quotation, make quotation, create quote, estimate, add items, line items, labour charges, material charges, travel charges, transport charges, sac code, hsn code, validity, valid until, terms and conditions, advance, service catalogue, duplicate quotation, edit draft]
related: [quotations/understanding-quotations, quotations/gst-discounts-and-totals, quotations/send-and-share-quotation, customers/create-customers, troubleshooting/quotation-cannot-be-created-or-sent]
reviewed: 2026-12-27
---

This article shows how to make a quotation: choose the customer and site, add the services, set discounts, GST, validity, advance and terms, and save it as a draft ready to send.

```video
title: Create a quotation
src: /docs-assets/video/create-quotation.mp4
captions: /docs-assets/video/create-quotation.vtt
poster: /docs-assets/video/create-quotation.webp
duration: 0:44
transcript: Business → Quotations → New quotation. First, choose the customer.
Give it a title the customer will recognise.
Add the services: name, quantity, unit, rate and GST.
Totals and GST are worked out as you type.
Save the draft. Then send it, or share the approval link.
The quotation has its number and is ready to send.
```

## What it does

The quotation editor builds a priced, GST-correct offer. While you type, the **Total** panel on the right shows the subtotal, discounts, other charges, CGST and SGST (or IGST), round off and total. When you save, the server works the figures out again with the same rules and stores them; those stored figures are what prints on the PDF and what the customer approves.

A new quotation is always saved as a **Draft**. Nothing is sent to the customer until you send it.

## Why use it

- Labour, material and visits each go on their own line, with the right SAC/HSN code and GST rate.
- Services you quote often fill in from your **Service catalogue** with one pick.
- Validity, terms and advance come pre-filled from your **Billing settings**, so every quotation looks the same.

## Who can use it

People with *Create, edit and send quotations* (`quotations.manage`). By default: the company owner and the **Manager** role. To add a new customer from inside the editor you also need *Add and edit customers* (`customers.manage`).

## Before you start

- **Quotation & Billing** is on (**Settings → Modules & features**).
- Your **Billing settings** are filled in: **Business** tab (GSTIN and **State (for GST)**), **GST** tab (registered or not, the rates you use, the default rate, rounding, whether to ask for SAC/HSN codes), **Numbering**, and **Defaults** (**Quotations are valid for (days)**, **Advance asked on quotations**, **Payment terms**, **Quotation terms and conditions**, **Notes**).
- Optional but useful: add your common services under **Billing settings → Service catalogue** (name, description, rate, unit, GST, SAC/HSN, category).
- The customer exists, or you add them from the editor.

## Where to find it

- **Sidebar → Business → Quotations → New quotation**
- Or on a customer's page: **Quotation**. The customer is then already chosen.

<!-- screenshot: /business/quotations/new | New quotation editor with the Customer, Quotation details and Services cards and the Total panel -->
![Screenshot of the New quotation page in the ChefoTrack Owner portal](/docs-assets/portal/new-quotation.webp "New quotation — shown with an example company")

## Step by step

### 1. Choose the customer and the place of work

1. In **Customer**, click **Choose a customer** and pick one. Type to search by name, mobile, GSTIN or city. Only active customers are listed.
2. If the customer is new, choose **New customer** at the bottom of the list, fill in the dialog and click **Add customer**. They are selected for you.
3. In **Service location**, keep **Same as billing address**, pick one of the customer's saved locations, or choose **Another address…** and type a **Place name**, **City** and **Address** for this quotation only.

Choosing the customer also sets the **Place of supply** to the state of their GSTIN (or their billing address state), which decides CGST + SGST or IGST.

### 2. Fill in the quotation details

1. **Quotation date**: today by default.
2. **Valid until**: today plus the number of days in **Billing settings → Defaults** (15 days unless you changed it). It cannot be before the quotation date.
3. **Customer reference / PO**: optional, for the customer's own reference or enquiry number.
4. **Title**: a short subject, for example "Rewiring, Block C".
5. **Assigned to**: optional, the employee who will do or follow up the work. It is carried to the work order's team.

### 3. Add the services

For each line in **Services**:

1. Type the **Service**. If it matches a service in your catalogue, pick it: the description, SAC/HSN, unit, rate and GST fill in (a rate you already typed is kept).
2. Optionally type a **Description** under the service name.
3. Type the **HSN/SAC** code (shown when **Ask for SAC / HSN codes** is on in Billing settings).
4. Enter the **Qty** (more than 0, up to 3 decimals, for example 12.5).
5. Pick the **Unit** (nos, hours, days, visits, pieces, meters, sq ft, kg, litres, set, job, month, or your own units from Billing settings). Missing one? Choose **+ Add new unit…** at the bottom of the list, type it (for example "rft") and press Enter: it is picked for the line and offered on every line from then on.
6. Enter the **Rate** in rupees for one unit.
7. Optionally set a **Discount** on this line: **%** or **₹**, then the value.
8. Pick the **GST** rate (0%, 5%, 12%, 18%, 28% or your own rates). New lines start at your default rate.
9. Click **Add line** for the next service.

The **Amount** column shows the line after its discount, with "+ GST …" under it. Use the arrows to move a line up or down, the copy icon to duplicate it, and the bin to remove it.

> [!TIP]
> **Labour and material charges** are ordinary lines. Put labour and material on separate lines so each gets its own SAC/HSN code and GST rate, for example "Labour: concealed wiring" (SAC 995461, per meter) and "8-way MCB distribution board" (HSN 8537, per set). In the service catalogue you can give each service a category such as Labour or Material.

### 4. Add other charges (optional)

Click **Other charge (travel, transport…)** to add a charge such as travel, transport or a site-visit fee. Give it a name, an amount and a GST rate. Other charges are taxed at their own rate and are **not** discounted by the document discount.

### 5. Discount, place of supply and GST

In the grey box under the lines:

1. **Discount on the whole document**: **None**, **%** or **₹**. It is taken off after the line discounts and shared across the lines, so GST is charged on the discounted amount.
2. **Place of supply**: the state where the service is supplied. It follows the customer automatically; change it only if you need to.
3. **GST**: **CGST + SGST (same state)**, **IGST (another state)** or **No GST**. It follows the place of supply until you change it yourself. If your choice does not match the place of supply, ChefoTrack shows "Place of supply suggests …".
4. **Round off to rupees**: on by default (from Billing settings). The difference prints as **Round off**.
5. **Reverse charge**: switch on only if the customer pays the GST under reverse charge.

The exact maths is explained in [GST, discounts, round off and totals](/docs/quotations/gst-discounts-and-totals).

### 6. Advance, notes and terms

1. **Advance on acceptance**: **No advance**, **Percentage** or **Fixed amount**. The amount is shown next to it ("= ₹…") and in the Total panel as **Advance asked**. A percentage cannot be more than 100%; a fixed amount is capped at the total.
2. **Payment terms**: one line, for example "50% advance on acceptance, balance on completion."
3. **Notes**: printed on the quotation, for example "Thank you for your business."
4. **Terms and conditions**: pre-filled from Billing settings. Change them for this quotation only if needed.

### 7. Save

1. Check the **Total** panel and any warnings below it.
2. Click **Save draft**.
3. ChefoTrack shows "Quotation QUO-2026-0007 saved as a draft" and opens the quotation.

If the browser tab closes before you save, the next time you open the editor it shows "You have unsaved changes from …" with **Restore them** and **Discard**.

## Fields explained

| Field | What to enter | Required | Notes |
|---|---|---|---|
| Customer | An active customer | Yes | Locked on a revision |
| Service location | Billing address, a saved location, or another address | No | Prints as "Service location" |
| Quotation date | Date of the offer | Yes | Decides the year in the number |
| Valid until | Last day the prices hold | No | Default from Billing settings (15 days); not before the date |
| Customer reference / PO | Customer's enquiry or PO number | No | Up to 120 characters |
| Title | Short subject | No | Also used as the work order's description |
| Assigned to | One employee | No | Becomes the work order team if you do not choose one |
| Service | Name of the service or item | Yes, per line | At least one line; up to 300 lines |
| Description | Detail under the service | No | |
| HSN/SAC | Code from your accountant | No | Up to 12 letters/digits |
| Qty | Quantity | Yes | More than 0, up to 3 decimals |
| Unit | Unit of measure | Yes | Default "nos" |
| Rate | Price for one unit, ₹ | Yes | ₹0 is allowed; if the whole total is zero ChefoTrack warns "The total is zero. Check the rates." |
| Discount (line) | % (0–100) or ₹ (up to the line amount) | No | |
| GST | Rate for the line | Yes | Hidden when the document has No GST |
| Other charges | Name, amount, GST | No | Up to 20; not discounted |
| Discount on the whole document | % (0–100) or ₹ | No | Shared across lines before tax |
| Advance on acceptance | None, Percentage, Fixed amount | No | Default from Billing settings |
| Payment terms, Notes, Terms and conditions | Text | No | Defaults from Billing settings |

## Example

**Bright Electricals, Bhubaneswar** (GST-registered in Odisha) quotes **Sunrise Apartments RWA** (Bhubaneswar, Odisha) for rewiring at the "Block C basement" location.

| # | Service | HSN/SAC | Qty | Unit | Rate | Discount | GST |
|---|---|---|---|---|---|---|---|
| 1 | Labour: concealed wiring | 995461 | 120 | meters | ₹85.00 | — | 18% |
| 2 | Switch board installation | 995461 | 8 | nos | ₹650.00 | 10% | 18% |
| 3 | 8-way MCB distribution board | 8537 | 1 | set | ₹3,450.00 | — | 18% |

Other charge: **Transport** ₹300.00 at 18%. Discount on the whole document: **₹500**. Advance: **40%**.

The Total panel shows:

| | Amount |
|---|---|
| Subtotal (`₹10,200 + ₹5,200 + ₹3,450`) | ₹18,850.00 |
| Item discounts (10% of ₹5,200) | − ₹520.00 |
| Discount | − ₹500.00 |
| Other charges | ₹300.00 |
| CGST | ₹1,631.70 |
| SGST | ₹1,631.70 |
| Round off | − ₹0.40 |
| **Total** | **₹21,393.00** |
| Advance asked (40% of ₹21,393.00) | ₹8,557.20 |

How the CGST is reached, line by line, is shown in [GST, discounts, round off and totals](/docs/quotations/gst-discounts-and-totals#example).

Other trades fill in the same way:

- **AC maintenance**: "Split AC servicing", 6 visits × ₹749.00, 18%; "Gas top-up (R32)", 2 nos × ₹1,850.00, 18%.
- **Plumbing**: "CPVC pipe laying (1 inch)", 12 meters × ₹180.00; "Wash basin installation", 2 nos × ₹950.00.
- **Housekeeping**: "Daily housekeeping, 2 staff", 1 month × ₹42,000.00; "Deep cleaning", 2,400 sq ft × ₹4.50.

## What happens next

- The quotation opens with the status **Draft** and the note "This is a draft: the customer has not seen it."
- From here: **Edit**, **Send**, or **⋯ → Mark as sent (shared another way)**. See [Send, share and download a quotation](/docs/quotations/send-and-share-quotation).
- **PDF** shows the quotation as it will print; the download icon saves it.
- Catalogue services you used move up in the suggestions next time.

### Edit a draft

Open the quotation and click **Edit**. Change anything and click **Save draft**. Only drafts can be edited; once sent, make a revision instead.

### Duplicate a quotation

Open any quotation (any status) and choose **⋯ → Duplicate**. ChefoTrack makes a new draft with a new number, today's date, a fresh validity period and the same lines, and opens it for editing ("Copied as a new draft"). You can change the customer while editing the copy.

## Common mistakes

- **Choosing No GST for a GST-registered business.** Use No GST only when the supply is not taxable. If your business is not registered, turn off **Registered for GST** in Billing settings instead; then every document has no GST.
- **Putting labour and material in one line** with one GST rate when they are taxed differently. Use two lines.
- **Typing the total per line in Rate.** Rate is for one unit; the line amount is `Qty × Rate`.
- **Setting Valid until in the past.** ChefoTrack warns "The validity date is already past." A quotation sent with a past date expires the next time anyone opens it.
- **Leaving the customer's address empty.** ChefoTrack warns "This customer has no billing address; it will be blank on the PDF."

## Troubleshooting

- **"Some fields need attention."**: a highlighted field is missing or wrong: "Choose a customer", "Enter the service", "More than 0", "Up to 3 decimals", "Enter a price", "0–100%", "More than the line".
- **"Before the quotation date"** under **Valid until**: move the date to the quotation date or later.
- For other errors see [Quotation cannot be created or sent](/docs/troubleshooting/quotation-cannot-be-created-or-sent).

## Frequently asked questions

### Where do the default terms and validity come from?

From **Business → Billing settings → Defaults**. Changing them there affects new quotations only.

### Can I attach a quotation to an employee?

Yes, with **Assigned to**. When the quotation becomes a work order, that employee is pre-selected as the team.

### Is the number used up if I never send the draft?

Yes. A quotation gets its number when it is first saved. If you do not need it, cancel it; the number is not reused.

### Can I add photos or files to a quotation?

No. Photos and files can be attached to the work order.
