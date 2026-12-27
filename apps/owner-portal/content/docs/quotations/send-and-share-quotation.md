---
id: quotations-send-share
title: "Send, share and download a quotation"
slug: quotations/send-and-share-quotation
category: quotations
order: 40
description: "E-mail a quotation with its PDF, share the approval link on WhatsApp, mark a quotation as sent when you shared it another way, and view or download the PDF."
audience: [owner, admin, manager]
module: quotations
permissions: [quotations.view, quotations.manage]
status: available
keywords: [send quotation, email quotation, whatsapp quotation, share link, approval link, mark as sent, quotation pdf, download quotation, print quotation, send again, resend, customer link]
related: [quotations/create-quotation, quotations/quotation-approval, quotations/understanding-quotations, troubleshooting/quotation-cannot-be-created-or-sent]
reviewed: 2026-12-27
---

Once a quotation is ready, you share it with the customer. ChefoTrack can e-mail it with the PDF attached, give you an approval link to send on WhatsApp, or simply record that you shared it yourself. This article covers all three, and the PDF.

## What it does

| Action | What ChefoTrack does | Status after |
|---|---|---|
| **Send** (e-mail) | E-mails the customer from ChefoTrack with your company name, the PDF attached, the amount, the validity, and a **View and accept the quotation** button that opens the approval link. Creates the approval link. | Draft → **Sent** |
| **Send again** | E-mails it again (for example to another address). | Unchanged |
| **Mark as sent (shared another way)** | Records that you shared it on WhatsApp, printed it or handed it over. Sends nothing. | Draft → **Sent** |
| **Copy customer link** / **Share link on WhatsApp** | Copies the customer's link, or opens WhatsApp with it. | Unchanged |
| **PDF** / download icon | Opens the PDF in a new tab / saves it. | Unchanged |

Sending freezes the quotation: from then on it cannot be edited, only revised.

## Why use it

- The customer gets a professional PDF and can approve with one click, without signing in.
- You see when the customer opened it: the status becomes **Viewed** and you get an in-app notice.
- Quotations shared on WhatsApp or by hand still get the right status, so your list of quotations waiting for the customer is accurate.

## Who can use it

- **Send**, **Send again**, **Mark as sent** and the customer link need *Create, edit and send quotations* (`quotations.manage`). By default: owner and Manager.
- **PDF** and download need *View quotations* (`quotations.view`).

## Before you start

- Save the quotation (it is a **Draft**). See [Create a quotation](/docs/quotations/create-quotation).
- To e-mail it, the customer needs an e-mail address, or you type one in the send dialog.
- E-mail delivery depends on the e-mail service of your ChefoTrack server. If it is not set up, ChefoTrack tells you and you can share the link instead.
- Only the latest version of a quotation can be sent.

## Where to find it

Open the quotation: **Sidebar → Business → Quotations →** click the quotation. The buttons are at the top: **PDF**, the download icon, **Send** (or **Send again**), and the **⋯** menu with **Mark as sent (shared another way)**, **Copy customer link** and **Share link on WhatsApp**.

<!-- screenshot: /business/quotations/[id] | Quotation page header with PDF, Send and the More actions menu open -->
![Screenshot of the Quotation page in the ChefoTrack Owner portal](/docs-assets/portal/quotation-detail.webp "Quotation — shown with an example company")

## Step by step

### Send by e-mail

1. Open the draft quotation and click **Send**.
2. Check **To**. It is filled with the customer's e-mail; change it if needed. To send to more people, type more addresses (press Enter or a comma after each), or click **Cc** or **Bcc** at the top right of the box. Addresses you used before, and your customers' e-mails, are suggested as you type. Bcc addresses are hidden from everyone else and are not shown in the history.
3. Optionally type a **Message**. When left empty, the e-mail says "Please find our quotation attached. You can also view it and accept it online."
4. Click **Send**.
5. ChefoTrack shows "Sent to <e-mail>", the status becomes **Sent**, and a card with the approval link appears on the page.

The e-mail's subject is "Quotation QUO-2026-0007 from <your company name>". It shows the quotation number, **Amount** and **Valid until**, the **View and accept the quotation** button, and the PDF attachment.

### Share on WhatsApp (or any other way)

1. Open the draft quotation and choose **⋯ → Mark as sent (shared another way)**.
2. In **How was it shared?** type, for example, "WhatsApp" (optional) and click **Mark as sent**. The status becomes **Sent** and the history says "Shared via WhatsApp".
3. Choose **⋯ → Share link on WhatsApp** to open WhatsApp with the message "Quotation QUO-2026-0007 from us: <link>".
4. Or choose **⋯ → Copy customer link** ("Customer link copied") and paste it anywhere.

The link can only be made after the quotation is sent or marked as sent, so the customer always sees the final version.

### View or download the PDF

- Click **PDF** to open it in a new tab (to print or check it).
- Click the download icon next to it to save "Quotation QUO-2026-0007 - <customer>.pdf".

The PDF uses your default quotation design from **Business → Document designs**, and your logo, signature, stamp and bank details from **Billing settings**.

## What the customer sees

The link opens a page with your company name, logo, phone and e-mail at the top, then:

- the quotation number, title, "For <customer> · <date> · valid until <date>";
- a status label: **Awaiting your approval**, **Approved**, **Declined**, **Expired**, **Replaced by a newer version** or **Withdrawn**;
- each service with quantity, unit, rate and amount; the totals and the advance;
- payment terms and terms and conditions;
- a **PDF** button, and, while the quotation is waiting for an answer, **Decline** and **Approve quotation** buttons.

If you made a newer version and shared it, the old link shows "This quotation was replaced by QUO-…-R2." with **Open the latest version**.

When the customer opens the link for the first time, the status changes from **Sent** to **Viewed**, the history shows "Opened by customer", and you and your colleagues who can view quotations get an in-app notice "<customer> opened quotation <number>". What happens when they approve or decline is in [Customer approval, rejection, expiry and advance](/docs/quotations/quotation-approval).

<!-- screenshot: /q/[token] | Customer approval page with Approve quotation and Decline buttons -->

## Example

An AC maintenance company in Rourkela quotes a bank branch whose manager uses WhatsApp, not e-mail:

1. Save **QUO-2026-0031** (₹9,669.00) as a draft.
2. **⋯ → Mark as sent (shared another way)**, "WhatsApp", **Mark as sent**.
3. **⋯ → Approval link → WhatsApp**, choose the branch manager's chat, send.
4. An hour later the status is **Viewed**; the next morning the manager approves on the link and the status is **Approved**.

## What happens next

- The quotation waits in **Waiting for the customer** on the Quotations page.
- If nobody answers by the **Valid until** date, it becomes **Expired** the next day.
- Record the answer yourself if the customer replies by phone, e-mail or signed copy: see [Customer approval, rejection, expiry and advance](/docs/quotations/quotation-approval).

## Common mistakes

- **Clicking Send when e-mail is not set up on the server.** ChefoTrack shows "E-mail is not set up on the server, so nothing was delivered. Share the link below instead." The quotation is still marked **Sent** and the link card appears; share that link.
- **Looking for Approval link on a draft.** It appears only after the quotation is sent or marked as sent.
- **Sharing an old version's link.** After a revision, share the new version's link.
- **Expecting Mark as sent to send anything.** It only records the status.

## Troubleshooting

- **"Add at least one address in To"**: the **To** box is empty.
- **"… is not a valid e-mail address"**: something typed in To, Cc or Bcc is not an e-mail address. Fix it or remove it.
- **"A newer revision exists. Send that one."**: you opened an older version. Open the latest from the **Versions** card.
- **"This quotation is approved; it cannot be sent."** (or rejected, expired…): only drafts, sent and viewed quotations can be sent. Make a revision to send new terms.
- **"Send the quotation (or mark it as sent) before sharing its link…"**: send or mark it as sent first.
- More: [Quotation cannot be created or sent](/docs/troubleshooting/quotation-cannot-be-created-or-sent).

## Frequently asked questions

### Can I send the quotation by SMS or WhatsApp from ChefoTrack?

ChefoTrack sends e-mail only. For WhatsApp, the **WhatsApp** button opens WhatsApp with the link ready; you choose the chat and send it.

### Does the customer need to sign in?

No. The link opens without signing in and shows only that one quotation.

### Can I send it again after the customer opened it?

Yes. **Send again** works while the quotation is Sent or Viewed. The status does not change.

### Can I change the approval link?

Not from the portal. The same link stays with the quotation.
