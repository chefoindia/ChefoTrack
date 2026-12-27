---
id: troubleshooting-template-formatting-incorrect
title: "Template formatting is incorrect"
slug: troubleshooting/template-formatting-incorrect
category: troubleshooting
order: 84
description: "Fixes for PDF layout problems in ChefoTrack document designs: changes not showing, missing columns or sections, Rs. instead of ₹, question marks instead of Odia or Hindi text, empty fields, odd page breaks, style options with no effect."
audience: [owner]
module: pdf-templates
permissions: [templates.manage]
status: available
keywords: [template not working, design not applied, pdf layout wrong, column missing, hsn column missing, gst column missing, rupee symbol missing, rs instead of rupee, question marks in pdf, odia text pdf, hindi text pdf, field blank, page break, text cut, background colour not showing, border not showing, bold not working, template changes not visible]
related: [pdf-templates/customize-template, pdf-templates/overview, pdf-templates/dynamic-fields, troubleshooting/logo-not-appearing-on-pdfs]
reviewed: 2026-12-27
---

## Problem

PDFs do not look as you designed them: changes do not appear, a column or section is missing, symbols or text print wrongly, or a setting has no effect.

## Possible causes

1. **The changes are not published.** **Save draft** keeps them but "Documents still print with the published version."
2. **The design you edited is not the default** for that document type.
3. **A column hides itself** when it would be empty: **SAC/HSN** when **Ask for SAC / HSN codes** is off or no line has a code; **GST**, **Tax** and **Taxable** on documents without GST. **Disc.**, **Taxable** and **Tax** are off in some ready-made designs.
4. **A section is hidden or has nothing to print**: bank details with no bank details saved, a QR code with no UPI ID or no balance, a payment summary on a draft.
5. **₹ prints as "Rs."** The built-in PDF fonts have no rupee sign. This is expected.
6. **Odia, Hindi or other non-English letters print as "?".** The PDF fonts support English letters only.
7. **A field prints nothing**: it does not apply to that document type, has no value, or is misspelt (single braces).
8. **Align** and **Text colour** under **Text and spacing** work on some sections only. (**Padding**, **Background**, **Bold** and **Border** apply to every section; a section with nothing to print shows no box.)
9. **Too much on one page**: large logo, large margins or A5 paper push content onto more pages.

## How to identify the issue

1. In the designer, look at the badges: **Unsaved changes** or **Draft saved, not published** means cause 1.
2. On **Business → Document designs**, check which card has **Default**.
3. Choose the real document in **Preview with** in the designer and compare with **Sample data**.
4. Check the Style tab **Columns** list and the Layout tab sections (**Shown** / **Hidden**).

## How to fix it

1. Click **Publish** in the designer.
2. Make the edited design the default (**⋯ → Make default** on its card).
3. Tick the columns you want in **Style → Columns**; for SAC/HSN, switch on **Ask for SAC / HSN codes** in Billing settings and enter codes on lines.
4. Switch the section to **Shown** and fill the data it needs (bank details, UPI ID).
5. Write customer names and line text in English letters for the PDF.
6. Use fields exactly as listed on the **Fields** tab, in double braces.
7. Where **Align** or **Text colour** has no effect on a section, use **Padding**, **Background**, **Bold**, **Border**, **Space above**, **Font size**, the letterhead style, **Table style** and the colour settings instead.
8. Reduce the logo **Width** and the margins, or use A4.
9. If nothing helps, **Reset** the design to its original ready-made look (the current one stays in **Versions**).

## Expected result

The live preview with a real document and the downloaded PDF look the same and show your changes.

## When to contact support

If a published default design still prints differently from its live preview, note the design name, version and a document number and contact ChefoTech support: phone/WhatsApp **+91 99381 79834** (or +91 97777 05759), e-mail **chefoindia25@gmail.com**.
