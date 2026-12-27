---
id: subscription-billing-page
title: "Billing page, monthly bills and how to pay"
slug: subscription/billing-page-and-invoices
category: subscription
order: 20
description: "Read the ChefoTrack Billing page, open and print your monthly bill, pay by UPI or bank transfer, and change the Bill to details printed on bills."
audience: [owner, admin]
module: subscription
permissions: []
status: available
keywords: [billing, invoice, bill, monthly bill, pay bill, payment, upi, bank transfer, amount due, receipt, bill to, billing details, gstin on bill, usage, chefotrack invoice, pay now, download invoice, print invoice]
related: [subscription/pricing-and-free-trial, modules/turn-modules-on-and-off, company/company-profile, faq/general]
reviewed: 2026-12-27
---

This article explains the **Billing** page in the Owner portal: what each part shows, how the monthly bill is made, how to pay it, and how to change the details printed on it.

This is about what you pay ChefoTech for ChefoTrack. For invoices you send to your own customers, see the Invoices category.

## What it does

The Billing page shows your free trial, what this month costs so far, an estimate for the whole month, each employee's charged days, every bill ChefoTech has issued to you, the payments received and the name and address printed on your bills.

## Who can use it

- **Company owner** and **admins** can open **Billing**.
- Only the **owner** can change **Billing details** (admins see *Only the company owner can change billing details.*) and start an online payment. Admins can open the pay dialog to read the UPI and bank-transfer steps.
- Supervisors, accountants and managers do not see the Billing page.

## Where to find it

**Sidebar → Company → Billing**. You can also click the billing chip at the top of the **Dashboard**.

<!-- screenshot: /billing | Billing page with trial banner, four stat tiles, usage chart and the Bills table -->
![Screenshot of the Billing page in the ChefoTrack Owner portal](/docs-assets/portal/billing.webp "Billing — shown with an example company")

## What you see on the page

The heading says, for example, *Two modules: Employee tracking is ₹99 per active employee a month, Quotation & Billing ₹299 a month. You pay only for the ones switched on.* While Employee tracking is off, a note says employees are not charged from the day after it was switched off.

| Part | What it shows |
|---|---|
| Blue banner | *Free trial until (date). Days in the trial are counted below but not charged.* (only during the trial) |
| Yellow banner | *₹X to pay — bill for (month), due by (date). Your account keeps working meanwhile.* with **View bill** and **Pay now** (only when something is unpaid) |
| **Amount due** | Total of unpaid bills, or *All bills paid* |
| **(Month) so far** | What the current month costs up to today, with employee-days counted |
| **Estimate for (month)** | The month's total if today's active employees stay active, plus Quotation & Billing if it is on |
| **Next bill** | The date the next bill will be made |
| **Usage** | A daily chart of active employees, totals (**Employees billed**, **Employee-days charged**, **Free trial days**, **Amount so far**, **Estimate for the month**) and an employee-wise table. Use the month picker to see earlier months. |
| **Bills** | Every bill with **Bill**, **Month**, **Employees**, **Amount**, **Status**, **Due / paid**, and **View** / **Pay** buttons |
| **Payments** | Money received against your bills, with method and reference |
| **How your bill is worked out** | The pricing rules in plain words |
| **Billing details** | The "Bill to" details printed on your bills |

## How the monthly bill is made

- *One bill each month, made on the 1st for the month before.*
- A month that costs nothing (for example, fully inside the free trial) gets no bill.
- Bill numbers look like `CT-202701-0042` (CT, year and month, a running number).
- The due date is **10 days** after the bill is made.
- Each bill lists **Employees billed**, **Employee-days**, the price, an **Employee-wise breakdown** (active dates, days charged, free days, rate, amount), any **Paid modules** (switched-on dates, days charged, amount), the subtotal, GST if charged, and the total.
- Status is **Unpaid** or **Paid**. A paid bill shows a **PAID** stamp and is never changed.

## Step by step: view or print a bill

1. Open **Billing**.
2. In **Bills**, click the bill number or **View**.
3. Click **Print / save PDF**. In the print window choose **Save as PDF** to keep a copy.

## Step by step: pay a bill

1. Click **Pay now** in the yellow banner, or **Pay** next to the bill (or **Pay ₹X** on the bill page). The dialog **Pay ₹X** opens.
2. **Pay online** (UPI, Debit / credit card, Net banking) is marked **Coming soon**. Choosing a method and clicking **Pay ₹X** at the bottom shows: *Online payment is coming soon. For now, pay by UPI or bank transfer and we will mark the bill as paid.*
3. Follow **Pay today by UPI or bank transfer**:
   1. Send the amount to the UPI ID shown. If no UPI ID is shown, call or WhatsApp ChefoTech and they will share their UPI or bank details.
   2. Write the bill number (for example `CT-202701-0042`) in the payment note.
   3. ChefoTech marks the bill as paid, usually the same day.
4. Use the **Call** or **WhatsApp** buttons in the dialog to reach ChefoTech (+91 99381 79834).

<!-- screenshot: /billing | "Pay ₹1,291.55" dialog with the "Coming soon" badge and the UPI / bank transfer steps -->

Once ChefoTech records your payment, it appears under **Payments** and the bill shows **Paid** with the date.

## Step by step: change the Bill to details

1. Scroll to **Billing details** (*Printed in the "Bill to" part of your bills. Leave a box empty to use your company profile.*).
2. Fill in any of **Name on bill**, **Billing e-mail**, **Address**, **Phone** and **GSTIN (optional)**. Under each empty name, e-mail, address or phone box, a grey line shows what is used now, for example *Now: Kalinga Cool Services*.
3. Click **Save**. You see *Billing details saved*. **Reset** puts back the saved values.

## Fields explained

| Field | What to enter | Required | Notes |
|---|---|---|---|
| Name on bill | Legal name, e.g. Kalinga Cool Services Pvt. Ltd. | No | Up to 160 characters. Empty = company name. |
| Billing e-mail | e.g. accounts@kalingacool.example | No | Must be a valid e-mail. Empty = registered company e-mail. |
| Address | Full billing address in one line | No | Up to 400 characters. Empty = company profile address. |
| Phone | e.g. 0674 2541234 | No | Up to 20 characters. Empty = company phone. |
| GSTIN (optional) | Your company's 15-character GSTIN, e.g. 21AAACB1234C1Z5 | No | Printed as *GSTIN …* under your name in the Bill to part. Checked for format and check digit; a wrong one is refused with *Enter a valid 15-character GSTIN (like 21AAACB1234C1Z5), or leave it empty*. Empty = no GSTIN on the bill (the GSTIN in Quotation & Billing's **Billing settings** is not used here). |

## What happens next

- New **Billing details** are copied to all **unpaid** bills straight away and to every future bill. Paid bills stay exactly as issued.
- Changes are recorded in the **Audit log**.

## Example

On 1 April 2027 Utkal Pest Solutions gets bill `CT-202703-0117` for March: 11 technicians × ₹99 = ₹1,089.00 plus Quotation & Billing for 21 days, ₹202.55; total ₹1,291.55, due 11 April. The owner pays ₹1,291.55 by UPI with *CT-202703-0117* in the note. The next day the bill shows **Paid** and the payment appears under **Payments** as *₹1,291.55 · UPI*.

## Common mistakes

- Paying without the bill number in the note. ChefoTech may not be able to match the payment.
- Waiting for online payment. It is not active yet; pay by UPI or bank transfer.
- Expecting an admin to edit billing details. Only the owner can.

## Troubleshooting

- **No bills yet**: your first bill is made on the 1st of the month after your first charged day. The empty state says *Your first bill will be made on (date) for (month).*
- **Amount looks higher than expected**: open **Usage**, pick the month, and check the employee-wise table for people who are still active but have left. Suspend or remove them.
- **A payment you made is not showing**: call or WhatsApp +91 99381 79834 with the bill number and UPI reference.

## Frequently asked questions

### Will my account stop working if I pay late?

The portal says *Your account keeps working while a bill is unpaid. Nothing is switched off.* The [Terms of service](https://track.chefo.in/terms) say the same: an unpaid bill does not switch anything off and reminders are sent. If bills stay unpaid for a long time, ChefoTech contacts the owner and may suspend the account only after written notice.

### Can I pay by card?

Not yet. Card, UPI and net banking online payments are marked **Coming soon**. Pay by UPI or bank transfer today.

### Can I get a bill for a month that is still running?

No. The bill is made after the month ends. **Usage** shows the running figures at any time.

### Who receives the bill?

Bills are shown on the **Billing** page. The **Billing e-mail** you set is printed in the Bill to part of the bill.
