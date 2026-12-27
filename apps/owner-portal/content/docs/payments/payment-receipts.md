---
id: payments-receipts
title: "Payment receipts"
slug: payments/payment-receipts
category: payments
order: 50
description: "When ChefoTrack gives a payment receipt number (REC-2026-0001), what the receipt PDF shows, how to view, download and print it, and the difference between a receipt and a payment acknowledgement."
audience: [owner, accountant, manager]
module: payments
permissions: [payments.view]
status: available
keywords: [payment receipt, receipt, money receipt, receipt pdf, download receipt, print receipt, receipt number, REC-2026-0001, payment acknowledgement, acknowledgment, proof of payment, rasid, receipt for advance]
related: [payments/record-payment, payments/payment-status, pdf-templates/overview, pdf-templates/customize-template, troubleshooting/pdf-not-downloading]
reviewed: 2026-12-27
---

This article explains when a payment gets a receipt, what the receipt shows and how to give it to the customer.

## What it does

A payment receipt is the customer's proof that you received their money. ChefoTrack gives a **receipt number** from your receipt series (for example `REC-2026-0031`) at the moment a payment is **confirmed**: either recorded as received, or confirmed later. The receipt year comes from the payment's date. Pending payments have no receipt number.

The receipt PDF is made with your default **Payment receipt** design (built-in default: **Formal Payment Receipt**) and shows:

| Part | Content |
|---|---|
| Title | **PAYMENT RECEIPT** for a confirmed or refunded payment |
| Status | **RECEIVED**; **PARTLY REFUNDED** when part of it was refunded; **REFUNDED** when refunds add up to the whole payment |
| Number and dates | **Receipt no.**, **Payment ref.** (the `PAY-` number), **Date**, **Method**, **Transaction ref.** |
| Received from | Customer name, billing address, phone and GSTIN |
| Receipt details | **AMOUNT RECEIVED**, paid by (method), reference and date |
| Applied to | A table of the invoices it pays: invoice number, invoice date, amount applied |
| Kept as advance / credit | The part not applied to any invoice, if any |
| Amount in words | For example "Rupees Six Thousand One Hundred Sixteen Only" |
| Notes | The payment's notes, and "Refunded: Rs. …" if money was refunded |
| Signature | Your signatory label, signature and stamp, as set in the design |

If a payment that had a receipt is later **reversed**, its PDF prints as **PAYMENT ACKNOWLEDGEMENT** with the status and watermark **REVERSED**.

## Why use it

Customers, especially societies, companies and government offices, ask for a receipt against every payment, including advances.

## Who can use it

Anyone with *View payments* (`payments.view`): Owner, Accountant and Manager by default.

## Before you start

The payment must be **confirmed**. See [Payment status](/docs/payments/payment-status).

## Where to find it

**Sidebar → Business → Payments →** open the payment. The **PDF** and download buttons at the top appear once the payment has a receipt number.

<!-- screenshot: /business/payments/[id] | Confirmed payment page with the receipt PDF and download buttons -->
![Screenshot of the Payment page in the ChefoTrack Owner portal](/docs-assets/portal/payment-detail.webp "Payment — shown with an example company")

## Step by step

1. Open the confirmed payment.
2. Click **PDF** to open the receipt in a new tab (print it from there), or click the download arrow. The file is named like `Receipt REC-2026-0031.pdf`.
3. Send the file to the customer yourself, for example on WhatsApp or by e-mail.

## Example

Kalinga Residency RWA pays ₹10,000 by NEFT (UTR SBIN226354789012). ₹6,116 is applied to `INV-2026-0014` and ₹2,950 to `INV-2026-0019`; ₹934 is left over. Receipt `REC-2026-0036` shows **AMOUNT RECEIVED Rs. 10,000.00**, both invoices in **Applied to**, and **Kept as advance / credit Rs. 934.00**.

## What happens next

The receipt always reflects the payment as it is now: if you later apply the ₹934 to another invoice, a fresh download lists that invoice too. ChefoTrack does not store old PDF files; each download is drawn again with the current published design.

## Common mistakes

- Looking for the receipt on a pending payment. Confirm it first.
- Expecting a receipt e-mail. ChefoTrack does not e-mail receipts; download and share the PDF.

## Troubleshooting

- The PDF buttons are missing: the payment is pending or failed, so it has no receipt number.
- The PDF does not open: see [PDF is not downloading](/docs/troubleshooting/pdf-not-downloading).
- The logo is missing: see [Logo is not appearing on PDFs](/docs/troubleshooting/logo-not-appearing-on-pdfs).

## Frequently asked questions

### Can I change the receipt number?

No. It comes from the receipt series in **Billing settings → Numbering** (prefix `REC` by default) and is given once.

### Can I change how receipts look?

Yes. Under **Business → Document designs → Payment receipt** choose or edit a design and make it the default. **Compact Receipt** is an A5 design. See [Customize a document design](/docs/pdf-templates/customize-template).

### Does a receipt show GST?

No. A receipt records money received; GST is on the invoice.
