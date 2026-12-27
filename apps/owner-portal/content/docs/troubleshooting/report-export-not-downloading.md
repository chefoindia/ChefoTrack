---
id: troubleshooting-report-export-not-downloading
title: "Report export does not download"
slug: troubleshooting/report-export-not-downloading
category: troubleshooting
order: 63
description: "What to do when the CSV, Excel or PDF buttons are missing, greyed out, show an error, or the file does not appear in your downloads."
audience: [owner, admin, supervisor]
module: reports
permissions: [reports.export]
status: available
keywords: [export not working, download not working, csv not downloading, excel not downloading, pdf not downloading, export button missing, report download error, missing permission reports.export, file not opening]
related: [reports/export-reports, reports/overview, users-roles/permissions-catalogue]
reviewed: 2026-12-27
---

## Problem

On the Reports page, the **CSV**, **Excel** or **PDF** button is missing or greyed out, clicking it shows an error, or nothing appears in your downloads.

## Possible causes

1. You do not have the *Export reports & routes* permission (`reports.export`). Supervisors do not have it by default.
2. The date range is invalid: more than 93 days, start after end, or more than 31 days for **Distance travelled**.
3. Another download is still being prepared (the buttons are disabled while one runs).
4. Your session expired or the internet dropped.
5. The browser blocked or hid the download.
6. A very large range takes time, especially **Distance travelled**.

## How to identify the issue

- **No buttons at all**: cause 1.
- **Buttons greyed out** and a red line under the dates ("Choose 93 days or fewer." or "Start date is after the end date."): cause 2.
- **One button shows a spinner**: cause 3 or 6; wait.
- **Red message** after clicking: read it. "You don't have access to this. Missing permission: reports.export." means cause 1. "Distance reports cover at most 31 days." means cause 2. Being sent to the sign-in page means cause 4.
- A green "CSV downloaded" (or "XLSX downloaded", "PDF downloaded") message but no file visible: cause 5.

## How to fix it

1. Ask the company owner to give your role *Export reports & routes* under **Settings → Role permissions**, then sign out and in again if the buttons still do not show.
2. Shorten the range: up to 93 days (31 for Distance travelled). For a whole year, download one quarter at a time.
3. Wait for the spinner to finish before clicking another format.
4. Refresh the page, sign in again and retry.
5. Check your browser's downloads list (Ctrl + J in Chrome). Allow downloads from track.chefo.in if the browser asked. On a phone, look in the **Downloads** folder.
6. If an Excel file opens with odd characters, use the **Excel** button instead of CSV, or import the CSV in Excel as UTF-8.

## Expected result

The file named like `chefotrack-attendance-2026-12-01-2026-12-26.csv` (or `.xlsx`, `.pdf`) is in your downloads and opens with all the rows of the report.

## When to contact support

If a valid range still fails with an error, note the report name, dates, filters, format and the exact message, and contact ChefoTech support: phone/WhatsApp **+91 99381 79834** (or +91 97777 05759), e-mail **chefoindia25@gmail.com**.
