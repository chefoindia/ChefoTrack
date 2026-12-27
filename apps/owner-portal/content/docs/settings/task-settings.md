---
id: settings-tasks
title: "Task settings"
slug: settings/task-settings
category: settings
order: 70
description: "A summary of Settings → Tasks: what the task form asks for, the proof employees submit, review by the owner, and deadline reminders."
audience: [owner, admin]
module: settings
permissions: [settings.manage]
status: available
keywords: [task settings, task form, proof photos, camera only, task approval, deadline reminder, custom task fields, task priority, late submission]
related: [tasks/task-settings, settings/modules-and-features, settings/overview]
reviewed: 2026-12-27
---

**Settings → Tasks** decides how tasks work in your company: what you fill in when giving a task, and what the employee hands in to finish it. For the full guide see [Task settings: form, proof and review rules](/docs/tasks/task-settings).

> [!NOTE]
> Tasks are off by default. If they are off you see *Tasks are turned off under Settings → Features. These settings apply once you turn them on.* Turn them on under **Settings → Modules & features → Tasks**.

## Who can use it

Everyone in the portal can read it. Saving needs *Change company settings* (`settings.manage`), the owner by default.

## Where to find it

**Sidebar → Company → Settings → Tasks**

## What you can set

### Assigning a task

Name, description and who does it are always on the form. You choose:

| Setting | Default | Meaning |
|---|---|---|
| Deadline is required | On | Off: a deadline is optional |
| Priority | On | Low, normal, high or urgent |
| Key points | On | A short checklist the employee sees as bullet points |
| Documents and photos | On | Attach files to a task (PDF, Word, Excel, photos…) |
| Deadline reminder | 60 min | The phone gets a reminder this long before the deadline; 0 turns it off (0–1440) |
| Your own fields on the task form | None | Up to 20 of your own fields (Short text, Long text, Number, Date, Choice list, Yes / No), each optionally required, with help text |

### Submitting proof

| Setting | Default | Meaning |
|---|---|---|
| Photos needed, at least | 1 | 0 lets the employee submit without photos (0–10) |
| Photos allowed, at most | 5 | 1–10; cannot be less than the minimum |
| Camera only | On | Photos must be taken with the phone camera inside the app; gallery and files are not offered |
| Written note | Optional | Optional, Required or Not asked |
| Allow submitting after the deadline | On | Late submissions are marked "After deadline" |
| Your own fields when submitting | None | Up to 20 fields the employee fills in, for example an amount collected or a reading |

### Review

| Setting | Default | Meaning |
|---|---|---|
| I approve submitted tasks | On | A submitted task waits for you (or an admin or the supervisor) to approve it or send it back. Off: submitting completes the task |

A choice-list field needs at least two options. Click **Save changes**; you see *Task settings saved — new tasks use them*. Proof changes apply to tasks created after you save.

## Example

An Angul solar-panel installer adds a submit field **Meter reading** (Number, required) and sets **Photos needed, at least** to 3, so every installation comes back with three fresh photos and the reading.
