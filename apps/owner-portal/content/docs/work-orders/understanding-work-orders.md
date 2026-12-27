---
id: work-orders-overview
title: "Work orders: how they work, every status explained"
slug: work-orders/understanding-work-orders
category: work-orders
order: 10
description: "What a work order is in ChefoTrack, how it comes from an approved quotation or is made directly, its statuses and allowed moves, who can do what, numbering, and how it leads to the invoice."
audience: [owner, admin, manager, accountant]
module: work-orders
permissions: [workorders.view, workorders.manage]
status: available
keywords: [work order, job card, job sheet, service order, wo, job status, pending, scheduled, in progress, on hold, completed, cancelled, work order number, wo number, job tracking]
related: [work-orders/convert-quotation-to-work-order, work-orders/create-work-order, work-orders/carry-out-work-order, work-orders/additional-work, work-orders/invoice-work-order]
reviewed: 2026-12-27
---

A work order is the job itself: what is to be done, for which customer, where, when and by whom. This article explains where work orders come from, their statuses, and how they lead to the invoice.

## What it does

A work order in ChefoTrack:

- is made from an **approved quotation** with one click (the lines and prices are copied), or **made directly** for a small or repeat job;
- has a **scheduled date**, a **team** of employees and a description of the work;
- can send the job to each team member's **ChefoTrack Field** app as a task with photo proof (when Tasks are on);
- records the **quantities actually done**, which are what gets billed;
- changes to match the job actually done: extra work found on site, lines edited or removed, all kept in the history (extra work can optionally wait for the customer's approval);
- keeps **photos and files**, **completion notes** and a full **history**;
- becomes the **invoice** when the work is complete.

```flow
Approved quotation -> Work order (Pending or Scheduled) -> In progress -> Completed -> Invoice
```

## Why use it

- The team works from the approved scope, not from memory.
- The invoice bills what was actually done, plus only the extra work the customer agreed to.
- You see at a glance which jobs are open, on hold or waiting for an approval.

## Who can use it

| Action | Permission (label in Role permissions) | Default roles |
|---|---|---|
| See work orders | *View work orders* (`workorders.view`) | Owner, Manager, Accountant |
| Create, convert, edit, schedule, start, hold, complete, reopen, cancel, record actual quantities, add additional work, attach files, send tasks | *Create and update work orders* (`workorders.manage`) | Owner, Manager |
| Record the customer's approval of additional work | *Record customer approvals* (`quotations.approve`) | Owner, Manager |
| Mark additional work declined | `quotations.approve` or `workorders.manage` | Owner, Manager |
| Make the invoice | *Create and edit draft invoices* (`invoices.manage`) | Owner, Accountant |

## Before you start

- **Quotation & Billing** is on (**Settings → Modules & features**).
- Employees are added, if you want to assign a team.
- **Tasks** are on, if you want to send jobs to the team's phones.

## Where to find it

**Sidebar → Business → Work orders**

Filter the list by **Open** (pending, scheduled, in progress and on hold together), **Scheduled**, **In progress**, **On hold**, **Completed**, **Cancelled** or **All**, or search by **Number, customer, title** (the quotation number is searched too). Each row shows the work order number and title ("from QUO-…" when it came from a quotation), customer, scheduled date, team, status, and badges such as "2 extra waiting approval" or "Invoiced".

<!-- screenshot: /business/work-orders | Work orders list with the Open filter and the extra waiting approval badge -->
![Screenshot of the Work orders page in the ChefoTrack Owner portal](/docs-assets/portal/work-orders.webp "Work orders — shown with an example company")

## Every status explained

| Status | What it means | Moves to |
|---|---|---|
| **Pending** | Created, no date fixed yet. | Scheduled, In progress, On hold, Cancelled |
| **Scheduled** | A date is set. A pending work order becomes Scheduled as soon as it gets a date. | Pending, In progress, On hold, Cancelled |
| **In progress** | Work has started (**Start work**). | On hold, Completed, Cancelled |
| **On hold** | Paused (**Put on hold**, with a reason). | Scheduled, In progress, Cancelled |
| **Completed** | Work finished (**Complete**), with the done date and completion notes. | In progress (**Reopen**), as long as it is not invoiced |
| **Cancelled** | Called off. Kept on record; its number is not reused. | — |

The buttons on the work order page:

| Button | Shown when | Result |
|---|---|---|
| **Schedule** | Pending or On hold, no date yet | Opens the edit dialog to set **Scheduled for** |
| **Start work** | Pending, Scheduled or On hold | In progress |
| **Complete** | In progress | Completed |
| **Put on hold** | Pending, Scheduled or In progress | On hold |
| **Cancel work order** | Any status except Completed and Cancelled (reason required) | Cancelled |
| **Reopen** | Completed and not invoiced | In progress |
| **Make invoice** | Completed, not invoiced, and you can manage invoices | Draft invoice |

Once the work order is on an issued invoice it can no longer change: no edits, no status changes. A cancelled work order cannot change either.

## Work order numbers

Numbers come from **Billing settings → Numbering**; the default is `WO-2026-0001` (prefix `WO`, calendar year, 4 digits). The number is given when the work order is created, from today's date. Numbers only go up and are never reused.

## History

The **History** card lists every step with the person and time: Created ("From quotation QUO-…"), Edited (which fields), Moved to scheduled / in progress / on hold / completed / cancelled (with the note), Additional work added, additional work approved or declined, File attached, Tasks created.

## Example

An electrical contractor in Bhubaneswar:

1. 12 Dec: QUO-2026-0001-R2 is approved; **Make work order** creates **WO-2026-0009**, scheduled for 30 Dec, team: two electricians (**Scheduled**).
2. 30 Dec: the supervisor clicks **Start work** (**In progress**).
3. 30 Dec: burnt MCBs are found; added as additional work, approved by the RWA secretary on WhatsApp.
4. 31 Dec: 4 of the 5 quoted switches were fitted; actual quantity recorded as 4. **Complete** (**Completed**).
5. 31 Dec: the accountant clicks **Make invoice**.

## What happens next

- [Convert a quotation to a work order](/docs/work-orders/convert-quotation-to-work-order)
- [Create a work order without a quotation](/docs/work-orders/create-work-order)
- [Carry out a work order: schedule, team, progress and completion](/docs/work-orders/carry-out-work-order)
- [Additional work and customer approval](/docs/work-orders/additional-work)
- [Invoice a completed work order](/docs/work-orders/invoice-work-order)

## Common mistakes

- **Completing a work order with extra work still waiting.** ChefoTrack asks for a completion note, and the waiting lines are not invoiced.
- **Cancelling a completed job.** Not possible; reopen it first if needed.
- **Trying to change an invoiced work order.** Changes now need a credit note on the invoice, or a new work order for the extra work.

## Frequently asked questions

### Can one quotation have two work orders?

No. An approved quotation becomes exactly one work order. ChefoTrack refuses a second one: "A work order already exists for this quotation."

### Does the work order PDF exist?

Yes. **PDF** on the work order page opens it, and the download icon saves it. Additional lines are marked on it as approved, declined or waiting for approval.

### Is the work order visible in the employee's app?

The work order itself is in the owner portal. When Tasks are on, **Team tasks → Send** creates one task per team member in their ChefoTrack Field app.
