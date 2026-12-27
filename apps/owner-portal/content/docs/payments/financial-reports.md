---
id: payments-financial-reports
title: "Financial reports: sales register, payments, receivables ageing, GST summary and more"
slug: payments/financial-reports
category: payments
order: 80
description: "Every financial report in ChefoTrack Quotation & Billing, what each column means, which dates and statuses each one uses, the period and customer filters, and exporting as PDF, Excel or CSV."
audience: [owner, accountant]
module: payments
permissions: [finance.reports]
status: available
keywords: [financial reports, sales register, invoice register, gst summary, gst report, gstr, receivables ageing, ageing report, aging, outstanding report, overdue report, payments received report, collection report, customer wise report, service wise sales, payment method report, credit note report, refund report, quotation conversion, export excel, export csv, download report pdf, tally export]
related: [invoices/remaining-balance, invoices/gst-on-invoices, payments/customer-payment-history, payments/payment-status, pdf-templates/overview]
reviewed: 2026-12-27
---

This article describes every report on the **Financial reports** page, every column, and how to export it.

## What it does

**Business → Financial reports** builds 13 reports from your quotations, invoices, payments, credit notes and refunds. Each one can be viewed on screen and downloaded as **PDF**, **Excel** (.xlsx) or **CSV**.

Two rules apply to all of them:

- "Only confirmed payments count as received." Pending payments are shown only in their own report and in the **Pending (not counted)** column of the Payment methods report.
- "Cancelled invoices and drafts are left out of sales."

## Why use it

To file GST, chase dues, see which services and customers bring the most business, and hand clean figures to your accountant.

## Who can use it

*Financial reports* (`finance.reports`). The owner and the Accountant role have it by default.

## Before you start

**Quotation & Billing** is on. Reports read existing data, so they still work if the module is later switched off.

## Where to find it

**Sidebar → Business → Financial reports**

<!-- screenshot: /business/reports | Financial reports page with Report, Period, From, To and Customer, and the PDF, Excel and CSV buttons -->
![Screenshot of the Financial reports page in the ChefoTrack Owner portal](/docs-assets/portal/financial-reports.webp "Financial reports — shown with an example company")

## Step by step

1. Choose the **Report**.
2. Choose the **Period**: **This month** (default), **Last month**, **Last 3 months** (the last 90 days), **This financial year** (from the month set in **Financial year starts** in Billing settings, 1 April by default) or **Custom**. Changing **From** or **To** switches to Custom.
3. Optional: choose a **Customer** to see only that customer. Click **All** to clear it.
4. Read the summary cards and the table. The table shows up to 500 rows on screen ("Showing 500 of … rows. Download the file for all of them.").
5. Click **PDF** to open it, the download arrow to save the PDF, or **Excel** or **CSV**.

## The reports

Dates below mean the document's own date (invoice date, payment date, credit note date) unless stated. "As of today" reports ignore **From** and **To**.

### Quotations

All quotations dated in the period, any status.

Columns: **Quotation**, **Date**, **Valid until**, **Customer**, **Job** (title), **Status**, **Taxable**, **Tax**, **Total**.
Summary: **Quotations** (count), **Total quoted**, **Approved** (count and value), **Rejected**, **Conversion** = approved ÷ (approved + rejected + expired).

### Quotation conversion by month

Non-draft quotations grouped by the month of their date.

Columns: **Month**, **Sent** (all non-draft), **Open** (sent or viewed), **Approved**, **Rejected**, **Expired**, **Approved value**, **Conversion** (approved ÷ (approved + rejected + expired)). Summary: **Approved value**.

### Invoices (sales register)

Every issued invoice dated in the period, including cancelled ones (shown for completeness, with balance 0).

Columns: **Invoice**, **Date**, **Customer**, **GSTIN**, **POS** (place-of-supply state code), **Taxable** (lines plus other charges), **CGST**, **SGST**, **IGST**, **Total**, **Paid** (confirmed payments), **Balance**, **Status**.
Summary (cancelled left out): **Invoices**, **Taxable value**, **GST**, **Invoiced**, **Still to collect**.

### Payments received

Confirmed payments (including fully refunded ones) dated in the period.

Columns: **Receipt**, **Date**, **Customer**, **Method**, **Reference**, **Type** (Advance, Against invoice, On account), **Invoices** (numbers it is applied to), **Amount**, **Refunded**, **Unapplied**.
Summary: **Payments**, **Received** (gross amounts), **Refunded since** (refunds made from these payments, whenever made).

### Payments waiting for confirmation

All **pending** payments as of today, whatever their date. Same columns, with **Payment** instead of Receipt. Summary: **Payments**, **Waiting for confirmation**.

### Outstanding invoices (receivables ageing)

As of today: every Unpaid or Part paid invoice with a balance, oldest due date first.

Columns: **Invoice**, **Date**, **Due**, **Customer**, **Phone**, **Total**, **Paid** (payments **plus credit notes**), **Balance**, **Days late**, **Ageing**: **Not due**, **1-30 days**, **31-60 days**, **61-90 days** or **90+ days** past the due date.
Summary: **Invoices**, **Outstanding**.

### Overdue invoices

The same as above, only invoices whose due date is before today. Summary: **Invoices**, **Overdue**.

### Customer-wise summary

One row per customer with any activity, largest invoiced first.

Columns: **Customer**, **Phone**, **GSTIN**, **Invoices** and **Invoiced** (in the period, not cancelled), **Credited**, **Received** (confirmed payments, gross), **Refunded** (all in the period), **Outstanding (now)** and **Overdue (now)** (as of today, whatever the period).
Summary: **Customers**, **Invoiced**, **Received**, **Outstanding**.

### Service-wise sales

Invoice lines (not other charges) of non-cancelled invoices in the period, grouped by service name, unit and SAC/HSN.

Columns: **Service**, **Category**, **SAC/HSN**, **Quantity**, **Unit**, **Invoices**, **Taxable**, **Tax**, **Total**. Summary: **Sales before tax (lines)**.

### GST summary

Tax by rate and supply type, for non-cancelled invoices and for credit notes in the period.

Columns: **Documents** (**Invoices** or **Less: credit notes**, the latter as negative figures), **Supply** (**Intra-state**, **Inter-state**, **No GST**), **Rate**, **Taxable value** (including other charges), **CGST**, **SGST**, **IGST**, **Total tax**.
Summary: **Net taxable value**, **Net CGST**, **Net SGST**, **Net IGST**, **Net GST** (invoices minus credit notes).

### Payment methods

Payments dated in the period, by method.

Columns: **Method**, **Payments** (confirmed count), **Received**, **Refunded**, **Pending (not counted)**. Summary: **Received**.

### Credit notes

Columns: **Credit note**, **Date**, **Invoice**, **Customer**, **Reason**, **Taxable**, **Tax**, **Amount**. Summary: **Credited**.

### Refunds

Columns: **Refund**, **Date**, **Customer**, **From payment**, **Method**, **Reference**, **Reason**, **Approved by**, **Amount**. Summary: **Refunded**.

## Export formats

| Format | What you get |
|---|---|
| **PDF** | Your letterhead, the report title with the period ("Invoices (sales register), 01/12/2026 to 27/12/2026"), the summary block and the full table. Uses your default **Financial report** design; turns landscape when the report has more than 8 columns. Page numbers on every page, if the design shows them. |
| **Excel** | One sheet named "Report": row 1 "*Company* — *title*", row 2 "Generated" with the time (in UTC), then the header row (rows 1–3 stay frozen when you scroll) and all rows. Amounts are numbers in rupees, so you can sum them. No summary rows. |
| **CSV** | A header row and all rows, UTF-8 (opens correctly in Excel), amounts as plain rupee numbers. No summary rows. |

File names follow the report and period, for example `Invoices (sales register) 2026-12-01 to 2026-12-27.xlsx`.

## Example

For December's GST working, set **Report** to **GST summary**, **Period** to **Last month**, and download **Excel**. If you issued ₹9,420 taxable at 18% intra-state and a credit note for ₹1,000 at 18%, you see:

| Documents | Supply | Rate | Taxable value | CGST | SGST | Total tax |
|---|---|---|---|---|---|---|
| Invoices | Intra-state | 18% | 9,420.00 | 847.80 | 847.80 | 1,695.60 |
| Less: credit notes | Intra-state | 18% | −1,000.00 | −90.00 | −90.00 | −180.00 |

Net taxable value ₹8,420.00, Net GST ₹1,515.60.

## Common mistakes

- Expecting pending payments in **Payments received**. Confirm them first.
- Reading **Paid** in the ageing report as cash only. It includes credit notes.
- Using **Received** in the Customer-wise summary as net cash. Refunds are in their own column.
- Expecting the Outstanding, Overdue and Pending reports to follow the dates. They are always as of today.

## Troubleshooting

- The table is empty ("Nothing in this period"): widen the period or clear the customer.
- Downloads do not start: see [PDF is not downloading](/docs/troubleshooting/pdf-not-downloading).
- "Choose a range of at most ten years.": shorten the period.

## Frequently asked questions

### My financial year starts in another month. Does "This financial year" follow it?

Yes. **This financial year** starts on the first day of the month set in **Billing settings → Financial year starts** (1 April by default) and runs to today. For example, with January it covers 1 January to today. Use **Custom** for any other range.

### Can I filter by status or payment method?

Not on the page. Filter the downloaded Excel or CSV.

### Can I export to Tally or file GSTR-1 from ChefoTrack?

No direct export or filing. Use the Excel or CSV files of the sales register and GST summary.
