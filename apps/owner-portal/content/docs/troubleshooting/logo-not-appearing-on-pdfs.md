---
id: troubleshooting-logo-not-appearing-on-pdfs
title: "Logo is not appearing on PDFs"
slug: troubleshooting/logo-not-appearing-on-pdfs
category: troubleshooting
order: 83
description: "Why your company logo, signature or stamp does not print on ChefoTrack quotations, invoices and receipts, and how to fix it."
audience: [owner, accountant]
module: pdf-templates
permissions: [templates.manage, finance.settings, settings.manage]
status: available
keywords: [logo not showing, logo missing pdf, logo not printing, signature not showing, stamp not showing, blank logo, logo too small, logo cut, invoice without logo, letterhead logo missing, upload logo error]
related: [pdf-templates/logo-signature-and-stamp, pdf-templates/customize-template, settings/billing-settings, troubleshooting/template-formatting-incorrect]
reviewed: 2026-12-27
---

## Problem

The company logo (or the signature or stamp) does not appear on PDFs, although you uploaded it.

## Possible causes

1. **No logo is uploaded**, or the upload failed.
2. **Show logo is off** in the design's **Page** tab, or the **Signature** section is hidden or has **Print the signature image** / **Print the company stamp** switched off.
3. **The design was changed but not published**, or a different design is the default for that document type.
4. **Other logo image (https address)** in the design points to an image that cannot be used: not https, not PNG or JPEG (for example WebP or SVG), 5 MB or larger, or it does not load within 6 seconds.
5. **The image server was briefly unreachable.** A failed image is remembered for up to 10 minutes, so the PDF prints without it during that time.
6. **Image storage is not set up** on the server ("Image storage is not set up on this server, so images cannot be uploaded yet.").
7. **The logo is there but tiny or hidden** by a very small **Width**, or white on a white page.

## How to identify the issue

1. Open **Business → Billing settings → Bank and signature** and look at the **Logo, signature and stamp** card. "None" means nothing is uploaded.
2. Open **Business → Document designs**, the document type tab, and check which design has the **Default** badge.
3. Open that design. On the **Page** tab check **Show logo**, **Width** and **Other logo image (https address)**. On the **Layout** tab check the **Letterhead** and **Signature** sections are **Shown**.
4. Look at the **Live preview** with **Sample data**: if the logo shows there but not on a document, try that document in **Preview with**.

## How to fix it

1. Upload the logo as a **PNG or JPEG under 2 MB** (the owner only), and the signature and stamp likewise.
2. In the default design, switch on **Show logo** and set **Width** to at least 64; switch on the signature and stamp options.
3. Empty **Other logo image (https address)** to use the company logo, or replace it with an https PNG or JPEG address.
4. Click **Publish**, and make the design the default if it is not.
5. If the image server was unreachable, wait 10 minutes and download again.
6. If image storage is not set up, contact support.

## Expected result

The logo prints in the letterhead and the signature and stamp in the signature block of every new PDF, including old documents downloaded again.

## When to contact support

If the logo shows in Billing settings and in the designer preview but not on downloaded documents after 10 minutes, or uploads fail with a storage message, contact ChefoTech support: phone/WhatsApp **+91 99381 79834** (or +91 97777 05759), e-mail **chefoindia25@gmail.com**.
