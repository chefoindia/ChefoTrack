---
id: tasks-review-approve-send-back
title: "Review, approve or send back a task"
slug: tasks/review-tasks
category: tasks
order: 40
description: "How to check submitted proof, approve a task or send it back with a note, and how to cancel, reopen or delete a task. Also where the task's history is kept."
audience: [owner, admin, supervisor]
module: tasks
permissions: []
status: available
keywords: [approve task, review task, send back, rework, reject task, redo, cancel task, reopen task, delete task, task history, proof photos, check proof, complete task, mark task done, task audit]
related: [tasks/understanding-tasks, tasks/create-and-assign-tasks, tasks/submit-task-proof, tasks/task-settings]
reviewed: 2026-12-27
---

When an employee submits a task, it waits for you on the Tasks page. This guide shows how to check the proof and decide, and how to cancel, reopen or delete tasks.

## What it does

The task detail panel shows everything about a task: who it is for, the deadline, your description and files, and every submission with its photos, the time and place each photo was taken, the note and answers. From there you **Approve** the task (it becomes **Completed**) or **Send back** it with a note (it becomes **Sent back** and the employee must submit again).

## Who can use it

The company owner, admins and supervisors (supervisors only for their own team). Only the owner and admins can **Delete** a task.

## Before you start

The review step exists only when **I approve submitted tasks** is on in Settings → Tasks (it is on by default). When it is off, a submission completes the task immediately and there is nothing to approve.

## Where to find it

**Sidebar → Overview → Tasks**, then click the **Waiting your review** card or the **Review** filter. Tasks waiting for review are tinted in the list. Click a task to open its detail panel.

<!-- screenshot: /tasks?status=submitted | Task detail panel with proof photos and the Approve and Send back buttons -->
![Screenshot of the Tasks waiting for review page in the ChefoTrack Owner portal](/docs-assets/portal/tasks-submitted.webp "Tasks waiting for review — shown with an example company")

## Step by step: approve

1. Open the task. Under **Proof** the latest submission is at the top with the badge **Waiting your review**.
2. Click a photo to open it large. Use the arrows to move between photos. Under each photo you see "Taken with the camera" with the date and time, **Where it was taken** (opens Google Maps, with the accuracy in metres) and **Full size**.
3. Read the employee's note and answers. The address where the proof was taken is shown under the photos when the phone sent a location.
4. Click **Approve**. In the **Approve this task?** window you can add a **Note to the employee (optional)**, for example "Good work."
5. Click **Approve**. The message "Task approved. The employee was told." appears.

## Step by step: send back

1. Open the task and click **Send back**.
2. In **What should be fixed?** write the reason, at least 3 characters, for example "The price tags are not readable; take the photo closer."
3. Click **Send back**. The message "Sent back to the employee with your note." appears.

The task becomes **Sent back** (shown as **Redo** in the app). The employee is notified with your note and submits again. Each new submission is added on top; earlier ones stay below with their decision.

## Cancel, reopen and delete

| Action | When the button appears | What happens |
|---|---|---|
| **Cancel task** | To do or Sent back | Asks for an optional **Reason**. The task becomes **Cancelled**, disappears from the employee's app and they are told "Task cancelled: …". |
| **Reopen** | Completed or Cancelled | The task goes back to **To do** (no submissions yet) or **Sent back** (if it had submissions). The employee is told "Task reopened: … This task is open again." Use it if you approved by mistake. |
| **Delete** | Owner and admins only; for a task with no submissions, or a cancelled task | Removes the task for good. This cannot be undone. A task with proof that is not cancelled cannot be deleted: cancel it first. |
| **Edit** | To do or Sent back | See [Create and assign tasks](/docs/tasks/create-and-assign-tasks). |

A task waiting for review cannot be edited or cancelled. Approve it or send it back first.

## Task history

There is no separate history screen. The history of a task is kept in three places:

- The task detail panel: **Assigned by** name and date, **Last submitted**, **Completed** date, the cancellation date and reason, and every submission with its decision, reviewer name, time and note.
- The employee's app: **Your submissions** with the same decisions and replies.
- **Sidebar → Company → Audit log** (owner and admins): an entry for each creation, edit, submission, approval, send-back, cancellation, reopening and deletion.

## Example

Ramesh submits **T-0042 "Termite treatment at Patia flat"** with two photos at 3:40 pm. Sunita opens it and sees one photo is blurred. Sunita clicks **Send back** and writes "Photo 2 is blurred. Retake the photo of the drilled holes near the kitchen." Ramesh gets "Task sent back: Termite treatment at Patia flat — Please redo and submit again". Ramesh resubmits at 4:15 pm. The detail panel now shows two submissions: the new one **Waiting your review**, the older one **Sent back** with Sunita's note. Sunita clicks **Approve**, and the task is **Completed** with today's date.

## What happens next

- **Approved**: status **Completed**, the completion time is recorded, the employee gets "Task approved: …" with your note or "Well done. Your proof was accepted."
- **Sent back**: status **Sent back**; the deadline does not change. If the deadline has passed, the task shows as **Overdue** again, and if late submission is not allowed the employee cannot resubmit until you extend the deadline with **Edit**.

## Common mistakes

- Sending back without a clear instruction. The note is the only thing the employee sees about what to fix.
- Trying to delete a task that has proof. Cancel it instead; the proof stays on record.
- Expecting the employee to receive approval notes when **I approve submitted tasks** is off. With approval off, submissions complete automatically and there is no review note.

## Frequently asked questions

### Can I approve only some of the photos?

No. The decision is for the whole submission.

### Who receives the "submitted" alert?

The owner always; admins if the admin role has the `notifications.view` permission (on by default); the employee's supervisors if the supervisor role has it (on by default). The **Task submitted** rule under Settings → Notifications decides in-app and e-mail (in-app is on and e-mail off by default).

### Is there a time limit for reviewing?

No. A task waits for review until someone decides.
