---
id: payments-customer-history-outstanding
title: "Outstanding and overdue amounts, and a customer's payment history"
slug: payments/customer-payment-history
category: payments
order: 70
description: "Where ChefoTrack shows what customers owe: Outstanding and Overdue on the invoices page and Business overview, the Who owes what ageing card, a customer's payments and statement, and how overdue is decided."
audience: [owner, accountant, manager]
module: payments
permissions: [invoices.view, payments.view, finance.reports]
status: available
keywords: [outstanding, overdue, dues, receivables, who owes, unpaid invoices, customer payment history, customer ledger, statement of account, ageing, aging, collection follow up, pending dues, overdue invoices list, baki, udhaar]
related: [invoices/remaining-balance, payments/financial-reports, customers/customer-history-and-statement, invoices/download-and-send-invoice, payments/record-payment]
reviewed: 2026-12-27
---

This article shows where to see how much your customers owe you, which invoices are overdue, and every payment a customer has made.

## What it does

- **Outstanding** is the sum of the balances of all issued invoices that are Unpaid or Part paid. Drafts and cancelled invoices are never included. Only confirmed payments and credit notes reduce it.
- **Overdue** is the part of Outstanding on invoices whose **due date is before today** (in your company's time zone). An invoice due today is not overdue yet.

Both figures are worked out live from the invoices, so they are always the same everywhere they appear.

## Why use it

To decide whom to call or remind first, and to answer a customer who asks "what do I owe you?".

## Who can use it

- Invoice list cards: *View invoices* (`invoices.view`).
- Payments list and a customer's payments: *View payments* (`payments.view`).
- Customer **Statement** tab: *View invoices* (`invoices.view`) or *View payments* (`payments.view`).
- The ageing reports: *Financial reports* (`finance.reports`).

## Where to find it

| Where | What you see |
|---|---|
| **Business → Business overview** | Cards **Outstanding** (with "Invoiced this month"), **Overdue** (with the number of invoices), **Received this month** and **Waiting to be confirmed**. Card **Who owes what**: outstanding split into **Not due yet**, **1–30 days late**, **31–60 days**, **61–90 days**, **Over 90 days**, and the **Largest balances** by customer. Card **Overdue invoices** with **All**. Card **Payments to confirm**. |
| **Business → Invoices** | Cards **Outstanding** and **Overdue**; click one to filter the list. Filter **Overdue** shows only overdue invoices. |
| **A customer's page** | Cards **Received** (with money waiting to be confirmed), **Outstanding** (with how much is overdue) and **Advance / credit**; tabs **Invoices**, **Payments** and **Statement**. |
| **Business → Financial reports** | **Outstanding invoices (receivables ageing)**, **Overdue invoices**, **Customer-wise summary**. See [Financial reports](/docs/payments/financial-reports). |

<!-- screenshot: /business | Business overview with the Outstanding and Overdue cards and the Who owes what card -->
![Screenshot of the Business overview page in the ChefoTrack Owner portal](/docs-assets/portal/business-overview.webp "Business overview — shown with an example company")

## Step by step: follow up overdue invoices

1. Open **Business → Invoices** and click the **Overdue** card (or choose the **Overdue** filter).
2. Open each invoice. The page says "Overdue since" the due date and how much is still to be paid.
3. Call the customer, or click **⋯ → Send payment reminder** to e-mail a reminder with the PDF. See [Download, print and e-mail an invoice](/docs/invoices/download-and-send-invoice).
4. When money comes in, record it with **Record payment** on the invoice.

## Step by step: see one customer's payment history

1. Open **Business → Customers** and the customer.
2. Open the **Payments** tab: every payment of this customer with its number, date, method, status and amount, including pending, failed and reversed ones.
3. Open the **Statement** tab for a running ledger of invoices, credit notes, confirmed payments and refunds with a Dr/Cr balance, downloadable as PDF, Excel or CSV. It is explained in [Customer history and statement](/docs/customers/customer-history-and-statement).

You can also search **Business → Payments** by the customer's name.

## Example

Today is 27 December 2026. Bhubaneswar Dental Clinic has:

| Invoice | Due | Balance | Days late | Ageing |
|---|---|---|---|---|
| INV-2026-0008 | 15 Nov | ₹7,080.00 | 42 | 31-60 days |
| INV-2026-0017 | 5 Dec | ₹9,440.00 | 22 | 1-30 days |
| INV-2026-0023 | 3 Jan | ₹5,900.00 | | Not due |

Outstanding = ₹7,080 + ₹9,440 + ₹5,900 = **₹22,420.00**. Overdue = ₹7,080 + ₹9,440 = **₹16,520.00**. A pending ₹5,000 cheque from the clinic changes neither figure until it is confirmed.

## Common mistakes

- Expecting a recorded but unconfirmed payment to reduce Outstanding.
- Reading **Advance / credit** as owed by the customer. It is the customer's money that you hold, not yet applied to an invoice.

## Troubleshooting

See [Payment balance is incorrect](/docs/troubleshooting/payment-balance-incorrect).

## Frequently asked questions

### Does ChefoTrack add late fees or interest?

No. Overdue invoices are only flagged; no charge is added.

### Are overdue reminders sent automatically?

No. Reminders are sent only when you click **Send payment reminder**.

### Why does the statement balance differ from Outstanding?

The statement also counts money the customer paid that is not applied to any invoice (shown as credit), and covers only the dates you choose plus an opening balance.
