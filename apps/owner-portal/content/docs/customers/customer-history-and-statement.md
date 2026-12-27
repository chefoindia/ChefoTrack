---
id: customers-history-statement
title: "Customer history, outstanding balance and statement of account"
slug: customers/customer-history-and-statement
category: customers
order: 20
description: "Find a customer, see all their quotations, work orders, invoices and payments, their outstanding balance, and download a statement of account as PDF, Excel or CSV."
audience: [owner, admin, manager, accountant]
module: customers
permissions: [customers.view, quotations.view, workorders.view, invoices.view, payments.view]
status: available
keywords: [customer ledger, statement of account, soa, outstanding, dues, receivable, balance, customer history, search customer, find customer, customer report, debit credit, party ledger]
related: [customers/create-customers, quotations/understanding-quotations, work-orders/understanding-work-orders, invoices/create-invoice]
reviewed: 2026-12-27
---

The customer page shows everything you have done with one customer: quotations, work orders, invoices, payments, what they owe, and a statement of account you can send them. This article explains how to find a customer and read that page.

## What it does

- **Customers list**: search by name, contact person, mobile, e-mail, GSTIN or city, filter by **Active**, **Inactive** or **All**, and (for people who can see invoices) see each customer's **Outstanding** amount and number of open invoices.
- **Customer page**: the customer's details, a money summary and one tab each for **Quotations**, **Work orders**, **Invoices**, **Payments** and **Statement**.
- **Statement of account**: opening balance, every invoice, credit note, payment and refund in a date range, with a running balance, downloadable as **PDF**, **Excel** or **CSV**.

## Why use it

- Answer "how much does this customer owe us?" in one click.
- Before quoting a regular customer, see what you quoted and invoiced them before.
- Send a statement when a customer asks for their account, or before following up on dues.

## Who can use it

- The list and the customer page open for anyone with *View customers* (`customers.view`), *View quotations*, or *View invoices*.
- Each tab shows only if you can see that kind of record: **Quotations** needs `quotations.view`, **Work orders** needs `workorders.view`, **Invoices** needs `invoices.view`, **Payments** needs `payments.view`.
- The **Outstanding** column in the list needs `invoices.view`, and Quotation & Billing must be on.
- The **Statement** tab needs *View invoices* (`invoices.view`) or *View payments* (`payments.view`); the statement lists only this customer's invoices, credit notes, payments and refunds. By default the owner, the **Accountant** and the **Manager** have it. *Financial reports* (`finance.reports`) is not needed.

## Before you start

- Add the customer: see [Add and edit customers](/docs/customers/create-customers).
- The money summary and the money tabs fill in only when **Quotation & Billing** is on (**Settings → Modules & features**). With only Customers on, you see the details and locations.

## Where to find it

**Sidebar → Business → Customers →** click a customer.

<!-- screenshot: /business/customers | Customers list with the search box and the Outstanding column highlighted -->
![Screenshot of the Customers page in the ChefoTrack Owner portal](/docs-assets/portal/customers.webp "Customers — shown with an example company")

## Step by step

### Find a customer

1. Go to **Business → Customers**.
2. Type in **Search name, mobile, e-mail, GSTIN, city**. The list filters as you type.
3. To see customers you made inactive, change the filter from **Active** to **Inactive** or **All**.
4. Click a row to open the customer.

### Read the customer page

1. At the top are the buttons **Edit**, **Quotation** (start a new quotation for this customer), **Invoice** and **Record payment**. Each shows only if your role can do it.
2. The four cards show the money summary (explained below).
3. The **Details** tab shows the billing address, state, GSTIN, notes and all service locations.
4. Open **Quotations**, **Work orders**, **Invoices** or **Payments** to see that history. Click a number to open the document.

<!-- screenshot: /business/customers/[id] | Customer page with the four summary cards and the tabs -->

### Download a statement of account

1. On the customer page, open the **Statement** tab.
2. Set **From** and **To**. The page starts with the last 90 days up to today.
3. Check the table on screen.
4. Click **PDF** to open it, or the download icon next to it to save the PDF. Click **Excel** or **CSV** for a spreadsheet.

## Fields explained

The summary cards on the customer page:

| Card | What it shows | Notes |
|---|---|---|
| Business value | Total of the customer's invoices (not drafts, not cancelled) minus credit notes | The hint shows how many of their quotations were approved, for example "3 of 5 quotations approved" |
| Received | Confirmed payments minus refunds | The hint shows money recorded but still waiting to be confirmed |
| Outstanding | Balance still owed on unpaid and part-paid invoices | The hint shows how much of it is overdue (past the due date) |
| Advance / credit | Confirmed money not yet applied to any invoice: an advance, or an overpayment | |

The statement table:

| Column | Meaning |
|---|---|
| Date | Date of the document |
| Document | Invoice number, credit note number, receipt number (or payment number), refund number |
| Details | "Invoice", "Credit note on INV-…", "Payment (UPI, reference)", "Refund paid to you" |
| Debit | Invoices and refunds paid to the customer: increases what they owe |
| Credit | Payments and credit notes: reduces what they owe |
| Balance | Running balance. **Dr** = the customer owes you; **Cr** = you hold the customer's money |

Only confirmed payments appear in the statement. Draft and cancelled invoices do not. The opening balance is everything before the **From** date.

## Example

**Coolbreeze Facility Services** (AC maintenance and housekeeping, Bhubaneswar) opens the customer **Kalinga Hotels** on 27 Dec 2026 and sets the statement from 1 Oct 2026 to 27 Dec 2026.

| Date | Document | Details | Debit | Credit | Balance |
|---|---|---|---|---|---|
| 1 Oct 2026 | | Opening balance | | | ₹0.00 |
| 5 Oct 2026 | INV-2026-0041 | Invoice | ₹59,189.00 | | ₹59,189.00 Dr |
| 20 Oct 2026 | REC-2026-0033 | Payment (Bank transfer) | | ₹40,000.00 | ₹19,189.00 Dr |
| 2 Dec 2026 | INV-2026-0057 | Invoice | ₹9,669.00 | | ₹28,858.00 Dr |
| 27 Dec 2026 | | Closing balance | ₹68,858.00 | ₹40,000.00 | ₹28,858.00 Dr |

The closing balance is `₹59,189.00 + ₹9,669.00 − ₹40,000.00 = ₹28,858.00` owed by the customer. The PDF shows this as **Amount due**; when the balance is in the customer's favour it shows **Credit with us**. If a UPI ID is saved in **Billing settings** and money is due, the PDF also carries a pay-by-QR code for the closing amount.

## What happens next

Nothing changes when you view or download a statement; it is a report. Send the PDF to the customer yourself (e-mail or WhatsApp).

## Common mistakes

- **Expecting a pending payment to reduce the balance.** A payment counts only after it is confirmed. Until then it shows in the **Received** card hint as waiting to be confirmed.
- **Looking for a quotation in the statement.** Quotations and work orders are not money owed, so they are not in the statement. See the **Quotations** and **Work orders** tabs.
- **Looking for an inactive customer in the Active list.** Change the filter to **All**.

## Troubleshooting

- **No Statement tab**: your role can view neither invoices nor payments. Ask the owner to grant *View invoices* or *View payments* under **Settings → Role permissions**.
- **No Outstanding column**: your role cannot view invoices, or Quotation & Billing is off.
- **Money cards are missing**: Quotation & Billing is off. Saved records are kept; turn the module on under **Settings → Modules & features**.

## Frequently asked questions

### Does the customer page list every document?

It lists the latest 100 quotations and 100 work orders, and the latest 200 invoices and 200 payments of that customer. For older records use the filters on the **Quotations**, **Work orders**, **Invoices** and **Payments** pages.

### Are older versions of a revised quotation shown?

Yes. The customer's **Quotations** tab lists every version, including those marked **Revised**.

### Can I e-mail the statement from ChefoTrack?

No. Download the PDF and send it yourself.

### Which formats can I download?

PDF, Excel (.xlsx) and CSV.
