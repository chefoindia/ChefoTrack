---
id: troubleshooting-cannot-submit-task-proof
title: "Cannot submit task proof"
slug: troubleshooting/cannot-submit-task-proof
category: troubleshooting
order: 61
description: "Fixes for every message an employee can see when the Submit task button is disabled or a task submission fails in ChefoTrack Field."
audience: [employee, owner, admin, supervisor]
module: tasks
permissions: []
status: available
keywords: [cannot submit task, submit task disabled, proof photo error, photos must be taken with the camera, deadline has passed, take at least one photo, task submit failed, camera not opening, upload proof failed]
related: [tasks/submit-task-proof, tasks/task-settings, tasks/create-and-assign-tasks]
reviewed: 2026-12-27
---

## Problem

The employee cannot send proof for a task: the **Submit task** button is greyed out, or tapping it shows an error.

## Possible causes

1. Not enough photos, too many photos, a required note or question left empty.
2. The deadline has passed and the company does not allow late submission.
3. The photo was not accepted as a fresh camera photo (phone clock wrong, or photo taken before the task was given).
4. The task was already submitted, approved, cancelled or moved to someone else.
5. No internet, or the upload was interrupted.
6. The camera app is missing or blocked.

## How to identify the issue

Read the red message above the button. Each message has one cause:

| Message | Cause |
|---|---|
| "Take at least one photo." / "Take at least 3 photos." | Too few photos |
| "Remove photos: at most 5." / "Send at most 5 photos." | Too many photos |
| "Write a short note about the work." | Note is required (at least 3 characters) |
| "Fill in Meter reading." / "Meter reading is required to submit." | A required question is empty |
| "Meter reading must be a number." | A number question has text in it |
| "The deadline has passed. Ask your manager to extend it." | Late submission is not allowed |
| "Proof photos must be taken with the camera for this task." | Photo time is before the task was given, or in the future (phone clock) |
| "You already submitted this task. Wait for the review." | Already submitted |
| "This task is already approved." | Already done |
| "No camera app was found on this phone." | Camera app missing or disabled |
| "The submission could not be read. Update the app and try again." | Old app version |
| "The photos could not be matched. Try again." | The upload was cut off |

## How to fix it

1. Follow the **To finish** box on the task: take the number of photos it asks for with **Take photo** / **Add photo**, write the note, and answer every question with a star.
2. For "The deadline has passed": the manager opens the task in the portal, clicks **Edit**, sets a new **Deadline** and saves. The employee then opens the task again and submits. (Or the owner turns on **Allow submitting after the deadline** in Settings → Tasks; this applies to new tasks only.)
3. For "Proof photos must be taken with the camera": set the phone's date and time to **Automatic** (Android Settings → Date & time), go back, take the photos again from the submit screen, and submit.
4. For "already submitted" or "approved": nothing to do; wait for the review. If the manager needs new proof, they click **Send back**.
5. If the task disappeared, it was cancelled or moved to someone else; the employee received a notification saying so.
6. For upload problems: move to a place with better signal or Wi-Fi and tap **Submit task** again. Do not leave the submit screen, or the photos are discarded.
7. For the camera: enable the phone's Camera app and allow ChefoTrack Field to use the camera.
8. Update ChefoTrack Field to the latest version.

## Expected result

The **Sent** message appears ("Submitted. You will be told when it is checked." or "Task completed. Well done!"), and the task moves to **Submitted** or **Done**.

## When to contact support

If the error stays after following these steps, note the exact message, the task number and the time, and contact ChefoTech support: phone/WhatsApp **+91 99381 79834** (or +91 97777 05759), e-mail **chefoindia25@gmail.com**.
