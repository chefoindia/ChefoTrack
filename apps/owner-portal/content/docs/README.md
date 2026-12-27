# Writing ChefoTrack documentation

Every article in the ChefoTrack Documentation Centre (https://track.chefo.in/docs) is one
Markdown file in this folder, at `content/docs/<category>/<name>.md`. The public site, the
search index, `sitemap.xml`, `llms.txt`, `llms-full.txt` and the JSON indexes are all built
from these files (plus any article a ChefoTech admin published from the docs editor, which
wins over the file with the same `id`). So writing a file here is publishing it.

## The one rule

**Document only what the code does today.** Read the page, the API route and the model
before you write. If a setting, button or field is not in the code, it is not in the docs.
Something that is planned gets `status: planned` and says so in its first line. Never
describe a planned feature as available.

## Front matter

Every file starts with front matter. Use only these keys. Strings that contain a colon,
quote or `#` must be in double quotes; lists are always inline `[a, b, c]`.

```yaml
---
id: attendance-check-in-out          # stable, unique, never changes (used by links, feedback, versions)
title: "Check in and check out"
slug: attendance/check-in-check-out  # the URL: /docs/<slug>. <category>/<kebab-name>
category: attendance                 # one of the category keys below
order: 20                            # position inside the category (10, 20, 30 …)
description: "How employees start and end their working day in the ChefoTrack Field app, and what the portal records."
audience: [owner, admin, supervisor, employee]   # owner, admin, supervisor, manager, accountant, employee
module: attendance                   # the module it belongs to (same key as the category, mostly)
permissions: [attendance.view]       # real permission keys from packages/shared-types, or []
status: available                    # available | in_development | planned
keywords: [punch in, mark attendance, start day, clock in]   # other words people search with, incl. common misspellings
related: [attendance/corrections, location/live-tracking]     # slugs of related articles
reviewed: 2026-12-27                 # the date the content was checked against the code
---
```

## Categories

| key | title |
|---|---|
| getting-started | Getting started |
| field-app | ChefoTrack Field (Android app) |
| company | Company & organization |
| employees | Employees |
| users-roles | Team, roles & permissions |
| attendance | Attendance & breaks |
| shifts | Shifts, working days & holidays |
| location | Live location tracking |
| zones | Work zones & geofencing |
| leaves | Leave management |
| tasks | Tasks |
| sops | SOPs |
| reports | Reports & analytics |
| customers | Customers |
| quotations | Quotations |
| work-orders | Work orders |
| invoices | Invoices & credit notes |
| payments | Payments, receipts & refunds |
| pdf-templates | Document designs (PDF templates) |
| modules | Modules |
| settings | Settings & administration |
| subscription | ChefoTrack plan & billing |
| security-privacy | Account security & privacy |
| troubleshooting | Troubleshooting |
| faq | Frequently asked questions |

## Body: a feature or how-to article

Start with one or two plain sentences (no heading) saying what the article helps with. Then
use these `##` headings, in this order, leaving out any that would be empty or padded:

1. `## What it does`
2. `## Why use it`
3. `## Who can use it` — roles in plain words, and the permission behind it (for example
   "Needs the *Manage employees* permission (`employees.manage`)").
4. `## Before you start` — prerequisites (module switched on, an employee added, …).
5. `## Where to find it` — the exact path: **Sidebar → Business → Quotations → New quotation**.
   Use the real labels from the code (nav items in `components/shell/nav.ts`, page titles, button text).
6. `## When to use it` — optional.
7. `## Step by step` — a numbered list. One action per step. Bold the exact button or field label.
8. `## Fields explained` — a table: `| Field | What to enter | Required | Notes |`.
9. `## Example` — a realistic Indian service-business example with real numbers (₹, GST).
10. `## What happens next` — the result: what the user sees, who is notified, what is recorded.
11. `## Common mistakes`
12. `## Troubleshooting` — short; link to the full troubleshooting article if there is one.
13. `## Frequently asked questions` — each question a `###` heading ending in `?`, answer below.

Related articles come from `related:` in the front matter; do not add a "Related" section.

## Body: a troubleshooting article (category `troubleshooting`)

1. `## Problem` 2. `## Possible causes` 3. `## How to identify the issue`
4. `## How to fix it` (numbered) 5. `## Expected result` 6. `## When to contact support`

Support is ChefoTech: phone/WhatsApp **+91 99381 79834**, second number +91 97777 05759,
e-mail **chefoindia25@gmail.com**. Never invent other contact details.

## Markdown you can use

- GitHub-style tables, lists, **bold**, `code`, links.
- Links to other articles: `[Add an employee](/docs/employees/add-employee)` (always `/docs/<slug>`,
  optionally `#heading-anchor`). Anchors are the heading text in lower case, spaces as `-`.
- Callouts:
  ```
  > [!NOTE]
  > Text.
  ```
  Kinds: `NOTE`, `TIP`, `IMPORTANT`, `WARNING`.
- Screenshots are taken from the real app afterwards. Where one would help, leave a marker
  comment on its own line — it is invisible on the site until a real image replaces it:
  `<!-- screenshot: /employees | Employees list with the Add employee button highlighted -->
![Screenshot of the Employees page in the ChefoTrack Owner portal](/docs-assets/portal/employees.webp "Employees — shown with an example company")`
  (the portal route, a bar, what the picture should show). Never link an image that does not exist.
- Videos (only real recordings): uploaded from the docs editor, or kept in the repo under
  `public/docs-assets/video/` (the portal clips there are screen recordings of a made-up demo company):
  ```video
  src: /docs-assets/video/file.mp4, https://…/file.mp4 or a YouTube link
  title: How to add an employee
  duration: 1:40
  captions: /docs-assets/video/file.vtt
  poster: /docs-assets/video/file.webp
  transcript: One paragraph per step…
  ```
- A diagram of a workflow, as a fenced `flow` block, one step per line (rendered as boxes and arrows):
  ```flow
  Quotation (draft) -> Sent -> Approved by customer -> Work order -> Completed -> Invoice -> Paid
  ```

## Style

- Plain words for non-technical owners and field staff. Short sentences. Second person ("you").
- Indian context: ₹, GST (CGST/SGST/IGST), Indian phone numbers, Indian place names.
- Use the exact labels the user sees in the app, in **bold**.
- Numbers: show the arithmetic in examples (for example `₹850 × 24 = ₹20,400`).
- No marketing language, no filler, no "simply", no emojis.
