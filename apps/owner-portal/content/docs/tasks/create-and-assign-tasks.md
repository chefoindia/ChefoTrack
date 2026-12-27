---
id: tasks-create-and-assign
title: "Create and assign tasks"
slug: tasks/create-and-assign-tasks
category: tasks
order: 20
description: "How to give a task to one or more employees in the owner portal: name, description, deadline, priority, key points, files and your own fields; and how to edit or reassign it."
audience: [owner, admin, supervisor]
module: tasks
permissions: []
status: available
keywords: [assign task, new task, create task, give work, deadline, due date, priority, urgent, key points, attachments, task files, reassign task, edit task, change deadline, extend deadline, assign to multiple employees]
related: [tasks/understanding-tasks, tasks/task-settings, tasks/submit-task-proof, tasks/review-tasks, troubleshooting/task-not-visible-to-employee]
reviewed: 2026-12-27
---

This guide shows how to give work to your team with the **Assign task** button, and how to change a task after you have sent it.

## What it does

The **Assign a task** form creates a task for each employee you choose. Each employee is told at once on their phone and sees the task in ChefoTrack Field with your description, key points and files. The proof they must send (how many photos, note, extra questions) and whether you must approve it are taken from **Settings → Tasks** at the moment you create the task, and stay with that task even if you change the settings later.

## Who can use it

The company owner, admins and supervisors. A supervisor can only choose employees assigned to them; anyone else is refused with "This employee is not assigned to you."

## Before you start

- Tasks must be switched on: **Settings → Modules & features → Employee app features → Tasks**. While they are off, the **Assign task** button is disabled and a yellow note says "Tasks are turned off, so employees do not see them in the app."
- The employee must be *Active* or *Invited*. Suspended or inactive employees are not offered.
- Decide your rules first in [Task settings](/docs/tasks/task-settings): whether a deadline is required, whether priority, key points and files are used, and what proof is needed.

## Where to find it

**Sidebar → Overview → Tasks → Assign task** (top right). If there are no tasks in progress, the empty list also shows an **Assign task** button.

## Step by step

1. Open **Tasks** and click **Assign task**. The **Assign a task** window opens.
2. Type a **Task name**, for example "Install water purifier at Saheed Nagar".
3. In **Description**, write what should be done, where, and anything the employee should know.
4. In **Assign to**, choose one or more employees. Choosing more than one gives each person their own copy.
5. Set the **Deadline**: pick the date and the time. The time starts at 18:00 and is in your company's time zone, shown under the field. If deadlines are optional in your settings, you can click **Clear** to remove it.
6. If **Priority** is shown, choose **Low**, **Normal**, **High** or **Urgent**.
7. If **Key points** is shown, click **Add a point** for each instruction you want as a bullet point.
8. Fill in any of your own fields (for example **Customer name** or **Site address**) that your company added in Settings → Tasks. Fields marked with a star are required.
9. If **Documents & photos** is shown, click **Upload files** to attach drawings, quotations or photos.
10. Read the blue box **To finish, the employee submits proof**. It tells you what the employee will have to send and whether you will review it.
11. Click **Create task** (or **Create 3 tasks** if you chose three people).

<!-- screenshot: /tasks?new=1 | The Assign a task window filled in, with the Create task button highlighted -->
![Screenshot of the New task page in the ChefoTrack Owner portal](/docs-assets/portal/new-task.webp "New task — shown with an example company")

The button stays disabled, with a hint next to it, until the name has at least 3 characters, someone is chosen, a deadline is set (when required) and required fields are filled.

## Fields explained

| Field | What to enter | Required | Notes |
|---|---|---|---|
| **Task name** | A short title | Yes | 3 to 140 characters. |
| **Description** | What to do and where | No | Up to 8,000 characters. Line breaks are kept. |
| **Assign to** | One or more employees | Yes | Up to 50 people at once; one task per person. When editing, only one person. |
| **Deadline** | Date and time | Only if **Deadline is required** is on (default: on) | Company time zone. Cannot be in the past. |
| **Priority** | Low, Normal, High or Urgent | No | Shown only if **Priority** is on in settings. Default Normal. |
| **Key points** | Short instructions | No | Up to 30 points of 300 characters each. Shown only if **Key points** is on. |
| Your own fields | Whatever your business needs | As you set them | Types: Short text, Long text, Number, Date, Choice list, Yes / No. |
| **Documents & photos** | Files for the employee | No | Up to 10 files, 15 MB each. PDF, Word, Excel, PowerPoint, text, CSV or photos (JPEG, PNG, WebP, HEIC). Shown only if **Documents and photos** is on. |

## Example

Bhubaneswar Aqua Services needs two technicians to service purifiers. The owner opens **Assign task**:

- **Task name**: "Quarterly service – Kalinga Hospital, Block B"
- **Description**: "Service all 6 RO units on the 2nd floor. Meet Mr. Pradhan at reception."
- **Assign to**: Ramesh Behera, Anil Sahoo
- **Deadline**: 30 Dec, 17:00
- **Priority**: High
- **Key points**: "Replace sediment filter", "Check TDS before and after", "Take photo of each unit label"
- **Customer phone** (own field): 90000 23456

The owner clicks **Create 2 tasks**. The message "2 tasks created and sent to the employees." appears, and two tasks, T-0051 and T-0052, are created, one for each technician.

## What happens next

- Each employee gets a notification: "New task: Quarterly service – Kalinga Hospital, Block B — Due 30 Dec, 5:00 pm. Open ChefoTrack to see the details."
- The task appears in the list as **To do** with **Not opened yet** under the employee's name. When the employee opens it in the app, this changes to **Opened** (and **Seen … ago** in the task detail).
- A reminder goes to the employee before the deadline (60 minutes by default). See [Notifications and reminders](/docs/tasks/task-notifications-and-reminders).
- The creation is recorded in the **Audit log**.

## Edit, reassign or extend a task

You can change a task only while it is **To do** or **Sent back**. Once it is waiting for review or finished, it is locked ("Only tasks that are not yet submitted or finished can be edited").

1. Click the task in the list. The task detail opens on the right.
2. Click **Edit**. The **Edit T-00xx** window opens with the same fields.
3. Change what you need, for example a new **Deadline**, or another person in **Assign to**.
4. Click **Save changes**. The message "Task updated. The employee was told." appears.

- **Extending a deadline**: set a new date and time. The reminder and the overdue alert are reset, so they are sent again for the new deadline. A deadline that has already passed can be kept unchanged while you edit other fields, but a new deadline cannot be in the past.
- **Reassigning**: choose another employee. The new employee gets "New task: …", and the previous employee gets "Task moved: … This task was given to someone else. You do not need to do it."
- Proof rules are not changed by editing. They stay as they were when the task was created.

## Tasks sent from a work order

If you use Quotation & Billing, a work order's **Send** button creates one task per team member, titled with the work order number. Those tasks use your proof settings but no extra submit fields, and have Normal priority. They are reviewed on the Tasks page like any other task.

## Common mistakes

- **Choosing a time in the past for today.** The date picker allows today, but a time already gone is refused with "The deadline is in the past."
- **Expecting one shared task for a team.** Several people means several separate tasks. Each person must submit their own proof.
- **Changing Settings → Tasks and expecting old tasks to change.** Proof rules are copied when a task is created. Only new tasks use the new settings.
- **Pasting a link to a file.** Attachments must be uploaded with **Upload files**; links typed by hand are refused ("Attach files by uploading them here.").

## Troubleshooting

| Message | What to do |
|---|---|
| "Set a deadline for the task." | Pick a date, or turn off **Deadline is required** in Settings → Tasks. |
| "One of the chosen employees is not active in your company." | The employee was suspended or made inactive. Reactivate them or choose someone else. |
| "This employee is not assigned to you." | You are a supervisor and that employee is not in your team. Ask the owner to make you their supervisor. |
| "A task can have at most 10 files." | Remove a file first. |
| "File uploads are not configured on this server." | Contact ChefoTech support. |

If the employee says they cannot see the task, see [Task is not assigned or employee cannot see the task](/docs/troubleshooting/task-not-visible-to-employee).

## Frequently asked questions

### Can I schedule a task to repeat every day?

No. Recurring tasks are not available. Create a new task each time.

### Can I set a start date?

No. A task has only a deadline. It is visible to the employee as soon as you create it.

### Is there a limit on tasks?

No limit on the number of tasks. The employee's app lists their most recent 300 tasks.
