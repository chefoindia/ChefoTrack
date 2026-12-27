---
id: employees-add-and-invite
title: "Add an employee and send the invitation"
slug: employees/add-and-invite-employees
category: employees
order: 10
description: "How to add a field employee in the ChefoTrack Owner portal, share the invitation link, and what the employee does to set a password and sign in to ChefoTrack Field."
audience: [owner, admin]
module: employees
permissions: [employees.manage]
status: available
keywords: [add employee, new employee, invite employee, onboard staff, new joiner, add staff, employee invitation, invitation link, activation link, share link whatsapp, add worker, register employee, create employee login, employe add]
related: [employees/edit-employee-details, employees/employee-passwords-and-sign-in, employees/activate-suspend-deactivate, employees/common-employee-scenarios, troubleshooting/invitation-link-not-working, users-roles/team-members]
reviewed: 2026-12-27
---

This article shows how to add a new employee to ChefoTrack, share their invitation link, and what the employee does on their phone to start using ChefoTrack Field.

```video
title: Add an employee and send the invitation
src: /docs-assets/video/add-employee.mp4
captions: /docs-assets/video/add-employee.vtt
poster: /docs-assets/video/add-employee.webp
duration: 0:31
transcript: Open Employees and click Add employee.
Type the person's name and an employee ID.
Add their mobile number (and e-mail, if they have one).
Choose a department and shift. Empty shift means the company's default.
Click Add employee. ChefoTrack makes the invitation.
Share the invitation link on WhatsApp, or copy the message.
```

## What it does

Adding an employee creates two things at once:

- an **employee record** in the Owner portal (name, employee ID, department, shift and so on), and
- a **sign-in account** for the ChefoTrack Field Android app.

ChefoTrack never creates a password for the employee. Instead it makes a one-time **activation link**. The employee opens the link, chooses their own password, and is signed in. Until they do that, the employee's status is **Invited**.

## Why use it

- Every person who checks in, shares location, applies for leave or submits tasks from ChefoTrack Field must first be added here.
- The employee ID you choose becomes their sign-in ID, together with your company code.
- Department, supervisor, shift and zones decide which rules apply to them and which supervisor sees them.

## Who can use it

- The **company owner** always can.
- **Admins** can by default.
- Anyone else needs the *Manage employees* permission (`employees.manage`). Without it, the **Add employee** button is not shown.
- Only the **owner** and **admins** see the **Supervisor** field in the form.

## Before you start

- Have the employee's **e-mail address or mobile number**. At least one of the two is required.
- Decide on an **employee ID** (for example `SKS-014`). It must be unique in your company.
- Optional but useful: create your shifts under **Settings → Shifts** and, if you use them, your work zones under **Zones**. You can also create departments and designations straight from the employee form.
- The employee needs an **Android phone** (Android 8.0 or newer) for ChefoTrack Field.

## Where to find it

**Sidebar → People → Employees → Add employee**

<!-- screenshot: /employees | Employees page with the Add employee and Share employee app buttons highlighted -->
![Screenshot of the Employees page in the ChefoTrack Owner portal](/docs-assets/portal/employees.webp "Employees — shown with an example company")

## Step by step

1. Open **Employees** from the sidebar.
2. Click **Add employee**. The **Add employee** form opens.
3. Enter the **Full name**.
4. Enter the **Employee ID**. Letters, numbers, `-` and `_` only. It is saved in capital letters.
5. Enter the **E-mail**, the **Mobile** number, or both.
6. Choose a **Department** and a **Designation**. If the list is empty, click **Add your first department** (or designation), type a name and click **Add**.
7. (Owner and admins only) Choose a **Supervisor**, or leave **— None —**.
8. Choose a **Shift**, or leave **Default shift** to use your company's default shift.
9. If **Work zones** is switched on for your company, pick the **Zones** where this person is expected to work.
10. Optionally set the **Joining date**. It cannot be a future date.
11. Keep **Create an invitation link now** ticked (it is ticked by default).
12. Click **Add employee**.
13. The **Employee added — share the invitation** window opens. Click **Share on WhatsApp**, or **Copy message** and paste it into SMS, or copy just the link with the copy button.
14. Click **Done**.

<!-- screenshot: /employees | Add employee form filled in for a technician, with Create an invitation link now ticked -->

<!-- screenshot: /employees | Employee added — share the invitation window showing the activation link, company code and employee ID -->

## Fields explained

| Field | What to enter | Required | Notes |
|---|---|---|---|
| Full name | The employee's name as you want it on reports | Yes | 2 to 80 characters. |
| Employee ID | Your own staff code, for example `SKS-014` | Yes | 1 to 30 characters: letters, numbers, `-` and `_`. Saved in capitals. Must not be used by any other employee of your company, including removed ones. The employee signs in with it plus your company code. |
| E-mail | Personal or work e-mail | One of e-mail or mobile | Cannot already belong to another ChefoTrack account. If given, the invitation is also e-mailed. The employee can also sign in with it. |
| Mobile | 10 to 15 digits, `+91` allowed | One of e-mail or mobile | Spaces and dashes are removed. Cannot already belong to another ChefoTrack account. The employee can sign in with it. |
| Department | For example Service, Sales, Delivery | No | Pick from the list. With the *Change company settings* permission you can use **New** and **Edit list** right here. |
| Designation | For example Technician, Field executive | No | Same as Department. |
| Supervisor | A supervisor, admin or the owner | No | Shown to the owner and admins only. The list shows only Supervisors, Administrators and the Owner. The person you pick sees this employee. |
| Shift | One of your shifts | No | Empty means the company's default shift. |
| Zones | One or more work zones | No | Only shown when **Work zones** is on (Settings → Modules & features). Up to 50. |
| Joining date | The date they joined | No | Cannot be in the future. |
| Create an invitation link now | Tick or untick | — | Ticked: an activation link is made, and e-mailed if there is an e-mail. Unticked: no link yet; send one later from the profile with **Resend invitation**. |

## Example

Sai Krishna Services, an AC repair company in Bhubaneswar, hires a technician:

- **Full name:** Ramesh Behera
- **Employee ID:** `sks-014` (saved as `SKS-014`)
- **Mobile:** 90000 12346 (no e-mail)
- **Department:** Service · **Designation:** AC technician
- **Supervisor:** Priya Das (Supervisor)
- **Shift:** General shift (09:30–18:30)

Because Ramesh has no e-mail, the window says *Share this link with them — it was not e-mailed.* The owner clicks **Share on WhatsApp**. Ramesh receives a message with the app download link, his activation link, company code (for example `SAI4K7`) and employee ID `SKS-014`.

## What happens next

1. The employee appears in the list with status **Invited**.
2. The employee opens the activation link on their phone:
   - If ChefoTrack Field is installed, the link opens the app's **Set your password** screen.
   - Otherwise it opens a web page that says **Welcome, Ramesh**. On an Android phone it offers **Open in the app**; they can also choose **Set password here instead**.
3. They choose a password (at least 8 characters, with at least one letter and one number) and confirm it.
4. Their status changes to **Active**. From now on they can sign in to ChefoTrack Field with **company code + employee ID**, or with their **e-mail** or **mobile number**, and their password.
5. The activation is recorded in the **Audit log** as `account.activated`.

> [!IMPORTANT]
> The activation link works **once** and is valid for **72 hours**. Making a new link (for example with **Resend invitation**) stops all older links for that person.

> [!NOTE]
> An invited employee costs nothing. Billing counts only employees whose status is **Active**, from the day they activate. See [Activate, suspend or deactivate an employee](/docs/employees/activate-suspend-deactivate#what-each-status-costs).

## Common mistakes

- **Using an e-mail or mobile number that is already on another ChefoTrack account.** Each e-mail and each mobile number can belong to only one account across ChefoTrack. You will see *Another account already uses this e-mail.* or *Another account already uses this phone number.*
- **Reusing an employee ID of someone who left.** IDs stay reserved even after an employee is deactivated. You will see *This employee ID is already used in your company.* Reactivate the old record instead, or choose a new ID.
- **Sending the portal address instead of the invitation.** Employees cannot sign in to the Owner portal; they use ChefoTrack Field only.

## Troubleshooting

- **The employee says the link does not work.** It may have expired (72 hours) or already been used. Open the employee's profile and click **Resend invitation**. See [Invitation link is not working or has expired](/docs/troubleshooting/invitation-link-not-working).
- **The employee cannot sign in after setting a password.** See [Employee cannot log in to the app](/docs/troubleshooting/employee-cannot-log-in).

## Frequently asked questions

### Do I have to give every employee an e-mail address?

No. An e-mail or a mobile number is enough. Without e-mail, share the link on WhatsApp or SMS. The employee then signs in with your company code and their employee ID, or with their mobile number.

### Can I add many employees at once from Excel?

No. ChefoTrack adds employees one at a time from the **Add employee** form. There is no bulk import.

### What is the "Share employee app" button?

It opens **Share the employee app**: a download link for ChefoTrack Field and your company code, to send to staff on WhatsApp. It does not create sign-ins. Each employee still needs to be added here and receive their own invitation.

### Can I see the password the employee chose?

No. ChefoTrack never shows or stores a readable password. If an employee forgets it, use **Reset password** on their profile. See [Employee passwords and sign-in](/docs/employees/employee-passwords-and-sign-in).
