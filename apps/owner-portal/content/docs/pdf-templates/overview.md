---
id: pdf-templates-overview
title: "Document designs (PDF templates): how they work"
slug: pdf-templates/overview
category: pdf-templates
order: 10
description: "What document designs are in ChefoTrack, the seven document types, the ready-made designs and which one is used by default, how a document's PDF is produced, and what designs can and cannot change."
audience: [owner, accountant]
module: pdf-templates
permissions: [templates.manage]
status: available
keywords: [pdf template, document design, invoice template, invoice format, quotation format, receipt format, pdf design, letterhead, default template, change invoice design, invoice layout, gst invoice format, print format, bill format, template list]
related: [pdf-templates/customize-template, pdf-templates/logo-signature-and-stamp, pdf-templates/dynamic-fields, settings/billing-settings, troubleshooting/template-formatting-incorrect, troubleshooting/pdf-not-downloading]
reviewed: 2026-12-27
---

This article explains how ChefoTrack produces your PDFs, which ready-made designs you can start from, and how the default design of each document type is chosen.

## What it does

Every PDF in Quotation & Billing is drawn by ChefoTrack's server from two things:

1. **The document's data**: the quotation, invoice, payment, work order, credit note, customer statement or report.
2. **A design** (template): the paper size, fonts, colours, letterhead, which sections print and in what order, the table columns, the footer and the watermark.

There is one list of designs per document type:

| Document type (as shown) | Used for | Built-in default design |
|---|---|---|
| **Quotation** | Quotation PDFs and e-mails | Formal |
| **Invoice** | Invoice PDFs and e-mails | Formal Tax Invoice |
| **Payment receipt** | Receipt PDFs | Formal Payment Receipt |
| **Work order** | Work order (job sheet) PDFs | Formal Work Order |
| **Credit note** | Credit note PDFs | Formal Credit Note |
| **Customer statement** | Statement of account PDFs | Formal Statement |
| **Financial report** | PDF downloads of the financial reports | Formal Report |

Each type has exactly one **default** design. Every PDF of that type, downloaded or e-mailed, uses the default's **published** version. If you have never made a design for a type, ChefoTrack uses the built-in default above.

> [!NOTE]
> ChefoTrack does not keep a stored copy of each PDF. A document is drawn again every time it is opened, downloaded or e-mailed, with its current data and the default design as published at that moment. If you change the design, older invoices print in the new design the next time you download them. Keep the files you sent if you need the exact copy.

## Ready-made designs

| Document | Designs you can start from |
|---|---|
| Quotation | **Formal**, **Classic Corporate**, **Modern Business**, **Minimal Professional**, **Elegant Service Proposal** |
| Invoice | **Formal Tax Invoice** (taxable value column, "Original for recipient"), **Modern Blue Tax Invoice**, **Classic Corporate Invoice**, **Modern Minimal Invoice**, **Detailed Service Invoice** (discount, taxable and tax per line) |
| Payment receipt | **Formal Payment Receipt**, **Modern Blue Receipt**, **Corporate Receipt**, **Compact Receipt** (A5) |
| Work order | **Formal Work Order**, **Modern Blue Work Order** |
| Credit note | **Formal Credit Note**, **Modern Blue Credit Note** |
| Customer statement | **Formal Statement**, **Modern Blue Statement** |
| Financial report | **Formal Report**, **Modern Blue Report** (landscape) |

The "Formal" designs are black and white with a boxed table and grey rules, made for printing.

## What every PDF includes

- **Amounts** in Indian grouping with "Rs." (for example "Rs. 1,25,000.00"). The built-in PDF fonts have no ₹ sign, so ₹ is always printed as "Rs.".
- The **items table header repeats** on every page when the table runs over; long documents flow onto as many pages as needed. The payment summary is kept together on one page, and short paragraphs are not split.
- The **footer** and **page numbers** ("Page 1 of 2" by default) on every page.
- **Watermarks** for documents that are not final: **DRAFT**, **CANCELLED**, **NOT CONFIRMED** (pending payment acknowledgement), **SUPERSEDED** (an old quotation revision), unless you switch status watermarks off.
- A small **"Made with ChefoTrack"** credit on every page, linked to track.chefo.in, on the side away from the page numbers. It cannot be removed from a design.

## Why use it

One design is applied to every document of a type, so all your invoices look the same and carry the right GST details, bank details and signature without retyping.

## Who can use it

- Create, edit, publish and choose default designs: *Design document templates* (`templates.manage`). By default only the **owner** has it; the owner can give it to another role under **Settings → Role permissions**.
- Everyone who can view a document can download its PDF; they always get the default design.

## Where to find it

**Sidebar → Business → Document designs**. The page is titled **Document templates**: "How your quotations, invoices and receipts look as PDFs. Each document type has a default; changes apply to documents printed after you publish."

<!-- screenshot: /business/templates | Document templates page with the document type tabs and template cards showing the Default badge -->
![Screenshot of the Document designs page in the ChefoTrack Owner portal](/docs-assets/portal/document-designs.webp "Document designs — shown with an example company")

## Step by step: choose a different default

1. Open **Business → Document designs** and choose the document type tab, for example **Invoice**.
2. On a design's card, click **⋯ → Preview PDF** to see it with sample data.
3. Click **⋯ → Make default**. You see "*Name* is now the default".

## Step by step: create a design

1. Click **New template**.
2. Choose the **Document** type.
3. Click one of the ready-made designs ("(built-in default)" marks the first one).
4. Type a **Name** and, if wanted, tick **Make it the default for invoices** (or the chosen type). The first design you create for a type becomes the default automatically.
5. Click **Create and open designer**. See [Customize a document design](/docs/pdf-templates/customize-template).

## Managing designs

On each card's **⋯** menu:

- **Preview PDF**: the published design with sample data.
- **Make default**.
- **Open designer** (button on the card): edit the design.
- **Duplicate**: a copy named "*name* (copy)", to try changes without touching the original.
- **Archive**: hides it from the list ("Archived. Documents already printed are not affected."). The default cannot be archived: make another one default first. **Show archived** lists them again, with **Restore**.

Cards show the badges **Default**, **Unpublished changes** and **Archived**, and "Version *n* · changed *time*".

## What designs cannot change

- The numbers and totals: they always come from the document.
- Which design a single document uses: the buttons always use the type's default.
- Fonts outside Helvetica, Times and Courier, and scripts other than English letters. Odia or Hindi text in a customer name or line prints as "?".
- The "Made with ChefoTrack" credit.

## Common mistakes

- Editing a design and not clicking **Publish**. Saved drafts are never used for documents.
- Editing a design that is not the default and wondering why invoices did not change.

## Troubleshooting

- [Template formatting is incorrect](/docs/troubleshooting/template-formatting-incorrect)
- [Logo is not appearing on PDFs](/docs/troubleshooting/logo-not-appearing-on-pdfs)
- [PDF is not downloading](/docs/troubleshooting/pdf-not-downloading)

## Frequently asked questions

### Can I upload my own Word or HTML invoice format?

No. Designs are built in the ChefoTrack designer from sections. You can match most letterhead layouts with the letterhead styles, colours, columns and custom text.

### Can I print duplicate and triplicate copies?

There is one **Copy label** per design (for example "Original for recipient"). To print a "Duplicate for supplier" copy, make a second design with that label, make it default for a moment, download, then switch back.

### Does the design change the e-mail text?

No. The e-mail text is fixed; the design controls only the attached PDF.
