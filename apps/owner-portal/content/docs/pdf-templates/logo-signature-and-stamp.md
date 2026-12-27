---
id: pdf-templates-logo-signature-stamp
title: "Logo, signature and company stamp on PDFs"
slug: pdf-templates/logo-signature-and-stamp
category: pdf-templates
order: 30
description: "How to put your company logo, authorised signature and company stamp on ChefoTrack quotations, invoices and receipts: uploading, image rules, the signatory label, logo size and position, and using another logo image."
audience: [owner, accountant]
module: pdf-templates
permissions: [finance.settings, templates.manage, settings.manage]
status: available
keywords: [logo, company logo, add logo to invoice, signature, digital signature image, authorised signatory, stamp, company seal, rubber stamp, logo size, logo position, letterhead logo, png logo, transparent signature, upload signature]
related: [pdf-templates/customize-template, settings/billing-settings, troubleshooting/logo-not-appearing-on-pdfs, pdf-templates/overview]
reviewed: 2026-12-27
---

This article shows how to add your logo, signature and company stamp so they print on your PDFs.

## What it does

- The **company logo** prints in the letterhead of every quotation, invoice, receipt, work order, credit note, statement and report.
- The **signature** image and the **company stamp** print in the **Signature** section, above the signatory label (for example "For Sharma Cooling Services … Authorised signatory").

The images are stored once and used by every design. The design decides whether, where and how big they print.

> [!NOTE]
> A scanned signature on a PDF is an image, not a digital signature certificate. ChefoTrack does not sign PDFs with a DSC.

## Why use it

Customers and their accounts teams often reject invoices without the supplier's signature and stamp.

## Who can use it

| Task | Permission |
|---|---|
| Upload or replace the company logo | *settings.manage* (owner). Others see "Only the owner can change the logo." |
| Upload, replace or remove the signature and stamp | *Billing settings (GST, numbering, bank)* (`finance.settings`) |
| Show, size and place them in a design | *Design document templates* (`templates.manage`) |

## Before you start

- Images must be **PNG or JPEG** and **under 2 MB**.
- Use a **PNG with a transparent background** for the signature and stamp so they do not print as white boxes over lines.
- A wide logo (for example 4:1) prints best; ChefoTrack allows a wide logo up to three times the set width.
- Image storage must be set up on the ChefoTrack server. If it is not, the card says "Image storage is not set up on this server, so images cannot be uploaded yet."

## Where to find it

**Sidebar → Business → Billing settings → Bank and signature** tab, card **Logo, signature and stamp**.

The company logo is the same one as in your company profile, so changing it in either place changes it everywhere.

<!-- screenshot: /business/settings | Bank and signature tab with the Logo, signature and stamp card -->
![Screenshot of the Billing settings page in the ChefoTrack Owner portal](/docs-assets/portal/billing-settings.webp "Billing settings — shown with an example company")

## Step by step

1. Open **Business → Billing settings → Bank and signature**.
2. Under **Company logo**, click **Upload** (or **Replace**) and choose the file. "Logo uploaded. New PDFs print it."
3. Under **Signature**, click **Upload** and choose the signature image.
4. Under **Company stamp**, click **Upload** and choose the stamp image.
5. Fill **Signatory label**, for example "Authorised signatory" or "Proprietor", and click **Save**.
6. Open **Business → Document designs**, open the default design for each document type and check:
   - **Page** tab: **Show logo**, **Width** (20–240 points; the default is 64) and **Position**.
   - **Layout** tab: the **Signature** section is **Shown**, with **Print the signature image** and **Print the company stamp** switched on.
7. Check the live preview, then **Publish** if you changed the design.

**Remove** under Signature or Company stamp takes the image off. There is no remove button for the company logo; to stop printing it, switch off **Show logo** in the design.

## Using a different logo on one design

On the **Page** tab, **Other logo image (https address)** prints another image instead of the company logo on that design only, for example a brand logo for a sister business. It must be a public **https** address of a **PNG or JPEG** under 5 MB that loads within 6 seconds. Leave it empty to use the company logo.

## How the logo is placed

| Letterhead style | Logo position |
|---|---|
| Formal, Colour band | Left |
| Classic, Split | Left, or right when **Position** is Right |
| Centred | Centre, above the name |
| Minimal | Right |

## What happens next

The next PDF you open or download shows the new images, including PDFs of older documents. Images are kept in memory on the server for up to 10 minutes; a replaced logo has a new address, so it shows straight away.

## Common mistakes

- Uploading a photo of a signature on white paper as JPEG: it prints with a white or grey box. Remove the background and save as PNG.
- Uploading a WebP or SVG logo through another tool and pasting its address in **Other logo image**: only PNG and JPEG print.
- Switching off **Show logo** in one design and forgetting it.

## Troubleshooting

See [Logo is not appearing on PDFs](/docs/troubleshooting/logo-not-appearing-on-pdfs).

## Frequently asked questions

### Can different signatories sign different documents?

There is one signature image and one signatory label for the company. The **Signatory label** can be changed per design in the Signature section, but the image is the same.

### Can the customer sign the PDF?

Add a **Second signature (optional)** label such as "Customer signature" in the Signature section. It prints an empty signature line for a printed copy; ChefoTrack has no electronic signing of invoices.
