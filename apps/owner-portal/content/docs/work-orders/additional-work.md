---
id: work-orders-additional-work
title: "Change the work: extra work, edits and removed lines"
slug: work-orders/additional-work
category: work-orders
order: 50
description: "Make a work order match the job actually done: add extra work found on site, change a line's quantity, rate or GST, and remove what was not used. Every change is kept in the history."
audience: [owner, admin, manager]
module: work-orders
permissions: [workorders.manage, quotations.approve]
status: available
keywords: [additional work, extra work, variation, change order, extra items, site extra, remove line, remove service, delete item work order, edit quantity, change rate, change gst, not used, customer approval extra work, waiting approval, scope change]
related: [work-orders/carry-out-work-order, work-orders/invoice-work-order, troubleshooting/additional-work-waiting-for-approval, quotations/quotation-approval]
reviewed: 2026-12-27
---

On site the job rarely matches the quote exactly. Your team finds a burnt MCB, one of the quoted parts is not needed, or the customer asks for one unit fewer. This article shows how to change the work order so that it, and its invoice, match the work actually done.

## What it does

- **Add work** adds extra lines found on site: service, HSN/SAC, quantity, unit, rate, discount and GST, with a note. They are marked **Added on site** and are billed straight away.
- **Edit** (pencil on a line) changes its quantity, unit, rate, GST, name, HSN/SAC or description. For a line from the quotation, the quoted quantity stays visible as "quoted 5" so you can see the difference.
- **Remove** (bin on a line) takes a line off the job. It stays on the work order, struck through with the badge **Removed**, and is never billed. **Put back** undoes it.
- Every change goes in the **History** with who did it and when, for example "Switch replacement: quantity 5 → 6, rate ₹333.33 → ₹383.33, GST 18% → 12%. Customer asked for one more" or "Basin mixer removed: Customer already had one".
- The quotation itself never changes. The work order and its invoice use the changed lines.

**Optional: customer approval for extra work.** If your customers must agree to extra charges first (hotels, offices, government work), turn on **Extra work on a work order needs the customer's approval** in **Business → Billing settings → Defaults**. Extra work then shows **Not billed yet** until you record who approved it.

## Why use it

- The invoice bills what was really done: no charge for parts not used, and no extra work forgotten.
- The history explains every difference between the quote and the bill, if the customer asks.

## Who can use it

- **Add work**, **Edit**, **Remove** and **Put back** need *Create and update work orders* (`workorders.manage`).
- With approvals turned on, **Customer approved** needs *Record customer approvals* (`quotations.approve`).

By default the owner and the Manager role have both.

## Before you start

- The work order is not **Cancelled**.
- The work order is not on an issued invoice. After the invoice is issued, the work is fixed: use a credit note for less work, or a new work order for more. A draft invoice does not block changes; cancel the draft and make the invoice again so it picks them up.

## Where to find it

**Business → Work orders →** the work order → **Work** card.

<!-- screenshot: /business/work-orders/[id] | Work card with Add work, a line struck through as Removed with Put back, and edit and remove buttons on each line -->
![Screenshot of the Work order page in the ChefoTrack Owner portal](/docs-assets/portal/work-order-detail.webp "Work order — shown with an example company")

## Step by step

### Add extra work

1. In the **Work** card, click **Add work**.
2. Add each line: **Service** (pick from your catalogue or type), **HSN/SAC**, **Qty**, **Unit**, **Rate**, **Discount**, **GST**. Use **Add line** for more.
3. Type a **Note**, for example "Found two more leaking joints".
4. Click **Add to work order** ("Added to the bill"). The lines show **Added on site** and the total goes up.

### Change a line

1. Click the pencil on the line.
2. Change **Quantity**, **Unit**, **Rate**, **GST**, **Service**, **HSN/SAC** or **Description**.
3. Optionally fill **Why?**; it is saved in the history.
4. Click **Save** ("Line updated").

### Remove a line that was not used

1. Click the bin on the line.
2. Optionally type **Why?**, for example "Customer already had one".
3. Click **Remove line** ("Line removed"). The line is struck through and the total goes down.

To undo, click **Put back** on the line. A work order must keep at least one line; if no work will be done at all, cancel the work order instead.

### With customer approval turned on

1. Extra work you add shows **Not billed yet** and a yellow bar under the lines.
2. Ask the customer by phone, WhatsApp or in person, or share the work order **PDF**, where those lines are marked "Additional work, waiting for the customer's approval".
3. Tick the lines the customer agreed to, click **Customer approved**, choose how they approved, check **Approved by**, set **When**, add a **Note** (required for WhatsApp, verbal and other), and click **Record approval**.
4. For lines the customer refused, tick them, click **Declined** and add a reason. They stay struck through and are never billed.

If you turn approvals off later, lines still waiting can be ticked and added with **Add to bill**, or left off with **Don't bill**.

## Fields explained

| Field | What to enter | Required | Notes |
|---|---|---|---|
| Service, HSN/SAC, Qty, Unit, Rate, Discount, GST | As on a quotation line | Service, Qty, Rate | Up to 50 lines at a time when adding. The GST rate must be one of the rates in Billing settings |
| Note (Add work) | Why the extra work is needed | No | Shown in the history |
| Why? (Edit, Remove) | The reason for the change | No | Shown in the history |
| Extra work needs the customer's approval | Billing settings → Defaults | No | Off by default |

## Example

**Plumbing.** WO-2027-0001 has taxable ₹4,600.00, CGST ₹414.00, SGST ₹414.00, total **₹5,428.00**, all at 18%.

1. The plumber finds two leaking joints. **Add work**: "Leaking joint repair", 2 nos × ₹350.00, 18%. That adds `₹700.00` taxable, CGST ₹63.00, SGST ₹63.00. New total: `₹5,428.00 + ₹826.00 = ₹6,254.00`.
2. The quoted "Basin mixer", 1 nos × ₹1,200.00 at 18%, is not needed: the customer already had one. **Remove** it with "Customer already had one". Taxable `₹5,300.00 − ₹1,200.00 = ₹4,100.00`; CGST and SGST `₹477.00 − ₹108.00 = ₹369.00` each; total **₹4,838.00**.
3. The invoice made from the work order bills ₹4,838.00. The history shows both changes.

**Electrical.** The quote had 5 switches; the customer wants 6, and the electrician agreed a better price. Edit "Switch replacement": **Quantity** 6, **Rate** ₹300.00, **Why?** "Customer asked for one more".

**AC maintenance.** A capacitor fails during servicing. With approvals turned on, add "Capacitor replacement", 1 nos × ₹650.00; the customer declines because they will buy it themselves, so mark it **Declined**.

## What happens next

- The invoice for the work order bills every line that is not removed or declined, at the current quantity, rate and GST. Lines still waiting for approval are left out.
- The work order PDF leaves removed lines out and marks extra work as "Additional work".
- Once the invoice is issued, the lines can no longer change.

## Common mistakes

- **Removing a line instead of editing it.** If part of the work was done, change its quantity instead; removing it bills nothing for it.
- **Changing the quotation instead.** Once a quotation is approved and turned into a work order, change the work order. The quotation stays as the customer agreed it.
- **Expecting a draft invoice to update itself.** Cancel the draft and make the invoice again after changing the work order.

## Troubleshooting

- **Edit and remove buttons missing**: the work order is cancelled or on an issued invoice, or you cannot manage work orders.
- **"Choose a GST rate from your list in Billing settings."**: add the rate under **Billing settings → Tax** first.
- **"This is the last line on the work order."**: a work order needs at least one line; cancel it if no work will be done.
- **"This line was removed. Put it back first to change it."**: click **Put back**, then edit.
- **"This work has been invoiced…"**: use a credit note on the invoice, or a new work order for more work.
- Lines stuck as **Not billed yet**: see [Additional work is waiting for approval](/docs/troubleshooting/additional-work-waiting-for-approval).

## Frequently asked questions

### Does the work order's discount apply to extra work?

Yes. A document discount on the work order is shared across all billed lines, including extra work. A percentage discount therefore also reduces the extra work; a fixed ₹ discount is spread over more lines.

### Can I change the work after the job is complete?

Yes, until the invoice is issued. A completed work order can still be edited, and extra work can still be added.

### Does removing a line delete it?

No. It stays on the work order, struck through, so the difference from the quote is always visible. It is never billed, and **Put back** restores it.
