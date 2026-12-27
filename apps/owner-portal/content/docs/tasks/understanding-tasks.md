---
id: tasks-understanding-tasks
title: "Understanding tasks"
slug: tasks/understanding-tasks
category: tasks
order: 10
description: "What a ChefoTrack task is, how it moves from To do to Completed, what each status means, and who can do what."
audience: [owner, admin, supervisor, employee]
module: tasks
permissions: []
status: available
keywords: [task, tasks, work assignment, job, assign work, photo proof, task status, task lifecycle, to do, waiting review, sent back, completed, cancelled, overdue, priority, taks, tsk]
related: [tasks/create-and-assign-tasks, tasks/submit-task-proof, tasks/review-tasks, tasks/task-settings, tasks/task-notifications-and-reminders]
reviewed: 2026-12-27
---

A task is a piece of work you give to one employee, with a deadline. The employee sees it in the ChefoTrack Field app, does the work and sends photo proof. You then approve it or send it back. This article explains the whole flow and every status.

## What it does

- You (or an admin or supervisor) create a task in the owner portal and choose who should do it.
- The employee gets a phone notification and the task appears in ChefoTrack Field.
- The employee opens it, does the work, and taps **Submit task** to send proof: photos taken with the phone camera, plus a note and any extra answers your company asks for.
- You see the proof in the portal and choose **Approve** or **Send back**. A task sent back goes to the employee again with your note.
- Every task gets a running number per company, shown as **T-0001**, **T-0002** and so on.

```flow
To do -> Waiting review -> Completed
Waiting review -> Sent back -> Waiting review
```

## Why use it

- Work given on WhatsApp or by phone is easy to forget and hard to check. A task has a deadline, a reminder and a record.
- Proof photos are taken with the camera at the time of the work, with the time and (if location is on) the place, so you can see the job was really done.
- Everything is kept: each submission, each decision and each note.

## Who can use it

| Who | What they can do |
|---|---|
| Company owner | Everything: create, edit, review, cancel, reopen and delete tasks; change Settings → Tasks. |
| Admin | Same as the owner for tasks. Changing Settings → Tasks needs the *Change company settings* permission (`settings.manage`). |
| Supervisor | Create, edit, review, cancel and reopen tasks, but only for the employees assigned to them (employees whose supervisor they are, or who work in a zone they supervise). Supervisors cannot delete tasks. |
| Accountant, Manager | No access to the Tasks page. |
| Employee | Sees only their own tasks in ChefoTrack Field and submits proof. |

Tasks are not controlled by a permission key. Access depends on the role.

## Before you start

- Tasks are **off** for a new company. Turn them on under **Settings → Modules & features → Employee app features → Tasks**. Until then the **Tasks** item is hidden from the sidebar, the **Assign task** button is disabled and employees do not see tasks in the app.
- Add your employees first. A task can only go to an employee whose status is *Active* or *Invited*.

## Where to find it

- Owner portal: **Sidebar → Overview → Tasks**.
- ChefoTrack Field: the **Tasks** tab at the bottom of the app, and the **Your tasks** card on the **Today** screen.

<!-- screenshot: /tasks | Tasks page with the five summary cards and the task list -->
![Screenshot of the Tasks page in the ChefoTrack Owner portal](/docs-assets/portal/tasks.webp "Tasks — shown with an example company")

## Task statuses

The portal and the app use slightly different words for the same status.

| Status | Portal label | App label | What it means |
|---|---|---|---|
| open | **To do** | **To do** | Assigned, not yet submitted. The portal also shows **Not opened yet** or **Seen … ago** for this status. |
| submitted | **Waiting review** | **Submitted** | The employee sent proof. It waits for you to approve it or send it back. |
| rework | **Sent back** | **Redo** | You sent it back with a note. The employee must submit again. |
| approved | **Completed** | **Done** | You approved the proof, or the company does not ask for approval and the employee submitted. |
| cancelled | **Cancelled** | (hidden) | You cancelled it. The employee no longer sees it. |

**Overdue** is not a separate status. A task shows a red **Overdue** badge when its deadline has passed and it is still *To do* or *Sent back*. A task waiting for review is never counted as overdue.

## Priorities

If **Priority** is switched on in Settings → Tasks (it is on by default), each task has one of four priorities: **Low**, **Normal**, **High** or **Urgent**. Normal is the default and is not shown as a badge. In the app, urgent tasks show a red warning mark on the **Today** screen and **High priority** or **Low priority** as a label. Priority does not change the order of the list or the reminders; it is a label to help the employee.

## The summary cards on the Tasks page

| Card | What it counts |
|---|---|
| **In progress** | Tasks that are To do, Sent back or Waiting review. |
| **Waiting your review** | Tasks that are Waiting review. |
| **Overdue** | To do or Sent back tasks whose deadline has passed. |
| **Due today** | To do or Sent back tasks whose deadline is between now and the end of today, in company time. |
| **Completed** | Tasks that are Completed (approved), all time. |

Click a card to filter the list. Supervisors see counts for their own team only. The cards refresh every minute.

## Example

Sunita Mohanty runs a pest-control service in Bhubaneswar. At 10:00 Sunita assigns **T-0042 "Termite treatment at Patia flat"** to Ramesh Behera, deadline today 6:00 pm, priority High. Ramesh's phone shows "New task: Termite treatment at Patia flat — Due 27 Dec, 6:00 pm". At 3:40 pm Ramesh takes three photos and submits. Sunita sees **Waiting review**, checks the photos and taps **Approve**. The task becomes **Completed**, and Ramesh gets "Task approved".

## Frequently asked questions

### Can one task be given to several employees?

You can choose several employees when creating, but ChefoTrack makes a separate copy for each person, each with its own number and proof. See [Create and assign tasks](/docs/tasks/create-and-assign-tasks).

### Is there a report of completed tasks?

No. The Reports page has no task report and tasks cannot be exported. Use the **Completed** filter and the **All employees** filter on the Tasks page to see an employee's finished work.

### Do tasks have sub-tasks or checklists that must be ticked?

No. **Key points** are shown as bullet points for the employee to read; they are not ticked off.
