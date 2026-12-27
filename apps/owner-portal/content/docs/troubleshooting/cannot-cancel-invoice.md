---
id: troubleshooting-cannot-cancel-invoice
title: "Cannot cancel an invoice"
slug: troubleshooting/cannot-cancel-invoice
category: troubleshooting
order: 85
description: "Why ChefoTrack refuses to cancel an invoice (confirmed payments applied, credit notes, already cancelled, missing permission, module off) and what to do instead."
audience: [owner, accountant]
module: invoices
permissions: [invoices.issue]
status: available
keywords: [cannot cancel invoice, cancel invoice error, cancel button missing, confirmed payments are applied, invoice has credit notes, void invoice, delete paid invoice, undo invoice, cancel greyed out]
related: [invoices/cancel-invoice, invoices/credit-notes, payments/apply-payments-to-invoices, payments/refunds]
reviewed: 2026-12-27
---

## Problem

**Cancel invoice** is missing from the invoice's **⋯** menu, or cancelling shows an error.

## Possible causes

1. **Confirmed money is applied to the invoice**: "Confirmed payments are applied to this invoice. Issue a credit note instead, and refund or re-apply the money."
2. **The invoice has a credit note**: "This invoice has credit notes. Issue a further credit note for the rest instead."
3. **It is already cancelled**: "This invoice is already cancelled."
4. **You do not have** *Issue, cancel and credit invoices* (`invoices.issue`). The menu item is not shown.
5. **Quotation & Billing is switched off**, so no changes can be made.

## How to identify the issue

1. Open the invoice and read the **Amount** card: **Paid** above ₹0 means cause 1; **Credited** above ₹0 means cause 2.
2. Look at the status badge for **Cancelled**.
3. Ask the owner which permissions your role has.

## How to fix it

1. **Customer was billed in error and has paid:** issue a **full** [credit note](/docs/invoices/credit-notes) (**⋯ → Credit note → The whole invoice**). The invoice becomes **Credited** and the money is freed; then [refund](/docs/payments/refunds) it or apply it to the correct invoice.
2. **A payment was applied to this invoice by mistake:** someone with *Confirm, fail or reverse payments* opens the payment and clicks **Take off this invoice**. When **Paid** is back to ₹0 (and there are no credit notes), cancel the invoice.
3. **A credit note already exists:** cancelling is no longer possible. Credit the rest with a further credit note.
4. **Permission:** ask the owner to give your role *Issue, cancel and credit invoices* under **Settings → Role permissions**, or ask someone who has it.
5. **Module off:** the owner switches **Quotation & Billing** on under **Settings → Modules & features**.

## Expected result

The invoice is either **Cancelled** (number kept, never reused) or **Credited** by a full credit note, and any money is free to refund or apply elsewhere.

## When to contact support

If Paid and Credited are both ₹0 and the invoice is not cancelled, but cancelling still fails, note the invoice number and the message and contact ChefoTech support: phone/WhatsApp **+91 99381 79834** (or +91 97777 05759), e-mail **chefoindia25@gmail.com**.
