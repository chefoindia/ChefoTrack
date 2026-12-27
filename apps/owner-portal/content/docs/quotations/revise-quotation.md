---
id: quotations-revise
title: "Revise a quotation"
slug: quotations/revise-quotation
category: quotations
order: 60
description: "Change a quotation you have already sent by making a revision: a new version (QUO-2026-0001-R2) with a change note, while the version the customer received stays exactly as it was."
audience: [owner, admin, manager]
module: quotations
permissions: [quotations.manage]
status: available
keywords: [revise quotation, revision, change quotation, edit sent quotation, update quote, new version, R2, quotation versions, change note, re-quote, requote, modify quotation]
related: [quotations/understanding-quotations, quotations/create-quotation, quotations/send-and-share-quotation, quotations/quotation-approval]
reviewed: 2026-12-27
---

A quotation that has been sent is frozen, so the customer and you always agree on what was offered. When the scope or price changes, you make a revision. This article explains how.

## What it does

A revision is a **new version** of the quotation:

- It gets the same base number with `-R` and the version number: `QUO-2026-0001` → `QUO-2026-0001-R2` → `QUO-2026-0001-R3`.
- It starts as a copy of the version you revise, with **today's date** and a **new validity period**, and you change what you need.
- It needs a short **change note** saying what changed, for example "Added 2 extra switch points after inspection".
- It is saved as a **Draft**, so you can check it before sending.
- The version you revised is kept **unchanged**: its lines, totals, history and approval stay as they were. A Sent, Viewed or Expired version becomes **Revised**. An Approved or Rejected version keeps that status (an approved one keeps its approval on record).
- All versions are listed in the quotation's **Versions** card.

## Why use it

- You never lose what the customer was actually sent.
- The customer gets a clearly numbered new version, and the old link points them to it.
- Your quotations list shows only the latest version of each quotation, so nobody follows up an outdated price.

## Who can use it

People with *Create, edit and send quotations* (`quotations.manage`). By default: owner and Manager.

## Before you start

You can revise the **latest** version of a quotation that is **Sent**, **Viewed**, **Expired**, **Rejected** or **Approved** and has **no work order** yet.

- A **Draft** is not revised; edit it.
- A **Cancelled** quotation is not revised; duplicate it.
- Once a quotation has a work order, changes are made on the work order: record actual quantities or add additional work for the customer's approval.

## Where to find it

Open the quotation (**Business → Quotations →** the quotation) and choose **⋯ → Make a revision**.

<!-- screenshot: /business/quotations/[id] | More actions menu with Make a revision highlighted -->
![Screenshot of the Quotation page in the ChefoTrack Owner portal](/docs-assets/portal/quotation-detail.webp "Quotation — shown with an example company")

## When to use it

- After a site visit shows more or less work than quoted.
- The customer asks for a discount, another option, or a different quantity.
- The quotation expired and the prices need updating.
- The customer declined and you want to send a better offer.

## Step by step

1. Open the quotation and choose **⋯ → Make a revision**.
2. The editor opens with the title "Revise QUO-2026-0001" and the note "A revision is a new version (-Rn). The version the customer already has stays as it is, so you can always see what was sent."
3. The **Customer** is locked. The **Quotation date** is today and **Valid until** is today plus your default validity.
4. Change the lines, quantities, rates, discounts, charges, GST, advance, notes or terms as needed.
5. Fill in **What changed in this revision** (required, at least 3 characters), for example "Added 2 extra switch points after the site visit".
6. Check the **Total** panel. It says "Number on save: next revision".
7. Click **Save revision**.
8. The new version opens as a **Draft**, for example `QUO-2026-0001-R2`.
9. Send it: **Send**, or **⋯ → Mark as sent** and share the link with **⋯ → Copy customer link** or **Share link on WhatsApp**. See [Send, share and download a quotation](/docs/quotations/send-and-share-quotation).

## Fields explained

| Field | What to enter | Required | Notes |
|---|---|---|---|
| What changed in this revision | A short description of the change | Yes | 3 to 500 characters; shown in **Versions** and in the history |
| Customer | — | — | Locked; a revision is always for the same customer |
| All other fields | As in [Create a quotation](/docs/quotations/create-quotation) | | Copied from the version you revise; date and validity are reset |

## Example

**Electrical.** Bright Electricals sent **QUO-2026-0001** to Sunrise Apartments RWA for 3 switch replacements at ₹333.33 each (₹1,180.00 with 18% GST, rounded). At the site the electrician finds 5 switches to replace.

1. Open QUO-2026-0001 → **⋯ → Make a revision**.
2. Change **Qty** of "Switch replacement" from 3 to 5.
3. **What changed in this revision**: "Two more switch points found on inspection".
4. **Save revision**. The new draft is **QUO-2026-0001-R2**: `5 × ₹333.33 = ₹1,666.65`, CGST `₹149.9985` → ₹150.00, SGST ₹150.00, `₹1,666.65 + ₹300.00 = ₹1,966.65`, rounded to **₹1,967.00**.
5. **Send** it. QUO-2026-0001 now shows **Revised** and the warning "This is an older version. The current one is QUO-2026-0001-R2."

**AC maintenance.** A quotation for 6 AC services expired before the customer replied. Revise it: the date and validity are renewed automatically; add the change note "Validity renewed, prices unchanged", save and send.

## What happens next

- **Versions** card on every version lists all of them with total, change note ("First version" for the first) and status. Click one to open it.
- **History** of the old version shows "Revised: Replaced by QUO-2026-0001-R2". The new version's history starts with "Created: Revision 2 of QUO-2026-0001: <change note>".
- **The customer's old link** shows "This quotation was replaced by QUO-2026-0001-R2." with **Open the latest version**, once the new version has been sent with its own link. The old version can no longer be approved on the link.
- **Approvals** are given on the latest version only. Advances recorded on earlier versions are listed on the newer versions too.
- **One job, one work order.** All versions of a quotation share one work order. Once any version is converted, no other version can be converted or invoiced on its own: ChefoTrack says the work order already exists and links to it.

## Common mistakes

- **Looking for Edit on a sent quotation.** There is none; use **Make a revision**.
- **Forgetting to send the revision.** It is a draft until you send it or mark it as sent.
- **Revising an older version.** ChefoTrack refuses: "A newer revision of this quotation exists. Revise the latest one."
- **Converting the wrong version.** After revising an approved quotation, the old version stays **Approved**. Convert the version the customer finally approved, normally the latest. Once one version is converted, **Make work order** disappears from every version.
- **Worrying about an advance recorded on an old version.** There is no need to move it: an advance recorded on any version moves to the work order when the job is converted, and is applied when the invoice is issued.

## Troubleshooting

- **No Make a revision in the menu**: the quotation is a draft, cancelled, not the latest version, or already has a work order.
- **"This is still a draft: just edit it."**: click **Edit** instead.
- **"A cancelled quotation cannot be revised. Duplicate it instead."**: use **⋯ → Duplicate**.
- **"Say briefly what changes…"**: fill in **What changed in this revision**.

## Frequently asked questions

### Does a revision get a new quotation number?

It keeps the base number and adds `-R2`, `-R3` and so on. It does not use a new number from the quotation series. **Duplicate** gives a completely new number.

### Can I revise a quotation after the work order is made?

No. Change the work order instead: record actual quantities or add additional work for the customer to approve.

### Can I change the customer in a revision?

No. Use **Duplicate**, then change the customer on the copy.

### Is the old version deleted?

Never. Every version stays, with its history.
