---
id: quotations-approval
title: "Customer approval, rejection, expiry and advance payment"
slug: quotations/quotation-approval
category: quotations
order: 50
description: "How a customer approves or declines a quotation on the link, how staff record an approval given by signed copy, e-mail, WhatsApp, phone or in person, what happens on expiry or cancellation, and how to ask for and record an advance."
audience: [owner, admin, manager, accountant]
module: quotations
permissions: [quotations.approve, quotations.manage, payments.record]
status: available
keywords: [approve quotation, accept quotation, customer approval, record approval, approved by, verbal approval, whatsapp approval, signed quotation, reject quotation, declined, expired quotation, extend validity, cancel quotation, advance payment, booking amount, token amount, mark expired]
related: [quotations/send-and-share-quotation, quotations/revise-quotation, work-orders/convert-quotation-to-work-order, payments/advance-payments, quotations/understanding-quotations]
reviewed: 2026-12-27
---

After you share a quotation, the customer answers. They can approve or decline it on the link themselves, or tell you, and you record their answer. This article covers both, plus expiry, cancellation and the advance payment.

## What it does

- **Approval on the link**: the customer types their name and clicks **Approve**. ChefoTrack records the name, the time and their network (IP) address, with the method "Approval link".
- **Approval recorded by staff**: for approvals given on paper, by e-mail, on WhatsApp, on a call or in person. You record **how**, **who** approved, **when**, and a **note**. The quotation shows who recorded it.
- **Rejection**: on the link (**Decline**, with a reason) or recorded by staff (**Customer rejected**).
- **Expiry**: a quotation that is still Sent or Viewed after its **Valid until** date becomes **Expired** automatically.
- **Advance**: the quotation shows the advance asked; you record the advance received against it.

Once approved, a quotation can no longer change. It is ready to become a work order.

## Why use it

- Every approval is on record: who agreed, how and when, even for a phone call.
- You know which quotations to follow up and which ones lapsed.
- Advances are tied to the job, so they are deducted on the final invoice automatically.

## Who can use it

| Action | Permission | Default roles |
|---|---|---|
| Record approval | *Record customer approvals* (`quotations.approve`) | Owner, Manager |
| Customer rejected | *Record customer approvals* (`quotations.approve`), the same as recording an approval | Owner, Manager |
| Mark expired, Cancel quotation | `quotations.manage` | Owner, Manager |
| Record advance payment | *Record payments* (`payments.record`) together with `quotations.manage` to see the menu | Owner, Manager |
| Confirm the advance (gives a receipt number) | *Confirm, fail or reverse payments* (`payments.confirm`) | Owner, Accountant |

The customer needs no account to approve or decline on the link.

## Before you start

- The quotation is **Sent** or **Viewed** (see [Send, share and download a quotation](/docs/quotations/send-and-share-quotation)). Staff can also record an approval on a **Draft** (for example a quotation signed at the site that was never sent) or on an **Expired** one.
- You are on the latest version. Older versions cannot be approved: "A newer revision of this quotation exists. Record the approval on that one."

## Where to find it

Open the quotation (**Business → Quotations →** the quotation):

- **Record approval** button at the top.
- **⋯** menu: **Customer rejected**, **Mark expired**, **Cancel quotation**, **Record advance payment**. Someone with `quotations.approve` but not `quotations.manage` sees only **Customer rejected** in this menu.

## Step by step

### The customer approves on the link

1. The customer opens the link from the e-mail (**View and accept the quotation**) or from WhatsApp.
2. They click **Approve quotation**.
3. The dialog says "By approving you accept the work and the total of ₹… on the terms shown. Your name, the time and your network address are recorded."
4. They type **Your full name** (required) and an optional **Message (optional)**, for example "Please start on Monday."
5. They click **Approve**. They see "Thank you. The quotation is approved and the sender has been told."

In ChefoTrack the status becomes **Approved**, the green note reads "Approved by <name> on <date and time> via Approval link … Recorded by Customer.", and you and colleagues who can view quotations get an in-app notice "<customer> approved quotation <number>".

### The customer declines on the link

1. The customer clicks **Decline**.
2. They type **Your full name** and a **Reason** (both required), for example "The price is above our budget."
3. They click **Decline**.

The status becomes **Rejected**, the red note shows who declined and why, and you get a notice "<customer> declined quotation <number>".

### Record an approval yourself

1. Open the quotation and click **Record approval**.
2. In **How did the customer approve?** pick **Signed document**, **E-mail**, **WhatsApp**, **Verbal / phone call**, **In person** or **Other**.
3. Check **Approved by**. It is filled with the customer's contact person (or name); type the name of the person who actually agreed.
4. In **When**, pick the date and time they agreed, or leave it empty for now.
5. Add a **Note**. For **WhatsApp**, **Verbal / phone call** and **Other** a note is required: say when and how they agreed, for example "Approved on call with Mr. Das at 3 pm, 12 Dec".
6. Click **Record approval**. ChefoTrack shows "Approval recorded".

The green note shows "Approved by <name> on <time> via <method> — <note>. Recorded by <your name>."

<!-- screenshot: /business/quotations/[id] | Customer approved dialog with method, Approved by, When and Note -->
![Screenshot of the Quotation page in the ChefoTrack Owner portal](/docs-assets/portal/quotation-detail.webp "Quotation — shown with an example company")

### Approve an expired quotation

If the customer accepts after the **Valid until** date:

1. Open the expired quotation and click **Record approval**.
2. The dialog warns "This quotation has expired. Recording the approval confirms the customer accepted these prices anyway."
3. Fill it in as above and click **Record approval**.

If the prices should change instead, make a revision with new dates: [Revise a quotation](/docs/quotations/revise-quotation). A customer cannot approve an expired quotation on the link; they see "This quotation has expired. Please ask for a new one."

### Record a rejection yourself

1. Open a Sent or Viewed quotation and choose **⋯ → Customer rejected**.
2. Optionally type the **Reason (optional)** and click **Mark rejected**.

### Mark a quotation expired early

Choose **⋯ → Mark expired** on a Sent or Viewed quotation, add an optional note and click **Mark expired**. You do not need to do this for lapsed quotations; ChefoTrack expires them the day after **Valid until**.

### Cancel a quotation

Choose **⋯ → Cancel quotation**, give an optional reason and click **Cancel quotation**. It stays in the list as **Cancelled** and its number is never reused. Drafts, Sent, Viewed, Expired and Rejected quotations can be cancelled. An approved quotation cannot: "An approved quotation cannot be cancelled here: cancel its work order instead."

### Ask for and record an advance

1. Ask for the advance when you create the quotation: **Advance on acceptance**, **Percentage** or **Fixed amount**. It prints on the quotation and shows on the customer's link, and in the Total panel as **Advance asked**.
2. When the money comes in, open the quotation (Sent, Viewed or Approved) and choose **⋯ → Record advance payment**.
3. The payment form opens with the customer, the quotation and the advance amount filled in. Choose the method (Cash, UPI, Bank transfer, NEFT / RTGS, Cheque, Card, Other), add the reference (for example the UPI transaction number) and save. See [Advance payments](/docs/payments/advance-payments).
4. A payment recorded as pending counts only after someone with *Confirm, fail or reverse payments* confirms it (people with that permission can also record it as already received). A confirmed payment gets a receipt number such as `REC-2026-0001`.

The quotation's Total panel then shows **Advance received** (confirmed) or **Advance waiting to be confirmed**, and an **Advance payments** card lists each payment. When the quotation becomes a work order, its advances move to the work order, and they are applied to the invoice for the job.

## Fields explained

| Field | What to enter | Required | Notes |
|---|---|---|---|
| How did the customer approve? | Signed document, E-mail, WhatsApp, Verbal / phone call, In person, Other | Yes | "Approval link" is used only when the customer approves on the link |
| Approved by | The person who agreed | Yes | At least 2 characters |
| When | Date and time of the approval | No | Empty = now |
| Note | When and how they agreed | Yes for WhatsApp, Verbal / phone call, Other | At least 3 characters when required |
| Reason (rejection) | Why the customer declined | No for staff; yes on the link | |

## Example

A housekeeping company in Bhubaneswar sends **QUO-2026-0044** for ₹59,189.00 with a 25% advance to an office park. The facility manager, Ms. Nayak, calls on 15 Dec at 11 am to accept.

1. Open QUO-2026-0044 → **Record approval**.
2. **Verbal / phone call**; **Approved by**: "S. Nayak, Facility Manager"; **When**: 15 Dec, 11:00; **Note**: "Accepted on phone, PO to follow by e-mail."
3. **Record approval**.
4. On 16 Dec the office park pays the advance by NEFT: `25% × ₹59,189.00 = ₹14,797.25`. **⋯ → Record advance payment**, method **NEFT / RTGS**, the UTR as reference, save. The accountant confirms it and the receipt `REC-2026-0012` is created.

## What happens next

- An approved quotation shows **Make work order**: see [Convert a quotation to a work order](/docs/work-orders/convert-quotation-to-work-order).
- A rejected or expired quotation can be revised and sent again: [Revise a quotation](/docs/quotations/revise-quotation).
- The history records every step: Approved, Rejected, Expired, Cancelled, with the person and the note.

## Common mistakes

- **Recording a phone approval without a note.** ChefoTrack asks: "For a verbal, WhatsApp or other approval, add a short note: when and how the customer agreed."
- **Approving an old version.** Open the latest version from the **Versions** card.
- **Recording the advance before the customer is sent the quotation.** **Record advance payment** appears only on Sent, Viewed and Approved quotations.
- **Forgetting to confirm the advance.** A pending payment does not count as received.

## Troubleshooting

- **"This quotation is already approved."** (or rejected, cancelled, revised): its answer is already recorded. Make a revision if terms must change.
- **"This quotation has expired. Confirm that the customer accepted these prices anyway, or create a revision with new dates."**: use **Record approval** on the expired quotation (the dialog confirms it), or revise.
- **The customer says the link does not let them approve**: the quotation is no longer waiting (approved, declined, expired, replaced or withdrawn). Send the latest version.

## Frequently asked questions

### Can a customer change their mind after approving on the link?

Not on the link. Once approved, the buttons are gone. If the customer withdraws, record it in your notes and make a revision, or cancel the work order if one was made.

### Who is told when the customer approves or declines on the link?

The company owner and every staff member whose role can view quotations get an in-app notification.

### Is the approval proof kept?

Yes. The approval stores the method, the approver's name, the time, the note, who recorded it, and, for link approvals, the customer's network address.

### Can I extend the validity of a sent quotation?

Not on the same version. Make a revision with a new **Valid until** date, or record the approval on the expired quotation if the customer accepts the old prices.
