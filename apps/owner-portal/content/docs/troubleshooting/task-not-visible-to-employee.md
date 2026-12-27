---
id: troubleshooting-task-not-visible
title: "Task is not assigned or employee cannot see the task"
slug: troubleshooting/task-not-visible-to-employee
category: troubleshooting
order: 60
description: "What to check when you cannot assign a task, or an employee says a task is not in ChefoTrack Field."
audience: [owner, admin, supervisor, employee]
module: tasks
permissions: []
status: available
keywords: [task not showing, employee cannot see task, tasks tab missing, task not received, assign task disabled, cannot assign task, task missing in app, no task notification]
related: [tasks/create-and-assign-tasks, tasks/submit-task-proof, tasks/task-notifications-and-reminders, settings/modules-and-features]
reviewed: 2026-12-27
---

## Problem

You cannot create a task (the **Assign task** button is greyed out, or saving fails), or the task was created but the employee says it is not in their ChefoTrack Field app.

## Possible causes

1. Tasks are switched off for the company. They are off for every new company.
2. The task went to a different employee with a similar name, or it was reassigned or cancelled.
3. The employee is suspended or inactive, or (for an invited employee) has not signed in to the app yet.
4. You are a supervisor and the employee is not in your team.
5. The employee's app has not refreshed, or phone notifications are blocked.
6. The employee is looking for the **Tasks** tab before they have ever been given a task.

## How to identify the issue

- On the Tasks page, a yellow note "Tasks are turned off, so employees do not see them in the app" means cause 1. In the app, opening a task then fails with "Tasks are turned off by your company."
- Open the task in the portal. Check **Assigned to** and the status. **Cancelled** tasks are hidden from the app.
- Under the employee's name in the list: **Not opened yet** means the task exists but the employee has not opened it; **Opened** means they have seen it.
- The message "This employee is not assigned to you." means cause 4. "One of the chosen employees is not active in your company." means cause 3.

## How to fix it

1. Turn Tasks on: **Settings → Modules & features → Employee app features → Tasks**, and save.
2. Check the employee in **Employees**: their status must be *Active* (or *Invited*, and then they must sign in to the app).
3. If the task went to the wrong person, open it, click **Edit**, change **Assign to** and **Save changes**. The right person is notified.
4. A supervisor needing to assign someone outside their team should ask the owner or an admin to make them that employee's supervisor, or to assign the task.
5. Ask the employee to open ChefoTrack Field, go to the **Today** screen (the **Your tasks** card) or the **Tasks** tab, and pull down to refresh. The **Tasks** tab appears after their first task arrives.
6. Ask the employee to allow notifications for ChefoTrack Field in Android settings, so new tasks arrive as alerts. Without push, alerts are checked every 15 minutes when the phone is online.
7. Make sure the employee is signed in to the right company and has internet.

## Expected result

The task shows in the employee's **Tasks** tab under **To do** with a **NEW** label, and in the portal the employee's line changes from **Not opened yet** to **Opened** once they open it.

## When to contact support

If Tasks are on, the employee is active and signed in, and the task is **To do** in the portal but still not in the app after refreshing, contact ChefoTech support with the task number (for example T-0052), the employee's code and the phone model: phone/WhatsApp **+91 99381 79834** (or +91 97777 05759), e-mail **chefoindia25@gmail.com**.
