---
id: sops-create
title: "Create, publish and manage SOPs"
slug: sops/create-sops
category: sops
order: 10
description: "How to write a standard operating procedure in ChefoTrack, attach files, choose which departments see it, publish it, update it as a new version, archive it or delete a draft."
audience: [owner, admin, supervisor]
module: sops
permissions: []
status: available
keywords: [sop, sops, standard operating procedure, company policy, procedure, new sop, publish sop, sop attachment, sop pdf, sop version, archive sop, delete sop, sop departments, sop category, rules for staff, policy document]
related: [sops/sop-acknowledgements]
reviewed: 2026-12-27
---

SOPs are your company's written procedures and policies: safety rules, cash handling, opening and closing, customer etiquette. You write them in the owner portal; employees read them in ChefoTrack Field and, if you ask, confirm they have read them.

## What it does

- You write the SOP as plain text and can attach up to 10 files (PDF, Word, photos).
- You choose who it is for: **All employees**, or one or more departments.
- You save it as a **Draft** while you work on it, then **Publish** it. Publishing notifies every employee it is addressed to.
- If **Employees must acknowledge** is on, each employee taps **I have read and understood this** in the app, and you see who has and who has not.
- Changing the title or text of a published SOP makes a new version, and everyone is asked to acknowledge again.
- When it is no longer needed, you **Archive** it. Employees stop seeing it; the record and acknowledgements stay.

```flow
Draft -> Published -> Archived
Archived -> Published
```

## Why use it

A written procedure that every employee has confirmed reading is easier to train on, and you have a dated record of who acknowledged which version.

## Who can use it

| Role | What they can do |
|---|---|
| Company owner, Admin | Create, edit, publish, archive, delete drafts, add and remove attachments. |
| Supervisor | Read published and archived SOPs and see who acknowledged. Supervisors never see drafts and cannot change anything. |
| Accountant, Manager | No access. |
| Employee | Reads published SOPs addressed to them in ChefoTrack Field. |

SOP access depends on the role, not on a permission key.

## Before you start

- SOPs are on by default. They are controlled by **Settings → Modules & features → Employee app features → SOPs** ("Employees can open and follow your SOPs on their phone. Off: the SOPs page is hidden too.").
- To address an SOP to departments, create the departments first in **Settings → Departments & designations**, and put employees in them.

## Where to find it

**Sidebar → Company → SOPs**. Owners and admins see **New SOP** at the top right.

<!-- screenshot: /sops | SOPs list with status filter, category filter and the Acknowledged progress column -->
![Screenshot of the SOPs page in the ChefoTrack Owner portal](/docs-assets/portal/sops.webp "SOPs — shown with an example company")

## Step by step: write and publish

1. Click **New SOP**.
2. Type a **Title**, for example "Handling customer cash".
3. Type a **Category**, or pick one used before from the suggestions. Leave it empty for "General".
4. Write the **Procedure**. It is plain text; line breaks are kept. A counter shows the length (maximum 20,000 characters).
5. Leave **All employees** on, or turn it off and choose **Departments**.
6. Leave **Employees must acknowledge** on if each employee must confirm, or turn it off for information only.
7. Click **Save draft** to keep working later, or **Publish** to send it now.

<!-- screenshot: /sops/new | New SOP form with Title, Category, Procedure, All employees and Employees must acknowledge -->

### To attach files

Attachments are added on the SOP's own page, after it has been saved once.

1. Click **Save draft**. The SOP page opens.
2. In **Attachments**, click **Upload file** and choose a PDF, JPG, PNG or Word (.docx) file up to 10 MB. Repeat for up to 10 files.
3. Click **Publish** at the top. The **Publish this SOP?** window says who will receive it; click **Publish**.

An SOP needs some text or at least one attachment before it can be published ("Write the SOP or attach a file before publishing.").

## Fields explained

| Field | What to enter | Required | Notes |
|---|---|---|---|
| **Title** | Name of the procedure | Yes | 3 to 160 characters. |
| **Category** | A group such as Safety, HR policy, Cash | No | Up to 60 characters. Empty means "General". Categories are used for the filter on the SOPs page. |
| **Procedure** | The full text | Yes, or an attachment, to publish | Plain text, up to 20,000 characters. No bold, headings or images inside the text. |
| **All employees** | On or off | — | Off: choose at least one department. |
| **Departments** | One or more departments | When **All employees** is off | Only employees in those departments see it. |
| **Employees must acknowledge** | On or off | — | Default on. |
| Attachments | PDF, JPG, PNG or .docx | No | Up to 10 files, 10 MB each. |

## Example

Odisha Fresh Mart, a grocery chain in Bhubaneswar, writes "Cash counter closing procedure", category "Cash", with seven numbered steps ("1. Count cash in front of the CCTV camera. 2. Fill the closing sheet …"). It attaches the closing sheet as a PDF, turns off **All employees**, chooses the departments **Billing** and **Store managers**, and publishes. The 14 employees in those departments get "New SOP: Cash counter closing procedure — Please read it and confirm in ChefoTrack Field." The SOP page shows **Acknowledged 0 / 14**.

## Update a published SOP

1. Open the SOP and click **Edit**. A yellow note warns: "This SOP is published. Changing its title or text makes it a new version (v2), and everyone it is addressed to will be asked to acknowledge it again."
2. Make the change and click **Save changes**.

If you changed the **Title** or **Procedure**, the version goes up by one (v1 → v2), the published date is updated, employees get "SOP updated: …", and the acknowledgement count starts again from zero for the new version. Changing only the category, departments or the acknowledgement switch keeps the same version and sends no notification. Adding or removing attachments does not change the version either.

## Archive, publish again, delete

| Action | When | What happens |
|---|---|---|
| **Archive** | Published SOP | "Employees will no longer see it in the app. Acknowledgements are kept, and you can publish it again later." No notification is sent. |
| **Publish** (again) | Archived SOP | It is visible again and employees are told "SOP updated: …". The version stays the same, so earlier acknowledgements of that version still count. |
| **Delete** | Draft only | Removes the draft for good. A published or archived SOP cannot be deleted: "Only drafts can be deleted. Archive a published SOP instead." |

An archived SOP cannot be edited. Publish it again first.

## The SOPs list

| Column | Meaning |
|---|---|
| **Title** | Click to open. |
| **Category** | "General" if empty. |
| **Status** | **Draft**, **Published** or **Archived**. |
| **Version** | v1, v2 … |
| **Acknowledged** | Employees who acknowledged the current version / employees it is addressed to, with a bar. "Not required" when acknowledgement is off; "—" for drafts. |
| **Updated** | How long ago it was last changed. |

Filter by status (**Draft**, **Published**, **Archived**, **All**), search the title or text, or choose a category.

## Common mistakes

- **Looking for the attach button on the New SOP form.** Save a draft first; attachments are on the SOP's page.
- **Fixing a typo in a published SOP.** Any change to the title or text creates a new version and asks everyone to acknowledge again. Correct mistakes before publishing.
- **Addressing an SOP to a department with no employees.** The SOP page shows "No employees are in this SOP's audience yet."
- **Uploading a .doc or WebP file from the portal.** The portal accepts PDF, JPG, PNG and .docx only.

## Troubleshooting

| Message | What to do |
|---|---|
| "Pick at least one department, or address the SOP to all employees." | Choose a department, or turn on **All employees**. |
| "That file is too large" | Attachments can be up to 10 MB. Compress the PDF. |
| "File uploads aren't set up yet" | Contact ChefoTech support. |
| "A SOP can have at most 10 attachments." | Remove one first. |
| "Archived SOPs cannot be edited." | Publish it again, then edit. |

## Frequently asked questions

### Can I format the text with headings, bold or tables?

No. The procedure is plain text. Use numbered lines and blank lines, or attach a formatted PDF.

### Can I assign an SOP to one person?

No. SOPs go to all employees or to whole departments.

### Do employees get reminders to acknowledge?

No. They are notified when the SOP is published or updated. Check the **Pending** list on the SOP page and follow up yourself.
