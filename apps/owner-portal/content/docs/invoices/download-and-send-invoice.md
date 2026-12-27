---
id: invoices-download-send
title: "Download, print and e-mail an invoice, and send payment reminders"
slug: invoices/download-and-send-invoice
category: invoices
order: 60
description: "How to view, download and print an invoice PDF in ChefoTrack, e-mail it to the customer with the PDF attached, and send a payment reminder. What the e-mail contains and what to do when e-mail is not set up."
audience: [owner, accountant, manager]
module: invoices
permissions: [invoices.view, invoices.manage]
status: available
keywords: [download invoice, invoice pdf, print invoice, email invoice, send invoice, mail invoice, payment reminder, overdue reminder, share invoice, whatsapp invoice, invoice attachment, resend invoice, remind customer]
related: [invoices/issue-invoice, pdf-templates/overview, pdf-templates/customize-template, troubleshooting/pdf-not-downloading, invoices/remaining-balance]
reviewed: 2026-12-27
---

This article shows how to get an invoice to your customer: as a PDF you download or print, or by e-mail from ChefoTrack, and how to remind them to pay.

## What it does

- **PDF** opens the invoice PDF in a new browser tab, where you can read or print it.
- The **download** button (arrow icon next to **PDF**) saves the file, named like `Invoice INV-2026-0014.pdf` (`Invoice draft.pdf` for a draft).
- **E-mail invoice** sends the invoice to the customer with the PDF attached.
- **Send payment reminder** sends a reminder e-mail with the PDF attached and records when it was sent.

The PDF is drawn with your **default invoice design** (see [Document designs](/docs/pdf-templates/overview)). It always shows the invoice as it is now: number, status, payments, credit notes and balance.

## Why use it

Customers need the tax invoice for their records and to pay. The PDF carries your bank details, a UPI QR code for the balance and the GST details. A reminder with the balance and due date often gets an overdue invoice paid.

## Who can use it

- **PDF** and download: *View invoices* (`invoices.view`). Owner, Accountant and Manager by default.
- **E-mail invoice** and **Send payment reminder**: *Create and edit draft invoices* (`invoices.manage`). Owner and Accountant by default.

## Before you start

- To e-mail, the invoice must be **issued** (not a draft, not cancelled).
- The customer needs an e-mail address, or you type one in the dialog.
- E-mail delivery must be set up on the ChefoTrack server. If it is not, ChefoTrack says so and nothing is sent.

## Where to find it

**Sidebar → Business → Invoices →** open the invoice. **PDF** and the download button are at the top. **E-mail invoice** and **Send payment reminder** are in the **⋯** (More actions) menu.

<!-- screenshot: /business/invoices/[id] | Invoice page header with PDF, download and the More actions menu open showing E-mail invoice and Send payment reminder -->
![Screenshot of the Invoice page in the ChefoTrack Owner portal](/docs-assets/portal/invoice-detail.webp "Invoice — shown with an example company")

## Step by step: download or print

1. Open the invoice.
2. Click **PDF** to open it in a new tab, then print from the browser's PDF viewer. Or click the download arrow to save it.

A draft can also be opened as a PDF: it prints **DRAFT** across each page and the number shows as "DRAFT". A cancelled invoice prints **CANCELLED** across each page.

## Step by step: e-mail the invoice

1. Open the issued invoice.
2. Click **⋯ → E-mail invoice**.
3. Check **To** (filled with the customer's e-mail). To send to more people, type more addresses (press Enter or a comma after each), or click **Cc** or **Bcc** at the top right of the box. Addresses you used before, and your customers' e-mails, are suggested as you type. Bcc addresses are hidden from everyone else and are not shown in the history.
4. Optional: type a **Message**. If you leave it empty, a polite default is used: "Please find your invoice attached."
5. Click **Send**.
6. You see "Sent to …" when the e-mail went out, or "E-mail is not set up on the server; nothing was delivered." when it did not.

## Step by step: send a payment reminder

1. Open an invoice that is **Unpaid**, **Part paid** or **Overdue**.
2. Click **⋯ → Send payment reminder**. The dialog shows the balance due and the time of the last reminder, if any.
3. Check **To**, optionally type a **Message**, and click **Send**.

## What the e-mail contains

| | Invoice e-mail | Reminder e-mail |
|---|---|---|
| Subject | "Invoice INV-… from *your company*" | "Payment reminder: invoice INV-… from *your company*", or "Overdue: invoice INV-… from *your company*" when it is overdue |
| Text | Your message, or "Please find your invoice attached." | Your message, or "This is a reminder that invoice INV-… is due soon" / "is overdue". "The invoice is attached." |
| Facts | **Invoice**, **Invoice total**, **Balance due**, **Due date** | Same |
| How to pay | When a UPI ID is saved in Billing settings: "Pay by UPI to …", plus the account number and IFSC when saved | Same |
| Attachment | The invoice PDF | The invoice PDF |

The e-mail comes from ChefoTrack with your company name.

## What happens next

- The invoice history records **Sent** or **Reminded**, with "E-mailed to …". The entry is recorded even when e-mail delivery is not set up.
- A reminder also saves the time of the last reminder, shown the next time you open the reminder dialog.

## Common mistakes

- Trying to e-mail a draft: "Issue the invoice before sending it."
- A customer without an e-mail address: "This customer has no e-mail address. Add one, or download the PDF and share it."

## Troubleshooting

- The PDF does not open or download: see [PDF is not downloading](/docs/troubleshooting/pdf-not-downloading).
- The logo is missing: see [Logo is not appearing on PDFs](/docs/troubleshooting/logo-not-appearing-on-pdfs).

## Frequently asked questions

### Can I share an invoice on WhatsApp or as a link?

Not from ChefoTrack. Invoices have no customer link and no WhatsApp button (the approval link and WhatsApp share are for quotations). Download the PDF and send it in WhatsApp yourself.

### Are reminders sent automatically?

No. ChefoTrack sends a reminder only when you click **Send payment reminder**.

### Can I choose a different design for one invoice?

The invoice buttons always use the default invoice design. To change how invoices look, make another design the default under **Business → Document designs**.

### Why does the PDF say "Rs." and not "₹"?

The built-in PDF fonts (Helvetica, Times and Courier) have no rupee sign, so amounts print as "Rs. 11,116.00". See [Document designs](/docs/pdf-templates/overview).
