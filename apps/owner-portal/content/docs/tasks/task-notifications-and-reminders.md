---
id: tasks-notifications-reminders
title: "Task notifications and deadline reminders"
slug: tasks/task-notifications-and-reminders
category: tasks
order: 50
description: "Every notification ChefoTrack sends about tasks, who receives it and when, including the deadline reminder and the overdue alert."
audience: [owner, admin, supervisor, employee]
module: tasks
permissions: []
status: available
keywords: [task notification, task reminder, deadline reminder, overdue alert, task alert, push notification, task submitted alert, task overdue email, reminder before deadline]
related: [tasks/task-settings, tasks/understanding-tasks, tasks/review-tasks, troubleshooting/task-not-visible-to-employee]
reviewed: 2026-12-27
---

ChefoTrack tells the employee when a task is given, changed, reviewed or about to be due, and tells you when proof arrives or a task goes overdue. This article lists every task notification.

## What it does

- **Employees** get a phone notification and an entry in the app's notification list for each event about their tasks. Tapping it opens the task.
- **Owners, admins and supervisors** get an entry in the portal's notifications (the bell), and optionally an e-mail, when a task is submitted or goes overdue.

## Who can use it

Everyone who uses tasks receives them. Only users with *Change company settings* (`settings.manage`) can change the reminder time and the notification rules.

## Notifications to the employee

| When | Title | Message |
|---|---|---|
| A task is created for them | New task: *title* | "Due 30 Dec, 5:00 pm. Open ChefoTrack to see the details." (or "Open ChefoTrack to see the details." when there is no deadline) |
| The task is edited | Task updated: *title* | "Due … Check the latest details." |
| The task is given to them from someone else | New task: *title* | "Due …" |
| The task is taken away and given to someone else | Task moved: *title* | "This task was given to someone else. You do not need to do it." |
| Before the deadline | Due in 1 hour: *title* (or "Due in 45 minutes", "Due in 3 hours") | "Submit your proof before …" |
| The deadline passes without a submission | Overdue: *title* | "It was due … Submit it as soon as you can." |
| Approved | Task approved: *title* | Your note, or "Well done. Your proof was accepted." |
| Sent back | Task sent back: *title* | "Please redo and submit again:" followed by your note |
| Cancelled | Task cancelled: *title* | The reason, or "You do not need to do this task any more." |
| Reopened | Task reopened: *title* | "This task is open again. Check the details." |
| Sent from a work order | New job assigned | The task title |

## Notifications to staff

| When | Title | Rule in Settings → Notifications |
|---|---|---|
| An employee submits proof | *Name* submitted T-0052 | **Task submitted** — "An employee sent proof for a task" |
| A To do or Sent back task passes its deadline | T-0052 is overdue | **Task overdue** — "A task passed its deadline without being submitted" |

Each rule has an in-app and an e-mail switch. By default in-app is on and e-mail is off. Turning both off sends nothing. The owner always receives them; admins receive them when the admin role has `notifications.view`, and the employee's supervisors when the supervisor role has it (both on by default).

## How the deadline reminder works

1. A background check runs every 2 minutes.
2. For each **To do** or **Sent back** task with a deadline, it sends the reminder once the deadline is closer than the **Deadline reminder** minutes in Settings → Tasks (default 60).
3. When the deadline passes and the task is still not submitted, it sends the overdue alert to the employee and to staff, once.
4. Each is sent only once per deadline. If you change the deadline with **Edit**, both are reset and will be sent again for the new deadline.

Setting **Deadline reminder** to 0 turns off the reminder. The overdue alert cannot be turned off for the employee; for staff, switch off the **Task overdue** rule. Reminders stop if Tasks are turned off for the company. Tasks waiting for review get no reminder.

## Example

T-0063 is due at 6:00 pm with the default 60-minute reminder. At about 5:00 pm Priyanka's phone shows "Due in 1 hour: Collect cheque from Utkal Traders". Priyanka does not submit. Just after 6:00 pm Priyanka gets "Overdue: Collect cheque from Utkal Traders", and the owner sees "T-0063 is overdue — Priyanka Das has not submitted “Collect cheque from Utkal Traders”, due 27 Dec, 6:00 pm."

## Common mistakes

- Expecting e-mails without turning them on. E-mail is off by default for both task rules.
- Setting a reminder longer than the time to the deadline. If a task is created 30 minutes before its deadline with a 60-minute reminder, the reminder is sent within a couple of minutes of creating it.

## Troubleshooting

- **The employee gets no phone notifications.** Ask them to allow notifications for ChefoTrack Field in Android settings. If Firebase push is not available on the phone, the app checks for new alerts every 15 minutes while it has internet, so alerts may arrive late. The task is still in the app when they open it.
- **No reminder arrived.** Check that the task has a deadline, that **Deadline reminder** is not 0, and that the task was not already submitted.

## Frequently asked questions

### Can I send a reminder by hand?

No. There is no "remind now" button. Editing the deadline resets the reminder.

### Can I get a daily summary of tasks?

No. Use the **Overdue** and **Due today** cards on the Tasks page.
