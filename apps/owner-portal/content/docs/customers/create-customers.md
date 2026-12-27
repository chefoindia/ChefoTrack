---
id: customers-create
title: "Add and edit customers, service locations and GSTIN"
slug: customers/create-customers
category: customers
order: 10
description: "How to add a customer in the ChefoTrack owner portal with billing address, GSTIN, contact details and any number of service locations, and how to edit or deactivate one."
audience: [owner, admin, manager, accountant]
module: customers
permissions: [customers.view, customers.manage]
status: available
keywords: [add customer, new customer, client, party, customer master, gstin, gst number, service location, site address, branch, billing address, customer type, inactive customer, duplicate customer, costumer, cutomer]
related: [customers/customer-history-and-statement, quotations/create-quotation, troubleshooting/customer-gstin-rejected, quotations/gst-discounts-and-totals]
reviewed: 2026-12-27
---

A customer is the person or business you do work for. Every quotation, work order, invoice and payment in ChefoTrack belongs to one customer, so you add the customer first. This article covers adding, editing and deactivating customers, their service locations and their GSTIN.

## What it does

The customer record holds what prints on your documents and decides the GST on them:

- **Name, contact person, mobile and e-mail.** The e-mail is where quotations and invoices are sent.
- **Type**: Business, Individual, Government or Other. It is a label shown in the customer list; it does not change any calculation.
- **GSTIN**. ChefoTrack checks the format and the check digit. A valid GSTIN fills in the state.
- **Billing address**, with the state. The state (or the GSTIN's state) decides CGST + SGST or IGST on documents.
- **Service locations**: any number of places where the work happens (flats, branches, sites, towers), each with its own address, contact person and phone.
- **Notes** for your own team.
- **Status**: Active or Inactive.

## Why use it

- Type the address and GSTIN once; every quotation and invoice for that customer prints it.
- GST is worked out correctly: same state as your business means CGST + SGST, another state means IGST.
- One customer with many sites (a housing society with several blocks, a hotel chain, a bank with branches) stays one account, so their quotations, work, invoices and balance are in one place.

## Who can use it

- **Adding and editing** needs the *Add and edit customers* permission (`customers.manage`). By default the company owner, **Manager** and **Accountant** roles have it.
- **Seeing customers** needs *View customers* (`customers.view`), or any of *View quotations*, *View invoices*, *View payments* or *View work orders*, because those pages need to show the customer.
- The owner changes what each role can do under **Settings → Role permissions**. The Admin and Supervisor roles have no customer permissions until the owner grants them.

## Before you start

- The **Customers** module must be on: **Settings → Modules & features → Customers**. Turning on **Quotation & Billing** turns Customers on too. Turning Customers off also turns Quotation & Billing off.
- If the module is off, saved customers stay and can still be read, but nothing new can be added or changed. The server answers: "Customer management is turned off for your company. Turn it on under Settings → Modules & features. Nothing you saved earlier was deleted."

## Where to find it

**Sidebar → Business → Customers → New customer**

You can also add a customer without leaving a quotation, work order or invoice: open the **Customer** picker and choose **New customer** at the bottom of the list.

<!-- screenshot: /business/customers | Customers list with the New customer button highlighted -->
![Screenshot of the Customers page in the ChefoTrack Owner portal](/docs-assets/portal/customers.webp "Customers — shown with an example company")

## Step by step

### Add a customer

1. Go to **Business → Customers** and click **New customer**.
2. Type the **Customer or business name** (at least 2 characters). This is the only required field.
3. Optionally type the **Contact person**.
4. Choose the **Type**: **Business**, **Individual**, **Government** or **Other**. The default is Business.
5. Type the **Mobile** number (10 to 15 digits; spaces and dashes are removed, a leading `+` is allowed).
6. Type the **E-mail**. Quotations and invoices are sent to this address.
7. Type the **GSTIN** if the customer is GST-registered. Leave it empty for an unregistered customer. As soon as 15 valid characters are typed, the hint shows "Valid format · Odisha" (or the state the GSTIN belongs to).
8. Under **Billing address**, fill in **Address**, **City**, **PIN code** (6 digits) and **State**. **Use my location** fills the address from your current position; check it before saving. If the GSTIN is valid and the state is still empty, the state is filled from the GSTIN.
9. To add a place where the work happens, click **Add location** under **Service locations** (see below).
10. Add **Notes** if needed.
11. Click **Add customer**. ChefoTrack shows "<name> added" and opens the customer's page.

<!-- screenshot: /business/customers?new=1 | New customer dialog filled in with GSTIN hint showing the state -->

### Add service locations

1. In the customer dialog, click **Add location**. The first one is named "Main site", the next ones "Site 2", "Site 3"…; it starts with a copy of the billing address.
2. Change the **Name** to something your team understands, for example "Block C basement" or "Saheed Nagar branch". A name is required.
3. Correct the **Address**, **City**, **PIN code** and **State**.
4. Optionally add **Contact at this place** and **Phone** (for example the society's maintenance supervisor).
5. Add more locations the same way. Remove one with the bin icon.
6. Click **Add customer** (or **Save** when editing).

### Edit a customer

1. Open **Business → Customers** and click the customer.
2. Click **Edit**.
3. Change what you need and click **Save**. ChefoTrack shows "Customer saved".

### Make a customer inactive

1. Open the customer and click **Edit**.
2. Set **Status** to **Inactive** and click **Save**.

Inactive customers are hidden from the customer picker on new documents and from the default **Active** list. Their quotations, invoices and payments stay. Set the status back to **Active** at any time. There is no delete button for customers.

## Fields explained

| Field | What to enter | Required | Notes |
|---|---|---|---|
| Customer or business name | Name as it should print on documents | Yes | 2 to 160 characters |
| Contact person | The person you deal with | No | Pre-filled as "Approved by" when you record an approval |
| Type | Business, Individual, Government, Other | No | A label only; default Business |
| Mobile | 10-digit mobile, optionally with +91 | No | Used to warn about duplicates |
| E-mail | Customer's e-mail | No | Needed to e-mail quotations and invoices |
| GSTIN | 15-character GSTIN, for example 21AAACB1234C1Z5 | No | Format and check digit are checked; the first two digits are the state |
| Billing address | Address, City, PIN code, State | No | PIN must be 6 digits; State decides CGST + SGST or IGST when there is no GSTIN |
| Service locations | Name, address, contact, phone per site | No | Up to 100 per customer; each needs a name |
| Notes | Anything your team should know | No | Not printed on documents |
| Status | Active or Inactive | No | Only shown when editing |

## Example

**Sunrise Apartments RWA**, a housing society in Bhubaneswar, gives your electrical business work in two blocks.

| Field | Value |
|---|---|
| Customer or business name | Sunrise Apartments RWA |
| Contact person | A. Mohanty |
| Type | Business |
| Mobile | 98765 43210 |
| E-mail | rwa@sunrise.example |
| Billing address | Plot 12, Saheed Nagar, Bhubaneswar, PIN 751007, Odisha |
| Service location 1 | "Block C basement", Plot 12, Bhubaneswar, contact: Ramesh (supervisor), 90000 12345 |
| Service location 2 | "Block A terrace", Plot 12, Bhubaneswar |

Other businesses use the same pattern:

- **Plumbing**: a hospital as one customer, each wing or building as a service location.
- **AC maintenance**: a bank as one customer with its GSTIN, each branch as a service location.
- **Housekeeping / facility management**: an office park as one customer, each tower or floor as a service location.

If a customer is in another state, for example **Kalinga Hotels** with GSTIN starting `19` (West Bengal), ChefoTrack fills the state as West Bengal, and quotations for them use IGST when your business is registered in Odisha.

## What happens next

- The customer page opens. It shows the billing details, the service locations and, when Quotation & Billing is on, the customer's money summary. See [Customer history, balance and statement](/docs/customers/customer-history-and-statement).
- The customer appears in the **Customer** picker on new quotations, work orders and invoices. Picking a customer there lets you choose one of their service locations.
- Each document keeps a copy of the customer's details as they were when it was saved. Editing the customer later does not change a quotation that was already sent or an invoice that was already issued.

## Common mistakes

- **Typing the same customer twice.** If another customer already has the same mobile number, ChefoTrack stops and shows "<name> already has this mobile number." Choose **Open <name>** to use the existing one, or **It is a different customer: save** if it really is someone else.
- **A GSTIN from another state than the address.** ChefoTrack warns: "The GSTIN is registered in …, but the address says …. GST follows the GSTIN." Check both. Tax on documents follows the GSTIN's state.
- **Putting every site in the billing address.** Keep the billing address for the address on the bill, and add each site as a service location.
- **Expecting the service location to decide GST.** The place of supply comes from the customer's GSTIN, or the billing address state when there is no GSTIN, not from the service location. You can change the **Place of supply** on a document if needed.

## Troubleshooting

- **"This GSTIN is not valid: check the 15 characters"**: see [Customer GSTIN is rejected](/docs/troubleshooting/customer-gstin-rejected).
- **"Enter a 10-digit mobile number"**: remove letters and extra symbols; only digits and a leading `+` are allowed.
- **No New customer button**: your role does not have *Add and edit customers*, or the Customers module is off.

## Frequently asked questions

### Can a customer have more than one contact person?

The customer has one main contact person, mobile and e-mail. Each service location can have its own contact person and phone. There is no separate list of several contacts.

### Can I delete a customer?

No. Set the customer to **Inactive**. They disappear from the pickers on new documents, and their history stays.

### What happens to old documents if I change the customer's address or GSTIN?

Nothing. Sent quotations and issued invoices keep the details they were made with. A quotation that is still a draft takes the new details the next time you save it.

### Does the customer type change tax or prices?

No. **Type** is only a label.
