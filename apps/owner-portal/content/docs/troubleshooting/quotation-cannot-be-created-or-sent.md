---
id: troubleshooting-quotation-create-send
title: "Quotation cannot be created or sent"
slug: troubleshooting/quotation-cannot-be-created-or-sent
category: troubleshooting
order: 210
description: "Fixes for a quotation that will not save, cannot be edited, or cannot be sent by e-mail or shared by link."
audience: [owner, admin, manager]
module: quotations
permissions: [quotations.manage]
status: available
keywords: [quotation not saving, cannot create quotation, quotation error, cannot send quotation, email not delivered, no new quotation button, quotation turned off, feature disabled, cannot edit quotation, share link not working]
related: [quotations/create-quotation, quotations/send-and-share-quotation, quotations/revise-quotation, settings/modules-and-features, users-roles/permissions-catalogue]
reviewed: 2026-12-27
---

## Problem

You cannot make a new quotation, save it, edit it, or send it to the customer. The button may be missing, or ChefoTrack shows an error when you click it.

## Possible causes

1. **Quotation & Billing is turned off** for your company.
2. **Your role lacks the permission** *Create, edit and send quotations* (`quotations.manage`).
3. **A field is missing or wrong**: no customer, a line without a service name, quantity 0, a discount over 100%, **Valid until** before the quotation date.
4. **The quotation was already sent**, so it cannot be edited.
5. **You opened an older version** of a revised quotation.
6. **The quotation's status does not allow sending** (approved, rejected, expired, revised, cancelled).
7. **No e-mail address**, or **e-mail is not set up on the ChefoTrack server**.
8. **Trying to share the link of a draft.**

## How to identify the issue

| What you see | Cause |
|---|---|
| A yellow bar "Quotation & Billing is turned off…" and no **New quotation** button; or "Quotation & Billing is turned off for your company. Turn it on under Settings → Modules & features." | 1 |
| No **New quotation** / **Send** / **Edit** buttons, other people have them | 2 |
| "Some fields need attention." with red messages such as "Choose a customer", "Enter the service", "More than 0", "Up to 3 decimals", "Enter a price", "0–100%", "More than the line", "Before the quotation date" | 3 |
| "Only a draft can be edited. To change a quotation you have sent, create a revised quotation…" or "… has been sent, so it cannot be edited. Make a revision instead…" | 4 |
| A yellow note "This is an older version. The current one is …", or "A newer revision exists. Send that one." | 5 |
| "This quotation is approved; it cannot be sent. Create a revision to send new terms." (or rejected, expired…) | 6 |
| "Enter the customer's e-mail" in the send dialog, or "This customer has no e-mail address…" | 7 |
| "E-mail is not set up on the server, so nothing was delivered. Share the link below instead." | 7 |
| "Send the quotation (or mark it as sent) before sharing its link, so the customer sees the final version." | 8 |

## How to fix it

1. **Module off**: the owner or an admin opens **Settings → Modules & features** and turns on **Quotation & Billing** (a paid module; accept the charge). Nothing saved earlier was deleted.
2. **Permission**: ask the owner to give your role *Create, edit and send quotations* under **Settings → Role permissions**.
3. **Fields**: correct each field marked in red, then click **Save draft** again. Every quotation needs a customer and at least one line with a service name, a quantity above 0 (up to 3 decimals) and a rate.
4. **Already sent**: open the quotation and choose **⋯ → Make a revision**. See [Revise a quotation](/docs/quotations/revise-quotation).
5. **Older version**: open the latest version from the **Versions** card and work on that.
6. **Status does not allow sending**: make a revision and send the revision. For an expired quotation the customer still accepts, use **Record approval** instead.
7. **E-mail**: add the e-mail to the customer (**Business → Customers →** the customer → **Edit**) or type it in **To**. If the server cannot send e-mail, the quotation is still marked **Sent**: choose **⋯ → Share link on WhatsApp** or **Copy customer link** and share the link yourself.
8. **Draft link**: choose **⋯ → Mark as sent (shared another way)** or **Send** first, then **⋯ → Copy customer link**.

## Expected result

The quotation saves as a draft with its number (for example `QUO-2026-0007`), or it becomes **Sent** and the customer receives the e-mail or the link.

## When to contact support

Contact ChefoTech if the module is on, your role has the permission, all fields are valid and saving still fails, or if e-mail never arrives while ChefoTrack reports it as sent. Note the quotation number and the exact message.

- Phone / WhatsApp: **+91 99381 79834** (second number +91 97777 05759)
- E-mail: **chefoindia25@gmail.com**
