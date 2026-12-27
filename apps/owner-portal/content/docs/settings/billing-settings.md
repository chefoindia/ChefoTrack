---
id: settings-billing
title: "Billing settings: business details, GST, numbering, defaults, bank and payment methods"
slug: settings/billing-settings
category: settings
order: 65
description: "Every field on the ChefoTrack Billing settings page explained: legal name, GSTIN, PAN, state, date format, financial year, GST rates and rounding, SAC/HSN, document numbering for all seven series, due days, advances, terms, bank and UPI details, logo, signature, stamp, payment methods, units, categories and the service catalogue."
audience: [owner, accountant]
module: settings
permissions: [finance.settings]
status: available
keywords: [billing settings, business settings, gst settings, gstin, pan, state for gst, invoice numbering, invoice prefix, number format, financial year, date format, due days, payment terms, invoice terms, terms and conditions, bank details, ifsc, upi id, qr code, payment methods, units, service catalogue, rate list, round off, sac hsn, default gst rate]
related: [invoices/gst-on-invoices, invoices/issue-invoice, pdf-templates/logo-signature-and-stamp, payments/record-payment, pdf-templates/overview]
reviewed: 2026-12-27
---

This article explains every setting on the **Billing settings** page and where each one shows up in your quotations, invoices, receipts and PDFs.

## What it does

**Billing settings** holds the business details printed on your documents, your GST setup, how documents are numbered, the defaults filled into new quotations and invoices, your bank and UPI details, the lists used on lines and payments, and your service catalogue.

Changes apply to documents **made or downloaded after** you save. Saved documents keep their own lines, rates, terms and GST; but because PDFs are drawn fresh each time, letterhead details (name, address, GSTIN, bank details, logo) on any PDF you download later show the current settings.

## Why use it

Set it up once before your first invoice. Your GSTIN, state and numbering in particular should be right from the start.

## Who can use it

- Change and save: *Billing settings (GST, numbering, bank)* (`finance.settings`). By default only the **owner**.
- The company logo: *settings.manage* (owner).
- Everyone who uses Quotation & Billing reads these settings when they make documents.

## Before you start

**Quotation & Billing** is on under **Settings → Modules & features**.

## Where to find it

**Sidebar → Business → Billing settings**

The page has seven tabs: **Business**, **GST**, **Numbering**, **Defaults**, **Bank and signature**, **Payment methods and lists**, **Service catalogue**. Each tab has its own **Save** button; "Unsaved changes" shows until you save, and "Saved" confirms it.

<!-- screenshot: /business/settings | Billing settings with the seven tabs and the Business details card -->
![Screenshot of the Billing settings page in the ChefoTrack Owner portal](/docs-assets/portal/billing-settings.webp "Billing settings — shown with an example company")

## Business tab

"Printed on every document. Leave a field empty to use your company profile."

| Field | What to enter | Notes |
|---|---|---|
| **Legal name** | Name as registered | "As registered, if different from the trading name". Prints in the letterhead |
| **GSTIN** | Your 15-character GSTIN | Checked offline for format and check digit ("Valid format · Odisha"). A valid GSTIN fills PAN and locks the state to the GSTIN's state |
| **PAN** | Like ABCDE1234F | |
| **State (for GST)** | Your registered state | "Decides CGST + SGST or IGST on each document". Must match the GSTIN |
| **Address**, **City**, **PIN code**, **State** | Your business address | Prints in the letterhead |
| **Phone**, **E-mail**, **Website** | Contact details | Print in the letterhead and the default footer |
| **Date format** | dd/MM/yyyy (27/12/2026), dd-MM-yyyy, d MMM yyyy (27 Dec 2026), MMM d, yyyy, yyyy-MM-dd | All dates on PDFs |
| **Financial year starts** | A month, April by default | Used for financial-year numbering and for the **This financial year** period on Financial reports |

## GST tab

"Tax is worked out on each line after discounts. Within your state it is split into CGST and SGST; for another state it is IGST."

| Field | What it does |
|---|---|
| **Registered for GST** | Off: "documents carry no GST and print as a bill of supply / invoice without tax." |
| Rates offered on lines | The GST rates in the line's GST list. Start: 0%, 5%, 12%, 18%, 28%. Add with **New rate (%)** (0–100) or remove. Up to 12 rates |
| **Default rate for new lines** | Start: 18% |
| **Ask for SAC / HSN codes** | Shows the HSN/SAC column on lines; "Printed on lines and in the GST summary." |
| **Round the total to whole rupees** | On by default. "The difference prints as Round off." Each document can override it |

See [GST on invoices](/docs/invoices/gst-on-invoices).

## Numbering tab

"Numbers are given when a document is issued, never reused, and never skipped back. Changing the prefix or year style starts a new sequence."

One row per series: **Quotations**, **Invoices**, **Payments**, **Receipts**, **Work orders**, **Credit notes**, **Refunds**.

| Column | Choices | Default |
|---|---|---|
| **Prefix** | Letters, numbers, `-`, `/`, `_`; up to 12 | QUO, INV, PAY, REC, WO, CN, RF |
| **Year** | **Financial year** (2026-27), **Short FY** (26-27), **Calendar year** (2026), **No year** | Calendar year |
| **Separator** | `-`, `/`, `_`, none | `-` |
| **Digits** | 1 to 8, zero-padded | 4 |
| **Start at** | The lowest running number to use | 1 |
| **Next number** | Preview of the next number | |

Example: prefix `SCS/INV`, Short FY, separator `/`, 3 digits gives `SCS/INV/26-27/001`.

- The year part comes from the document's own date.
- **Start at** is a floor: it never lowers a counter that is already higher. Use it to continue from your old software, for example start at 215.
- With a year style, each year has its own counter, so numbering starts again from **Start at** in each new year.

## Defaults tab

"Filled in on each new quotation and invoice; they can be changed on the document."

| Field | Default | Range |
|---|---|---|
| **Quotations are valid for (days)** | 15 | 1–365 |
| **Invoices are due after (days)** | 7 ("0 = due on the invoice date") | 0–365 |
| **Advance asked on quotations** | No advance (or Percent of total, Fixed amount) | Percent at most 100% |
| **Payment terms** | "50% advance on acceptance, balance on completion." | 1,000 characters |
| **Quotation terms and conditions** | Standard text | 6,000 characters |
| **Invoice terms** | "1. Please pay by the due date. 2. Quote the invoice number with your payment." | 6,000 characters |
| **Notes** | "Thank you for your business." | 4,000 characters |

## Bank and signature tab

"Printed under How to pay. The UPI ID also makes the pay-by-QR code on invoices."

| Field | Format |
|---|---|
| **Account name** | |
| **Account number** | Letters and digits only |
| **IFSC** | Like SBIN0001234 |
| **Bank**, **Branch** | |
| **UPI ID** | Like name@bank. Prints a UPI QR code for the balance on issued invoices that are not fully paid, and on statements with money due. On quotations, the QR code is for the advance when the design's QR code is set to UPI |
| **Signatory label** | "Printed under the signature", default "Authorised signatory" |

Card **Logo, signature and stamp**: **Company logo**, **Signature** and **Company stamp**, PNG or JPEG under 2 MB. See [Logo, signature and stamp](/docs/pdf-templates/logo-signature-and-stamp).

> [!IMPORTANT]
> Bank details and the UPI ID print on every invoice and in every invoice e-mail. Check them carefully: a wrong account number sends your customers' money elsewhere.

## Payment methods and lists tab

- **Payment methods**: the list offered when recording payments and refunds. Start: Cash, UPI, Bank transfer, NEFT / RTGS, Cheque, Card, Other. Rename any (**Method name**), switch one off, or add your own. "Switched-off methods are hidden from new payments; old payments keep theirs." At least one must stay on.
- **Units**: offered on each line ("nos, hours, sq ft…"). Start: nos, hours, days, visits, pieces, meters, sq ft, kg, litres, set, job, month. Anyone making a quotation, work order or invoice can also add a unit from the line itself with **+ Add new unit…**; it appears here too.
- **Service categories**: for grouping the service catalogue. Start: Labour, Material, Installation, Repair, Maintenance, Inspection, Transport.

## Service catalogue tab

"Saved services fill in name, rate, unit, GST and SAC when you type them on a quotation or invoice. Changing a rate here does not change documents already made."

Each service has **Name**, **Description**, **Rate**, **Unit**, **GST**, **SAC / HSN**, **Category** and **Active** ("Inactive services are not suggested"). **Show inactive** lists switched-off services too.

## Example

Sharma Cooling Services, Bhubaneswar:

1. **Business**: GSTIN 21ABCPS1234K1Z3 (if valid, state becomes Odisha (21) and PAN ABCPS1234K), address, phone, e-mail. Date format d MMM yyyy. **Save**.
2. **GST**: registered on, default 18%, SAC/HSN on, round off on. **Save**.
3. **Numbering**: invoices prefix INV, Financial year, start at 215 to continue from the old billing book. The next invoice dated 5 January 2027 is `INV-2026-27-0215`. **Save**.
4. **Defaults**: invoices due after 15 days. **Save**.
5. **Bank and signature**: account, IFSC, UPI ID sharmacooling@okaxis; upload logo, signature and stamp. **Save**.

## Common mistakes

- Choosing the wrong **State (for GST)** when you have no GSTIN: every invoice gets CGST + SGST where IGST was due, or the other way round.
- Changing the numbering prefix mid-year without meaning to: a new sequence starts at **Start at**.
- Leaving **Registered for GST** on without a GSTIN: invoices with GST cannot be issued.

## Troubleshooting

- "That GSTIN is not valid. It has 15 characters, like 21AAACB1234C1Z5, and the last one is a check digit.": check for typing mistakes (O and 0, I and 1).
- "Your GSTIN is registered in …; the state must match.": choose the GSTIN's state.
- "IFSC looks like SBIN0001234", "UPI ID looks like name@bank", "PAN looks like ABCDE1234F": correct the format.
- "Keep at least one payment method switched on.": switch one back on.
- "Image storage is not set up on this server, so images cannot be uploaded yet.": contact support.

## Frequently asked questions

### Do changed settings change my old invoices?

The amounts, lines, GST and terms on saved documents do not change. Letterhead details, bank details and the logo on a PDF are taken from the current settings each time it is downloaded.

### Can I have different numbering for different branches?

No. Each company has one series per document type.

### Can I change the currency?

No. ChefoTrack bills in Indian rupees.
