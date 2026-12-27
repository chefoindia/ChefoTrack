---
id: pdf-templates-customize
title: "Customize a document design"
slug: pdf-templates/customize-template
category: pdf-templates
order: 20
description: "Using the ChefoTrack document designer: sections and their order, letterhead styles, fonts, colours, table style and columns, paper size, orientation, margins, page numbers, watermarks, live preview, save draft, publish, versions, reset and default."
audience: [owner]
module: pdf-templates
permissions: [templates.manage]
status: available
keywords: [customize invoice, edit template, template designer, change font, change colour, invoice colour, table columns, hide column, rename column, page size, a4, a5, letter, legal, landscape, margins, page numbers, watermark, footer, header, letterhead style, publish template, template versions, undo template, reset template, live preview, header footer]
related: [pdf-templates/overview, pdf-templates/logo-signature-and-stamp, pdf-templates/dynamic-fields, troubleshooting/template-formatting-incorrect, settings/billing-settings]
reviewed: 2026-12-27
---

This article walks through the document designer: changing sections, look, columns and page settings, checking the live preview, and publishing so new PDFs use your changes.

```video
title: Change how your PDFs look
src: /docs-assets/video/pdf-design.mp4
captions: /docs-assets/video/pdf-design.vtt
poster: /docs-assets/video/pdf-design.webp
duration: 0:29
transcript: Business → Document designs. Each document type has its own designs.
Start from a ready style: Formal, Classic, Modern, Minimal or Elegant.
Change colours, fonts, sections and wording; the preview is the real PDF.
Publish when you are happy. Earlier versions are kept, so you can go back.
```

## What it does

The designer edits one design (template) of one document type. Changes are made on a working copy. Nothing prints with your changes until you click **Publish**. Each publish is a new **version**; the last 30 are kept and any of them can be restored.

## Why use it

To make your PDFs match your letterhead and the way your customers expect an invoice or quotation to look: your colours, the columns they need, your own wording in the footer, A5 receipts and so on.

## Who can use it

*Design document templates* (`templates.manage`). The owner by default.

## Before you start

- Fill in **Billing settings** (business details, GSTIN, bank, UPI, signatory) and upload your **logo, signature and stamp**. The designer only arranges this information; it does not hold it. See [Logo, signature and stamp](/docs/pdf-templates/logo-signature-and-stamp).
- Consider **Duplicate** on the default design and editing the copy, so the default is untouched until you are happy.

## Where to find it

**Sidebar → Business → Document designs →** choose the type tab **→ Open designer** on a design's card.

<!-- screenshot: /business/templates/[id] | Designer with the Layout tab on the left and the live preview on the right -->

The top bar has: the **Template name** (click to rename; it saves when you leave the box), badges (document type, **Version** *n*, **Default**, **Unsaved changes** or **Draft saved, not published**), **Undo** (Ctrl+Z) and **Redo** (Ctrl+Y), **Versions**, **Reset**, **Save draft** and **Publish**.

On the left are four tabs: **Layout**, **Style**, **Page**, **Fields**. On the right is the **Live preview**.

## Step by step

1. Open the design in the designer.
2. Make your changes in the tabs (described below). The preview redraws about a second after each change.
3. To see the change on a real document, choose one in **Preview with** above the preview instead of **Sample data**.
4. Click **Save draft** to keep work in progress ("Draft saved. Documents still print with the published version.").
5. Click **Publish**. Optionally type **What changed (optional)**, for example "New bank details, bigger logo", and click **Publish**. "Every PDF made from now on uses it."
6. If this design is not the default yet, make it the default on the **Document templates** page.

## Layout tab: sections

"Drag to reorder. Switch off what should not print. Click a section to change it." Each section can also be moved with **Move up** / **Move down** and switched between **Shown** and **Hidden**. **Add** adds a section that is not in the design yet; **Custom text**, **Divider line** and **Space** can be added as many times as you like, and only those (and the QR code) can be removed.

| Section | What it prints | Options |
|---|---|---|
| **Letterhead** | Logo, company name, address, GSTIN | **Letterhead style**: Formal (black and white, double rule), Classic (logo left, details beside it), Colour band across the top, Centred, Minimal (logo right), Split (name left, details right). **Show address**, **Show GSTIN**, **Show phone and e-mail** |
| **Document title** | QUOTATION, TAX INVOICE… | **Title** (your own word, for example ESTIMATE), **Show status (Draft, Paid…)**, **Copy label (optional)** such as "Original for recipient" |
| **Number and dates** | Number, date, due date, reference, place of supply | **Arrangement**: Grid, One under another, In a box |
| **Customer / bill to** | Billing and service address | **Heading** (default "Bill to"), **Show the service location** |
| **Items table** | Services, quantities, rates | Columns are set on the Style tab |
| **Totals** | Subtotal, discounts, GST, round off, grand total | |
| **Amount in words** | "Rupees … only" | |
| **GST summary** | Tax by rate | **Heading** |
| **Payment summary** | Advance, payments, credit notes, balance | **Heading** |
| **Receipt details** | Amount, method, invoices paid (receipts) | |
| **Statement table** / **Report table** | The rows of a statement or report | |
| **Bank details** | Account name, number, IFSC, bank, branch, UPI ID | **Heading** |
| **QR code** | **UPI payment of the balance** (needs a UPI ID in Billing settings) or **Link to the online quotation** | **Size**, **Caption** |
| **Notes**, **Terms** | The document's notes; terms and payment terms | **Heading** |
| **Signature** | "For *company*", signature image, stamp, signatory label | **Signatory label** (default "Authorised signatory"), **Second signature (optional)** such as "Customer signature", **Print the signature image**, **Print the company stamp** |
| **Custom text** | Your own text with fields such as `{{customer_name}}` | **Heading (optional)**, **Text**. See [Dynamic fields](/docs/pdf-templates/dynamic-fields) |
| **Divider line** | A line | **Thickness** |
| **Space** | Empty space | **Height (points)** |
| **Footer** | Your text at the bottom of every page | **Footer text**, default `{{company_name}} · {{company_phone}} · {{company_email}}` |

Under **Text and spacing** each section also has **Space above**, **Font size**, **Align**, **Text colour**, **Padding**, **Background**, **Bold** and **Border**:

| Setting | What it does in the PDF |
|---|---|
| **Padding** | Space, in points, between the section's edge and its content, on all four sides |
| **Background** | Fills the section's area with the colour, behind its content |
| **Border** | Draws a thin outline (in the **Lines** colour) round the section |
| **Bold** | Prints the section's regular text in the bold face |

A background or border with no padding set keeps 4 points between the edge and the content. A boxed section that fits on one page is kept together on one page; a longer one carries its background and border onto each page it runs over. A section with nothing to print gets no box. The ready-made designs set none of these four, so they print as before.

> [!NOTE]
> **Align** and **Text colour** affect only some sections (for example the title, headings, custom text and divider). Check the preview.

A section with nothing to print is skipped: for example the QR code on an invoice with no balance, or bank details when none are saved.

## Style tab: look, fonts, colours, table

- **Start from a look**: applies the type, colours and table style of one of the ready-made designs. "Your sections stay as they are."
- **Font**: **Sans-serif (Helvetica)**, **Serif (Times)**, **Monospace (Courier)**. **Text size**: 6 to 14 points.
- **Colours**: **Main colour**, **Accent**, **Text**, **Secondary text**, **Lines**, **Table header**, **Table header text**, **Row stripe**, **Page background**.
- **Items table**: **Table style** (**Lined**, **Striped rows**, **Boxed**, **Minimal**), **Show each line's description**.
- **Columns**: tick to show, rename the heading (up to 40 characters), set the width (a share of the table, 1–100), and move a column earlier with the up arrow. The columns are **#**, **Service / description**, **SAC/HSN**, **Qty**, **Unit**, **Rate**, **Disc.**, **Taxable**, **GST** (rate), **Tax**, **Amount**. **Service / description** and **Amount** cannot be hidden.

Some columns hide themselves on a document when they would be empty: **SAC/HSN** when **Ask for SAC / HSN codes** is off or no line has a code; **GST**, **Tax** and **Taxable** when the document has no GST. When the **Taxable** column is shown, the **Amount** column shows each line's total including GST.

## Page tab: paper, logo, page numbers, watermark

| Setting | Choices |
|---|---|
| **Size** | **A4**, **A5 (half page)**, **Letter**, **Legal** |
| **Orientation** | **Portrait**, **Landscape** (financial reports with more than 8 columns always print landscape) |
| **Margin top / right / bottom / left** | 10 to 150 points (72 points = 1 inch) |
| **Show logo**, **Width** (20–240 points), **Position** | Position applies to the Classic and Split letterheads (left or right); the others place the logo themselves |
| **Other logo image (https address)** | Leave empty to use the company logo |
| **Show page numbers**, **Text**, **Position** | Text uses `{page}` and `{pages}`, default "Page {page} of {pages}" |
| **Print status watermarks**, **Use other wording (optional)** | DRAFT, CANCELLED, NOT CONFIRMED… across the page; your wording (up to 30 characters, for example NOT VALID) replaces the status word |

## Fields tab

The list of fields you can put in custom text and the footer. Click one to copy it. See [Dynamic fields](/docs/pdf-templates/dynamic-fields).

## Versions, reset and undo

- **Undo** / **Redo** step through your unsaved changes (up to 80 steps).
- **Versions**: "Each publish is kept (the last 30). Open one in the designer to look at it, or restore it straight away." **Restore** publishes that old design again as a new version.
- **Reset**: "The template goes back to the ready-made design it started from and is published. The current design stays in Versions, so this can be undone."
- If you leave with unsaved changes, they are lost unless you clicked **Save draft**.

## Example

Sharma Cooling Services wants A4 tax invoices with a navy letterhead, no **#** column, "Original for recipient", and a line thanking the customer by name:

1. **Document designs → Invoice**, **⋯ → Duplicate** on **Formal Tax Invoice**, name it "Sharma tax invoice", open it.
2. **Style**: **Start from a look → Classic Corporate Invoice** (serif, navy). In **Columns**, untick **#**.
3. **Layout → Document title**: keep **Copy label** "Original for recipient".
4. **Layout → Add → Custom text**, Text: `Thank you, {{customer_name}}. Please quote {{invoice_number}} with your payment.` Move it above **Signature**.
5. Choose a real invoice in **Preview with** and check it.
6. **Publish**, then on the Document templates page **⋯ → Make default**.

## What happens next

Every invoice PDF made after publishing, including old invoices downloaded again, uses the new design. E-mailed invoices attach the new design too.

## Common mistakes

- Publishing a design that is not the default, then expecting invoices to change.
- Setting a large logo width and big margins on A5: the letterhead takes half the page.
- Typing ₹ in custom text: it prints as "Rs.".

## Troubleshooting

See [Template formatting is incorrect](/docs/troubleshooting/template-formatting-incorrect) and [Logo is not appearing on PDFs](/docs/troubleshooting/logo-not-appearing-on-pdfs).

## Frequently asked questions

### Can I use my own font?

No. The designer offers Helvetica, Times and Courier only.

### Can I add my own column, for example "Model number"?

No. Columns are fixed; put extra details in each line's description and switch on **Show each line's description**.

### Can I place items anywhere on the page?

No. Sections print one below the other in the order you set; you control the order, spacing, alignment and sizes, not free positions.
