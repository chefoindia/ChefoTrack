---
id: company-profile
title: "Company profile, logo, address and time zone"
slug: company/company-profile
category: company
order: 10
description: "Change your company name, phone, industry, address, time zone and logo in ChefoTrack, and see your company code and registered e-mail."
audience: [owner, admin]
module: company
permissions: [settings.manage]
status: available
keywords: [company profile, business details, company name, logo, branding, upload logo, address, time zone, timezone, industry, company phone, organisation settings, company settings]
related: [getting-started/company-code, company/departments-and-designations, subscription/billing-page-and-invoices, getting-started/register-your-company]
reviewed: 2026-12-27
---

This article explains every field on **Settings → Company profile** and how to upload your logo.

## What it does

The company profile holds your business details: name, phone, type of work, address, time zone and logo. ChefoTrack uses them across the portal:

- The **name** and **logo** appear at the bottom of the sidebar for everyone who signs in.
- The **logo**, **name**, **phone** and **address** are used on quotation and invoice PDFs (when Quotation & Billing is on), unless you set different details in **Billing settings** or a logo in **Document designs**.
- The **time zone** decides when each day starts and ends for attendance, reports and billing.
- The **name**, **phone** and **address** are used on your ChefoTrack bills unless you fill in **Billing details** on the **Billing** page.

## Who can use it

- Everyone who signs in to the portal can open **Settings → Company profile** and read it.
- Changing it needs *Change company settings* (`settings.manage`). The owner always has it. Admins do not have it by default; the owner can grant it under **Settings → Role permissions**. Without it you see *You can view these settings. Changing them needs the "Change company settings" permission.* and the boxes are greyed out.

## Where to find it

**Sidebar → Company → Settings → Company profile** (first tab, in the **Company** group). Also from the account menu: **Company settings**.

<!-- screenshot: /settings?tab=company | Company profile with the logo, Upload logo button and all fields -->
![Screenshot of the Settings → Company page in the ChefoTrack Owner portal](/docs-assets/portal/settings-company.webp "Settings → Company — shown with an example company")

## Step by step: edit the profile

1. Open **Settings → Company profile**.
2. Change any of the fields described below.
3. Click **Save changes** at the bottom of the section (it shows *Unsaved changes* while you have edits). To undo them, click **Discard**.
4. You see *Company profile saved*.

## Step by step: upload a logo

1. Open **Settings → Company profile**.
2. Next to **Logo**, click **Upload logo**.
3. Pick an image file (PNG, JPEG or WebP, up to **3 MB**).
4. You see *Logo updated*. The new logo appears in the sidebar at once.

ChefoTrack stores the logo scaled to fit within 600 × 600 pixels. A square or wide logo on a white or transparent background looks best. Before a logo is uploaded, the portal shows a circle with your company's initials.

## Fields explained

| Field | What to enter | Required | Notes |
|---|---|---|---|
| Company code | — | — | Shown under the section title, read-only. See [Company code](/docs/getting-started/company-code). |
| Registered e-mail | — | — | Shown under the section title, read-only. It is the e-mail used at registration. |
| Company name | Your trading name, e.g. Kalinga Cool Services | Yes | 2–120 characters |
| Phone | Company phone, e.g. 0674 2541234 | No | Up to 20 characters. At registration it is set to the owner's mobile. |
| Industry | Type of work, e.g. Service & repair | No | Up to 80 characters, free text |
| Time zone | Pick from the list | Yes | Asia/Kolkata for India. *Changing it shifts how future days are counted.* |
| Address | Building, street, area | No | Up to 240 characters |
| City | e.g. Bhubaneswar | No | Up to 80 characters |
| State | e.g. Odisha | No | Up to 80 characters |
| PIN | e.g. 751024 | No | Up to 12 characters |

The **Time zone** list offers Asia/Kolkata, Asia/Dubai, Asia/Singapore, Asia/Dhaka, Asia/Kathmandu, Asia/Colombo, Europe/London, Europe/Berlin, America/New_York, America/Los_Angeles, Australia/Sydney and UTC.

## Example

Kalinga Cool Services registered with only a name. The owner later fills in: Phone `0674 2541234`, Industry `AC service & repair`, Address `Plot 112, Saheed Nagar`, City `Bhubaneswar`, State `Odisha`, PIN `751007`, Time zone `Asia/Kolkata`, and uploads `kalinga-logo.png` (180 KB).

## What happens next

- Saved changes apply to everyone in the portal straight away.
- Every change is recorded in the **Audit log** with who made it.
- ChefoTrack's monthly bills to you copy the "Bill to" details when they are made. To change what is printed on them, use **Billing details** on the **Billing** page (see [Billing page, bills and payment](/docs/subscription/billing-page-and-invoices)).

## Common mistakes

- Changing the time zone without need. It changes where future days begin and end, which affects late marks, reports and billing days.
- Uploading a PDF or SVG as the logo. Only PNG, JPEG or WebP is accepted (*Only PNG, JPEG or WebP images are accepted.*).
- Expecting to change the registered e-mail here. It cannot be changed from the portal; contact ChefoTech support.

## Troubleshooting

| Message | What to do |
|---|---|
| *Only PNG, JPEG or WebP images are accepted.* | Save the logo as PNG or JPG and try again. |
| Upload fails for a large file | Make the image smaller than 3 MB. |
| *Image uploads are not configured on this server.* | Contact ChefoTech support. |
| Boxes are greyed out | You do not have *Change company settings*. Ask the owner. |

## Frequently asked questions

### Can I change the company code or registered e-mail?

Not from the portal. Contact ChefoTech support at +91 99381 79834 or chefoindia25@gmail.com.

### Where do I set GSTIN, PAN and bank details for my own invoices to customers?

Those belong to Quotation & Billing and are set under **Sidebar → Business → Billing settings**, not on the company profile. To have your GSTIN printed on ChefoTrack's own monthly bills to you, enter it in **GSTIN (optional)** under **Billing details** on the **Billing** page.

### Is there a separate "organisation preferences" page?

No. Company-wide preferences are spread across the **Settings** tabs: **Company profile** (time zone), **Shifts**, **Holidays**, **Modules & features**, **Attendance rules**, **Tracking**, **Notifications**, **Role permissions** and **Data retention**. There is no setting for date format, language or currency.
