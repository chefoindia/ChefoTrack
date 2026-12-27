---
id: tasks-submit-proof
title: "See your tasks and submit proof (ChefoTrack Field)"
slug: tasks/submit-task-proof
category: tasks
order: 30
description: "How employees find their tasks in the ChefoTrack Field app, take proof photos with the camera, add a note and answers, and submit or resubmit a task."
audience: [employee, owner, admin, supervisor]
module: tasks
permissions: []
status: available
keywords: [submit task, task proof, proof photo, take photo, camera only, gallery, upload photo, submit again, redo task, task note, my tasks, field app tasks, complete task, finish task]
related: [tasks/understanding-tasks, tasks/review-tasks, tasks/task-settings, troubleshooting/cannot-submit-task-proof, troubleshooting/task-not-visible-to-employee]
reviewed: 2026-12-27
---

This guide is for employees using the ChefoTrack Field Android app. It shows where your tasks are, what proof you must send, and how to submit it. Owners can read it to know what their staff see.

## What it does

Your company gives you tasks from the owner portal. In the app you can read each task, open its files, and when the work is done, send proof: photos taken with the phone camera, and, if your company asks, a note and some answers. Your manager then approves it or sends it back.

## Who can use it

Any employee signed in to ChefoTrack Field, when the company has switched Tasks on. You see only the tasks given to you.

## Before you start

- Your company must have Tasks switched on. If it is off, tasks do not appear in the app.
- Allow the app to use the **camera**. Location is optional but recommended: each photo then records where it was taken.
- You need an internet connection to submit. Photos are not queued for later.

## Where to find it

- **Today** screen: the **Your tasks** card (or **Tasks · 2 new**) lists up to three tasks you still have to do, each with a **View** button, and **All tasks** to see the rest. The card is hidden when you have nothing to do.
- **Tasks** tab at the bottom of the app. This tab appears after you have been given your first task. It has three filters: **To do**, **Submitted** and **Done**. Cancelled tasks are not shown.
- Tapping a task notification opens that task directly.

<!-- screenshot: app Tasks tab | Tasks tab with the To do, Submitted and Done filters and a NEW task card -->

## What the labels mean in the app

| Label | Meaning |
|---|---|
| **NEW** and a blue border | You have not opened this task yet. |
| **To do** | Not yet submitted. |
| **Redo** | Your manager sent it back. Read their note and submit again. |
| **Overdue** (red) | The deadline has passed and you have not submitted. |
| **Submitted** | Waiting for your manager to check. |
| **Done** | Approved. |
| **Urgent**, **High priority**, **Low priority** | The priority your manager set. |
| "Due today, 6:00 PM · in 3 h" / "Was due 15 Dec, 6:00 PM · 2 h late" | Time left, or how late it is. |

## Step by step

1. Open the task. Read **Details**, **Key points**, **More** (extra information from your manager) and open any **Files**.
2. Check the **To finish** box. It says exactly what you must send, for example "Take 1 to 5 photos with the camera and write a short note."
3. When the work is done, tap **Submit task** (or **Submit again** for a task sent back). The **Submit proof** screen opens.
4. Tap **Take photo**. The phone camera opens. Take the picture and confirm it. Tap **Add photo** for more. The heading shows how many you have, for example **Photos (2 of 1–5)**. Tap the cross on a photo to remove it.
5. Write in **Note (required)** or **Note (optional)** what you did. This box is hidden if your company does not ask for a note.
6. Answer the **Questions**, if any. Questions with a star are required. Yes / No questions have **Yes** and **No** buttons; date questions open a calendar.
7. Tap **Submit task**. While sending, the button shows **Sending…**.
8. A **Sent** message appears: "Submitted. You will be told when it is checked." If your company does not review tasks, it says "Task completed. Well done!"

<!-- screenshot: app Submit proof | Submit proof screen with two photos, the note box and the Submit task button -->

## Rules for proof photos

- Photos are always taken with the camera from inside the app. The app never offers the gallery or files.
- When the company setting **Camera only** is on (the default), the server also checks that each photo was taken after the task was given (with 5 minutes of tolerance) and not in the future. An old photo, or a phone clock set wrong, is refused with "Proof photos must be taken with the camera for this task."
- The number of photos must be between the minimum and maximum set by your company (by default 1 to 5; the highest possible is 10). If the minimum is 0, you may submit without photos.
- Each photo is reduced to at most 1,600 pixels on the longest side before sending, so it uploads quickly but labels and meter readings stay readable.
- Each photo is saved with the time it was taken and, if location is on, where. A small pin on the thumbnail shows that the location was saved.
- If you leave the submit screen without sending, the photos you took are deleted.

## Fields explained

| Field | What to enter | Required | Notes |
|---|---|---|---|
| Photos | Camera photos of the finished work | As set by your company (default at least 1) | Maximum default 5, never more than 10. |
| **Note** | A few words about the work | Only if your company made it required | At least 3 characters when required; up to 4,000 characters. |
| **Questions** | Answers your company asks for | Those with a star | Number questions accept numbers only. |

## Example

Anil Sahoo is given **T-0052 "Quarterly service – Kalinga Hospital, Block B"**, due 30 Dec, 5:00 pm. At 4:10 pm Anil opens it, taps **Submit task**, takes 4 photos (one per RO unit label), writes "All 6 units serviced, TDS 420 to 65", answers **Amount collected (₹)**: 1800 and **Customer was available**: Yes, and taps **Submit task**. The task moves to **Submitted**. At 5:30 pm Anil gets "Task approved: Quarterly service – Kalinga Hospital, Block B".

## What happens next

- The task moves to **Submitted** (or **Done** if your company does not review tasks).
- Your owner (and, depending on the company's settings, admins and your supervisor) get the alert "Anil Sahoo submitted T-0052" with "Quarterly service – Kalinga Hospital, Block B: 4 photos. Review it in Tasks." A late submission adds "after the deadline".
- If it is approved, you get "Task approved: …" and the task moves to **Done**.
- If it is sent back, you get "Task sent back: … Please redo and submit again" with the reason. The task shows **Sent back: please redo** at the top, and you submit again.
- All your submissions stay listed under **Your submissions** with their photos, note, answers, the decision and the reply.

## Submitting after the deadline

If your company allows late submission (the default), you can still submit; the submission is marked **After the deadline**. If it does not, the app shows "The deadline has passed. Ask your manager to extend it." and the **Submit task** button is disabled. Your manager can extend the deadline by editing the task.

## Common mistakes

- Taking the photos before opening the submit screen. Photos must be taken from the **Take photo** button.
- Writing a one- or two-letter note when the note is required. It needs at least 3 characters.
- Leaving the submit screen to check something: the photos are discarded and must be taken again.

## Troubleshooting

See [Cannot submit task proof](/docs/troubleshooting/cannot-submit-task-proof) for every error message and its fix. If a task is missing from your app, see [Task is not assigned or employee cannot see the task](/docs/troubleshooting/task-not-visible-to-employee).

## Frequently asked questions

### Can I edit a submission after sending it?

No. Once sent, it waits for review. If something is wrong, ask your manager to send it back so you can submit again.

### Can I reject or decline a task?

No. Tell your manager; they can reassign or cancel it.

### Can I see a task that was cancelled?

No. Cancelled tasks disappear from the app. You get a notification "Task cancelled: …" when it happens.
