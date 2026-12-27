---
id: troubleshooting-pdf-not-downloading
title: "PDF is not downloading or opening"
slug: troubleshooting/pdf-not-downloading
category: troubleshooting
order: 82
description: "What to do when the PDF or download button of an invoice, quotation, receipt, credit note, statement or financial report does nothing, opens a blank tab, or shows an error."
audience: [owner, accountant, manager]
module: pdf-templates
permissions: [invoices.view, payments.view, finance.reports]
status: available
keywords: [pdf not downloading, pdf not opening, blank tab, invoice pdf error, receipt pdf missing, download button not working, popup blocked, pdf blank page, cannot print invoice, pdf button missing, session expired pdf]
related: [invoices/download-and-send-invoice, payments/payment-receipts, pdf-templates/overview, troubleshooting/logo-not-appearing-on-pdfs, troubleshooting/report-export-not-downloading]
reviewed: 2026-12-27
---

## Problem

Clicking **PDF** or the download arrow on a quotation, invoice, payment, credit note, customer statement or financial report does nothing, opens an empty tab, shows an error message, or the file does not appear in your downloads.

## Possible causes

1. **The browser blocked the new tab.** **PDF** opens a new tab first and then loads the file into it.
2. **The browser saved the file silently**, or asked where to save it and the dialog is behind the window.
3. **Your session has ended** (you were signed out), so the server refused the request.
4. **You do not have permission** for that document type (for example *View payments* for a receipt, *Financial reports* for reports, *View invoices* or *View payments* for customer statements).
5. **The document no longer exists for you**, or you are in another company.
6. **The receipt button is missing** because the payment is pending or failed and has no receipt number yet.
7. **A slow or interrupted connection.** The PDF is made on the server each time, which can take a few seconds for long documents.
8. **An unexpected server error** while drawing the PDF.

## How to identify the issue

1. Look for a red message at the bottom of the screen after clicking; it says what went wrong (for example a permission or sign-in message).
2. Look for a blocked pop-up icon in the browser's address bar.
3. Check your browser's downloads list (Ctrl+J in Chrome and Edge).
4. Try the other button: if **PDF** fails, try the download arrow, and the other way round.
5. Try another document of the same type, and the same document in another browser.

## How to fix it

1. Allow pop-ups for the ChefoTrack Owner portal in your browser settings, then click **PDF** again.
2. Use the download arrow instead and open the file from your downloads.
3. Reload the page. If you are asked to sign in, sign in again and retry.
4. If you see a permission message, ask the owner to give your role the right permission under **Settings → Role permissions**.
5. For a receipt, confirm the payment first (see [Payment status](/docs/payments/payment-status)).
6. On a slow connection, wait for the button's spinner to stop before clicking again.
7. If the PDF opens but the logo is missing, see [Logo is not appearing on PDFs](/docs/troubleshooting/logo-not-appearing-on-pdfs). If the layout looks wrong, see [Template formatting is incorrect](/docs/troubleshooting/template-formatting-incorrect).

## Expected result

**PDF** opens the document in a new tab, and the download arrow saves a file named like `Invoice INV-2026-0014.pdf` or `Receipt REC-2026-0031.pdf`.

## When to contact support

If one particular document fails every time while others work, note its number, the button, the time and the exact message, and contact ChefoTech support: phone/WhatsApp **+91 99381 79834** (or +91 97777 05759), e-mail **chefoindia25@gmail.com**.
