---
id: tasks-settings
title: "Task settings: form, proof and review rules"
slug: tasks/task-settings
category: tasks
order: 60
description: "Every option under Settings → Tasks: deadline, priority, key points, files, reminder, your own fields, proof photos, camera only, written note, late submission and approval."
audience: [owner, admin]
module: tasks
permissions: [settings.manage]
status: available
keywords: [task settings, proof settings, photos required, minimum photos, maximum photos, camera only, gallery, custom fields, task form fields, submit fields, approval, late submission, deadline reminder, require deadline, turn on tasks, enable tasks]
related: [tasks/create-and-assign-tasks, tasks/submit-task-proof, tasks/review-tasks, tasks/task-notifications-and-reminders]
reviewed: 2026-12-27
---

Every business runs tasks differently. Settings → Tasks decides what the **Assign a task** form asks for, what the employee must hand in, and whether you approve each submission.

## What it does

The page has three parts: **Assigning a task**, **Submitting proof** and **Review**. At the bottom, a summary line says in plain words what the employee will submit, for example "The employee will submit: 1–5 photos from the camera, an optional note. Then you review it."

The proof rules (photos, camera only, note, submit fields, approval, late submission) are copied onto each task when it is created. Saving new settings changes **new** tasks only; tasks already sent keep their rules. The message after saving says so: "Task settings saved — new tasks use them".

## Who can use it

Anyone who can open Settings can see this page. Changing it needs the *Change company settings* permission (`settings.manage`), which the owner always has. Without it the page is read-only.

## Before you start

Switch Tasks on: **Settings → Modules & features → Employee app features → Tasks** ("Assign work with a deadline; employees submit photo proof from their phone"). Tasks are off for new companies. You can change these settings while Tasks are off; they apply once you turn them on.

## Where to find it

**Sidebar → Company → Settings → Rules → Tasks**, or the **Task settings** button on the Tasks page (owner and admins).

<!-- screenshot: /settings?tab=tasks | Settings Tasks page with the three sections -->
![Screenshot of the Settings → Tasks page in the ChefoTrack Owner portal](/docs-assets/portal/settings-tasks.webp "Settings → Tasks — shown with an example company")

## Fields explained

### Assigning a task

The task name, description and **Assign to** are always on the form.

| Setting | What it does | Default | Allowed values |
|---|---|---|---|
| **Deadline is required** | On: every task needs a deadline. Off: a deadline is optional. | On | On / Off |
| **Priority** | Shows Low, Normal, High, Urgent on the form. Off: every new task is Normal. | On | On / Off |
| **Key points** | Lets you add a short bullet list of instructions. | On | On / Off |
| **Documents and photos** | Lets you attach files to a task (PDF, Word, Excel, photos…). | On | On / Off |
| **Deadline reminder** | The employee's phone gets a reminder this many minutes before the deadline. 0 turns it off. | 60 min | 0 to 1,440 |
| **Your own fields on the task form** | Extra inputs on the Assign a task form, shown to the employee under **More** on the task. | None | Up to 20 fields |

### Submitting proof

| Setting | What it does | Default | Allowed values |
|---|---|---|---|
| **Photos needed, at least** | Minimum number of photos. 0 lets the employee submit without photos. | 1 | 0 to 10 |
| **Photos allowed, at most** | Maximum number of photos. Must be at least the minimum. | 5 | 1 to 10 |
| **Camera only** | Photos must be taken with the phone camera inside the app, after the task was given. The gallery and files are not offered, so old or downloaded photos cannot be sent. Recommended. | On | On / Off |
| **Written note** | A few words from the employee about the work: **Optional**, **Required** (at least 3 characters) or **Not asked**. | Optional | Optional / Required / Not asked |
| **Allow submitting after the deadline** | On: late submissions are accepted and marked "After deadline". Off: after the deadline the employee must ask you to extend it. | On | On / Off |
| **Your own fields when submitting** | Extra questions the employee answers when submitting, for example an amount collected or a meter reading. | None | Up to 20 fields |

### Review

| Setting | What it does | Default |
|---|---|---|
| **I approve submitted tasks** | On: a submitted task waits for you (or an admin or the supervisor) to approve it or send it back with a note. Off: submitting completes the task. | On |

## Your own fields

Click **Add field**, or one of the suggestions shown as **+ Customer name**, **+ Site address**, **+ Customer phone**, **+ Task type** (task form) or **+ Amount collected (₹)**, **+ Customer was available**, **+ Outcome**, **+ Meter reading** (submit form).

| Part | What to enter | Notes |
|---|---|---|
| Field label | The question, for example "Meter reading" | Required, up to 60 characters. |
| Field type | **Short text**, **Long text**, **Number**, **Date**, **Choice list** or **Yes / No** | Short text up to 300 characters, long text up to 4,000. |
| **Required** | Switch on if it must be filled | Required fields block saving the task or submitting the proof. |
| Options | For **Choice list** only, separated by commas: "Done, Partly done, Could not do" | At least two options, up to 30. |
| Help text | A hint under the field | Optional, up to 120 characters. |

Use the arrows to change the order, and the bin to remove a field. You cannot save while a field has no label or a choice list has fewer than two options ("Every field needs a label, and a choice list needs at least two options.").

## Step by step

1. Open **Settings → Tasks**.
2. Change the switches and numbers you need.
3. Add your own fields if you need them.
4. Check the summary line at the bottom.
5. Click **Save changes** at the bottom of the Review section. Use **Discard** to undo unsaved changes.

## Example

A Cuttack electricity-meter reading agency wants one clear photo per meter, no old photos, a reading and an outcome:

- **Photos needed, at least**: 1; **Photos allowed, at most**: 2
- **Camera only**: On
- **Written note**: Not asked
- **Your own fields when submitting**: "Meter reading" (Number, Required), "Outcome" (Choice list: Read, Door locked, Meter damaged; Required)
- **I approve submitted tasks**: Off, because the readings are checked later in bulk

Summary line: "The employee will submit: 1–2 photos from the camera, Meter reading, Outcome. That completes the task."

## What happens next

New tasks use the saved rules. The blue box on the **Assign a task** form shows the current proof rules, with a **Change in Settings** link. The change is recorded in the Audit log.

## Common mistakes

- **Setting the minimum higher than the maximum.** Saving is blocked: "The minimum number of photos cannot be more than the maximum."
- **Expecting open tasks to follow new rules.** They keep the rules they were created with. Cancel and recreate a task if it must follow the new rules.
- **Renaming a field after tasks were answered.** Old tasks keep the label they were answered with.
- **Turning off Camera only and expecting gallery uploads.** The app still uses only the camera; turning it off only removes the check that the photo was taken after the task was given.

## Frequently asked questions

### Can different tasks have different proof rules?

Only by changing the settings between creating them. There is no per-task proof option on the form.

### Can I make employees submit a video or a signature?

No. Proof is photos, a note and your own fields only.
