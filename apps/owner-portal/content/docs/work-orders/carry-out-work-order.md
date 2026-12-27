---
id: work-orders-carry-out
title: "Carry out a work order: schedule, team, progress, actual quantities and completion"
slug: work-orders/carry-out-work-order
category: work-orders
order: 40
description: "Schedule a work order, assign the team and send them tasks on their phones, start, hold or cancel the job, record the quantities actually done, attach photos and files, complete it with notes, and reopen it if needed."
audience: [owner, admin, manager, supervisor]
module: work-orders
permissions: [workorders.view, workorders.manage]
status: available
keywords: [schedule job, assign employees, assign team, technician, start work, job progress, put on hold, complete job, completion notes, done date, actual quantity, measured quantity, site photos, attach file, reopen work order, cancel work order, send task to employee]
related: [work-orders/understanding-work-orders, work-orders/additional-work, work-orders/invoice-work-order, work-orders/convert-quotation-to-work-order]
reviewed: 2026-12-27
---

This article covers everything you do on a work order between creating it and invoicing it: the date, the team, the tasks on their phones, progress, the quantities really used, photos, and completion.

## What it does

On the work order page you can:

- **Edit** the title, **Scheduled for** date, **Team**, **Work description** and **Completion notes**;
- send each team member a **task** in the ChefoTrack Field app, with the services as key points and photo proof;
- move the job through **Start work**, **Put on hold**, **Complete**, **Reopen** and **Cancel work order**;
- record **Actual quantities**: what was really done, which is what the invoice bills;
- add **Additional work** for the customer's approval (see [Additional work and customer approval](/docs/work-orders/additional-work));
- **Attach** site photos, signed approvals, measurement sheets (images or PDF);
- see the **Value** (with the quoted total when it differs), advances received, invoices and the full **History**.

## Why use it

- The office and the field team see the same job, date and scope.
- The bill matches the work: quantities done, not quantities guessed.
- Photos and notes stay with the job, so questions after billing are easy to answer.

## Who can use it

- Viewing needs *View work orders* (`workorders.view`).
- Every change on this page needs *Create and update work orders* (`workorders.manage`). By default: owner and Manager. The Supervisor role has no work order permissions until the owner grants them under **Settings → Role permissions**.
- Field employees do not open work orders; they receive tasks in the ChefoTrack Field app.

## Before you start

- The work order exists: [Convert a quotation](/docs/work-orders/convert-quotation-to-work-order) or [create one directly](/docs/work-orders/create-work-order).
- To send tasks: **Tasks** must be on (**Settings → Modules & features**) and the team must have at least one employee.

## Where to find it

**Sidebar → Business → Work orders →** click the work order.

<!-- screenshot: /business/work-orders/[id] | Work order page with Start work, the Work card with Actual quantities and Additional work, and the Team tasks card -->
![Screenshot of the Work order page in the ChefoTrack Owner portal](/docs-assets/portal/work-order-detail.webp "Work order — shown with an example company")

## Step by step

### Schedule the job and choose the team

1. Click **Schedule** (shown on pending or on-hold work orders without a date) or **Edit**.
2. Set **Scheduled for**.
3. In **Team**, choose the employees.
4. Optionally change the **Title** and **Work description**.
5. Click **Save**. A **Pending** work order with a date becomes **Scheduled**.

### Send the job to the team's phones

1. In the **Team tasks** card, click **Send**.
2. Optionally set a **Deadline** (date and time) and a **Note to the team**.
3. Click **Send tasks**.

ChefoTrack creates one task per team member who does not already have one for this work order. The task title is the work order number and title (for example "WO-2026-0009: Rewiring, Block C"); the description includes the work description, the service location and the customer's phone; the key points list each approved service with its quantity. The employee is notified "New job assigned" and submits photo proof as set under **Settings → Tasks**. The **Team tasks** card lists each task (T-number, employee, status). If you add someone to the team later, **Send** again creates a task only for them.

### Start, hold and resume

1. On the day, click **Start work**. The status becomes **In progress** ("Work started").
2. If the job must pause (material awaited, site closed), click **Put on hold**, write **Why?** (optional) and click **Put on hold**.
3. To resume, click **Start work** again.

### Record the quantities actually done

1. In the **Work** card, click **Actual quantities**.
2. The dialog "Quantities actually done" lists each line with the **Quoted** quantity and a **Done** box.
3. Type the done quantity only where it differs. Leave a box empty when the work was done as quoted. Type `0` for a line that was not done.
4. Click **Save** ("Actual quantities saved").

The **Done** column on the work order shows the quantity, highlighted where it differs, or "as quoted". The totals are worked out again on the done quantities. Additional lines can have actual quantities too; declined lines are not listed.

### Attach photos and files

1. In **Photos and files**, click **Attach**.
2. Choose an image or a PDF.

Images show as thumbnails; other files as a clip icon. Click one to open it. You can attach files at any time unless the work order is cancelled, including after it is invoiced.

### Complete the work order

1. Click **Complete** (the work order must be **In progress**).
2. **Done on**: today by default; it cannot be a future date.
3. **Completion notes**: for example "All points tested and handed over to Mr. Das." Required if any additional work is still waiting for the customer's approval.
4. Click **Complete**. The status becomes **Completed** ("Work order completed").

The note is added to the **Completion notes** shown on the work order, and the **Done on** date shows as **Done on**. You can also edit the completion notes later with **Edit**.

### Reopen or cancel

- **Reopen**: on a completed work order that is not invoiced, click **Reopen**. It goes back to **In progress**.
- **Cancel work order**: on any work order that is not completed or cancelled, click **Cancel work order**, give a **Reason** and confirm. It stays on record as **Cancelled**; its number is not reused.

## Fields explained

| Field | What to enter | Required | Notes |
|---|---|---|---|
| Scheduled for | Planned date | No | Setting it on a pending work order makes it Scheduled |
| Team | Employees | No | Up to 50; needed for tasks |
| Work description | What is to be done | No | Included in the tasks |
| Completion notes | What was done, handover details | Only when completing with additional work still waiting | Several notes are kept one under another |
| Done on | Date the work was finished | No | Defaults to today; no future dates |
| Done (actual quantity) | Quantity really done | No | Empty = as quoted; 0 = not done; up to 3 decimals |
| Deadline (tasks) | When the task is due | No | |
| Note to the team (tasks) | Instructions | No | Added to each task |

## Example

**Plumbing, WO-2027-0001** for the hospital (from QUO-2026-0018, total ₹4,791.00):

1. 5 Jan: **Start work**. **Team tasks → Send** with the note "Carry the 1-inch elbows from store."
2. The pipe run turned out longer: 15 meters instead of 12. **Actual quantities**: CPVC pipe laying, **Done** 15.
3. New figures: `15 × ₹180.00 = ₹2,700.00` plus `2 × ₹950.00 = ₹1,900.00` = ₹4,600.00 taxable; CGST ₹414.00, SGST ₹414.00; total **₹5,428.00**. The **Value** card shows **Quoted** ₹4,791.00 and the note "The total differs from the quotation because of actual quantities or approved extra work."
4. Attach two photos of the finished washroom.
5. **Complete**, **Done on** 5 Jan, **Completion notes** "Line pressure-tested, basins fitted, area cleaned."

**Housekeeping**: a monthly contract work order is started on the 1st; if a deep-cleaning area is smaller than quoted (2,000 sq ft instead of 2,400), record 2,000 as the done quantity before completing.

## What happens next

- A completed work order shows "The work is complete. Make the invoice: it bills the approved work at the quantities actually done, and applies the advance." See [Invoice a completed work order](/docs/work-orders/invoice-work-order).
- The **History** card records every change: Edited (with the fields), Moved to in progress / on hold / completed, File attached, Tasks created.

## Common mistakes

- **Typing the done quantity on every line.** Fill in only the lines that differ; empty means as quoted.
- **Completing before the extra work is decided.** Lines still waiting are not invoiced. Decide them first if they should be billed.
- **Expecting Complete on a scheduled job.** Click **Start work** first; only an in-progress work order can be completed.
- **Trying to change the work order after it is invoiced.** "This work has been invoiced. Changes now need a credit note on the invoice, or a new work order for the extra work."

## Troubleshooting

- **"Assign at least one employee to the work order first."**: add the team with **Edit** before **Send**.
- **"Tasks are turned off. Turn them on under Settings → Modules & features to send jobs to your team's phones."**: turn on Tasks, or skip sending tasks.
- **"A scheduled work order cannot move to completed."** (or similar): follow the allowed moves in [Work orders: every status explained](/docs/work-orders/understanding-work-orders#every-status-explained).
- **"… additional line(s) still wait for the customer's approval…"** when completing: see [Additional work is waiting for approval](/docs/troubleshooting/additional-work-waiting-for-approval).

## Frequently asked questions

### Do employees see the price in their task?

No. The task shows the service names and quantities as key points, the description, location and customer phone, not the rates.

### Does completing a task in the app complete the work order?

No. Tasks and the work order are separate. Mark the work order complete on the work order page.

### Can I change the team after tasks were sent?

Yes. **Edit** the team, then **Send** again; only new members get a task. Tasks already sent are not withdrawn automatically.

### Is there a timeline of who did what on the job?

Yes, the **History** card, with the person, time and note for each step.
