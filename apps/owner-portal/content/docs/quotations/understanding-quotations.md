---
id: quotations-overview
title: "Quotations: how they work, every status explained"
slug: quotations/understanding-quotations
category: quotations
order: 10
description: "What a quotation is in ChefoTrack, the full life of a quotation from draft to work order, what each status means, who can do what, and how quotation numbers are given."
audience: [owner, admin, manager, accountant]
module: quotations
permissions: [quotations.view, quotations.manage, quotations.approve]
status: available
keywords: [quotation, quote, estimate, proposal, price quote, quotation status, draft, sent, viewed, approved, rejected, expired, revised, cancelled, quotation number, QUO, qoutation, quatation]
related: [quotations/create-quotation, quotations/send-and-share-quotation, quotations/quotation-approval, quotations/revise-quotation, work-orders/convert-quotation-to-work-order]
reviewed: 2026-12-27
---

A quotation is the price you offer a customer for a job, before the work starts. This article explains how quotations move from draft to an approved job, what every status means and who can do each step.

## What it does

In ChefoTrack a quotation:

- lists the services, quantities, rates, discounts and GST, and works out the total exactly the way it will be invoiced;
- can ask for an advance on acceptance;
- is sent by e-mail with its PDF, or shared on WhatsApp through an approval link;
- records how the customer agreed: on the link (they type their name and click **Approve quotation**), or recorded by your staff (signed document, e-mail, WhatsApp, phone call, in person);
- once approved, becomes exactly one work order, and from there an invoice.

A quotation that has been sent is never changed. To change the price or scope you make a **revision**: a new version with its own number. The version the customer already has stays as it was.

```flow
Draft -> Sent (e-mail, or marked as sent) -> Viewed (customer opened the link) -> Approved -> Work order -> Invoice
```

## Why use it

- The customer sees a clear, GST-correct price before you commit people and material.
- Approval is on record: who agreed, when and how.
- No retyping: the approved lines become the work order, and the work order becomes the invoice.

## Who can use it

| Action | Permission (label in Role permissions) | Default roles |
|---|---|---|
| See quotations | *View quotations* (`quotations.view`) | Owner, Manager, Accountant |
| Create, edit, send, mark as sent, revise, duplicate, share the link, mark expired, cancel | *Create, edit and send quotations* (`quotations.manage`) | Owner, Manager |
| Record the customer's approval | *Record customer approvals* (`quotations.approve`) | Owner, Manager |
| Mark a quotation as rejected by the customer | `quotations.manage` (the menu item shows to people who also have `quotations.approve`) | Owner, Manager |
| Make a work order from an approved quotation | *Create and update work orders* (`workorders.manage`) | Owner, Manager |
| Record an advance payment | *Record payments* (`payments.record`) | Owner, Manager, Accountant |

The owner changes these under **Settings → Role permissions**.

## Before you start

- Turn on **Quotation & Billing** under **Settings → Modules & features**. It is a paid module. When it is off, saved quotations stay readable but nothing new can be made or changed.
- Fill in **Business → Billing settings**: your GSTIN and state (they decide CGST + SGST or IGST), quotation numbering, default validity, terms, and advance.
- Add your customers: [Add and edit customers](/docs/customers/create-customers).

## Where to find it

**Sidebar → Business → Quotations**

The page shows four cards: **Waiting for the customer** (sent and viewed), **Approved**, **Drafts** and **Expired**, each with a count and value. Click a card to filter the list. Below, filter by **All**, **Draft**, **Sent**, **Approved**, **Rejected**, **Expired** or **Cancelled**, by date (from, to), or search by **Number, customer, title** (the reference is searched too). The list shows only the latest version of each quotation; older versions are reached from the quotation's **Versions** card.

<!-- screenshot: /business/quotations | Quotations list with the four status cards and the status filter -->
![Screenshot of the Quotations page in the ChefoTrack Owner portal](/docs-assets/portal/quotations.webp "Quotations — shown with an example company")

## Every status explained

| Status | What it means | How it gets there | What you can do next |
|---|---|---|---|
| **Draft** | Saved, not shared. The customer has not seen it. | **Save draft** on a new quotation, **Save revision**, or **Duplicate** | **Edit**, **Send**, **Mark as sent**, **Record approval**, **Cancel quotation** |
| **Sent** | Shared with the customer and frozen. | **Send** (e-mail) or **Mark as sent (shared another way)** | **Send again**, **Approval link**, **Record approval**, **Customer rejected**, **Mark expired**, **Make a revision**, **Record advance payment**, **Cancel quotation** |
| **Viewed** | The customer opened the approval link. You get an in-app notice "<customer> opened quotation <number>". | Customer opens `/q/<link>` | Same as Sent. The customer can approve or decline on the link. |
| **Approved** | The customer accepted. The approval shows who, when, how, and who recorded it. | Customer clicks **Approve quotation** on the link, or staff click **Record approval** | **Make work order**, **Make a revision** (until a work order exists), **Record advance payment** |
| **Rejected** | The customer declined. The reason is shown. | Customer clicks **Decline** on the link, or staff choose **Customer rejected** | **Make a revision**, **Cancel quotation**, **Duplicate** |
| **Expired** | The **Valid until** date has passed without an answer. | Automatically, the day after **Valid until**, for Sent and Viewed quotations; or **Mark expired** | **Record approval** (you confirm the customer accepted these prices anyway), **Make a revision** with new dates, **Cancel quotation** |
| **Revised** | Replaced by a newer version. Kept unchanged for the record. | **Make a revision** on a Sent, Viewed or Expired quotation | Read only. Open the latest version from the **Versions** card. |
| **Cancelled** | Withdrawn. Stays in the list; its number is never reused. | **Cancel quotation** | Read only. **Duplicate** to start again. |

Notes on the statuses:

- A rejected or approved quotation that you revise keeps its status (**Rejected** or **Approved**, with the approval on record). Only Sent, Viewed and Expired ones become **Revised**.
- An approved quotation cannot be cancelled. If the job is called off, cancel its work order.
- Every quotation can be **Duplicated** into a new draft with a new number.

## Quotation numbers

- Numbers come from **Billing settings → Numbering**. The default is `QUO-2026-0001`: prefix `QUO`, the calendar year, a separator and a 4-digit counter. You can change the prefix, the year style (calendar year `2026`, financial year `2026-27` or `26-27`, or no year), the separator, the digits and the starting number.
- A quotation gets its number when it is first saved as a draft. The editor shows "Number on save: QUO-2026-0007" before you save.
- Numbers only go up. A cancelled quotation's number is never given again.
- A revision keeps the base number and adds `-R` and the version: `QUO-2026-0001-R2`, `QUO-2026-0001-R3`.

## History

Every quotation has a **History** card listing each step with the person and time: Created, Edited, Sent ("E-mailed to …" or "Shared via WhatsApp"), Opened by customer, Approved, Rejected, Expired, Revised ("Replaced by …"), Converted to work order, and the approval link being created. Steps taken by ChefoTrack itself, such as expiry, show "ChefoTrack" as the person.

## Example

A plumbing business in Cuttack quotes a hospital for new wash-basin lines:

1. 10 Dec: the manager saves **QUO-2026-0012** as a draft (**Draft**).
2. 10 Dec: they click **Send**; the hospital's admin gets the e-mail with the PDF (**Sent**).
3. 11 Dec: the admin opens the link (**Viewed**), then asks for one more basin.
4. 11 Dec: the manager makes a revision **QUO-2026-0012-R2** with the change note "Added one more wash basin". The first version becomes **Revised**.
5. 12 Dec: the admin approves R2 on the link (**Approved**).
6. 12 Dec: the manager clicks **Make work order** and gets **WO-2026-0009**.

## What happens next

- To make one: [Create a quotation](/docs/quotations/create-quotation).
- To send it: [Send, share and download a quotation](/docs/quotations/send-and-share-quotation).
- To record the answer: [Customer approval, rejection, expiry and advance](/docs/quotations/quotation-approval).
- To change a sent one: [Revise a quotation](/docs/quotations/revise-quotation).
- To start the job: [Convert a quotation to a work order](/docs/work-orders/convert-quotation-to-work-order).

## Common mistakes

- **Trying to edit a sent quotation.** It cannot be edited. Make a revision.
- **Looking for an old version in the list.** The list shows the latest version only; open the quotation and use **Versions**.
- **Cancelling an approved quotation.** Not possible; cancel the work order instead.

## Frequently asked questions

### Does the customer need a ChefoTrack account to approve?

No. The approval link opens without signing in. The long random code in the link is the only key, and it shows only that one quotation.

### Can a quotation be invoiced without a work order?

Yes, the system can make an invoice from an approved quotation that has no work order, but there is no button for it on the quotation page. The normal path is quotation → work order → invoice, so that actual quantities and approved extra work are billed. Once a quotation has a work order, it can only be invoiced through the work order.

### When does a quotation expire?

On the day after its **Valid until** date, in your company's time zone, if it is still Sent or Viewed. Drafts never expire.
