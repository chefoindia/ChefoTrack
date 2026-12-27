---
id: users-roles-team
title: "Team: invite and manage admins, supervisors, accountants and managers"
slug: users-roles/team-members
category: users-roles
order: 30
description: "How to invite staff to the ChefoTrack Owner portal, change their name or role, set a supervisor's team, resend invitations, and suspend, deactivate or reactivate portal users."
audience: [owner, admin]
module: users-roles
permissions: []
status: available
keywords: [team, add user, invite user, add supervisor, add admin, add accountant, add manager, portal user, staff login, change role, set team, direct reports, remove user, deactivate supervisor, resend invitation staff]
related: [users-roles/roles-overview, users-roles/permissions-catalogue, users-roles/supervisor-scope, employees/add-and-invite-employees]
reviewed: 2026-12-27
---

The **Team** page is where you give other people access to the ChefoTrack Owner portal. Field staff who check in are added under **Employees** instead.

## What it does

- Invites people to the Owner portal as **Administrator**, **Supervisor**, **Accountant** or **Manager**.
- Shows each person's role, how many employees report to them, the zones they supervise, their status and last sign-in.
- Lets you edit them, set a supervisor's team, resend invitations, and suspend, deactivate or reactivate them.

## Who can use it

- The **owner** manages everyone except themselves.
- An **admin** manages supervisors, accountants and managers, but not other admins or the owner. An admin can invite only Supervisor, Accountant and Manager.
- Only the **owner** can change someone's role.
- Other roles cannot open the page; they see *You don't have access to team management*.

## Where to find it

**Sidebar → Company → Team**

<!-- screenshot: /users | Team page with the Invite button and the row actions menu open -->
![Screenshot of the Team page in the ChefoTrack Owner portal](/docs-assets/portal/team.webp "Team — shown with an example company")

## Invite someone to the portal

1. Click **Invite**. The **Invite to the portal** form opens.
2. Enter **Name** (2 to 80 characters).
3. Enter **E-mail**. It is required: portal users sign in with it.
4. Optionally enter **Mobile** (10 to 15 digits).
5. Choose the **Role**:
   - **Supervisor — sees only their team and zones**
   - **Accountant — invoices, payments and financial reports**
   - **Manager — customers, quotations and work orders**
   - **Administrator — sees everyone** (owner only)
6. Click **Send invitation**. You see *(Name) invited*.
7. The **Invitation ready** window shows the link. It was also e-mailed. You can **Share on WhatsApp** or **Copy message** too.

The person opens the link, sees **Welcome, (first name)**, chooses a password (at least 8 characters with a letter and a number) and clicks **Set password**. They then see **Your account is ready** and sign in at the Owner portal with their **E-mail or mobile number** and password. The link is valid for **72 hours** and works once.

## Fields explained

| Field | What to enter | Required | Notes |
|---|---|---|---|
| Name | Full name | Yes | 2 to 80 characters |
| E-mail | Their own e-mail | Yes | Must not belong to another ChefoTrack account |
| Mobile | Indian mobile, `+91` allowed | No | Must not belong to another ChefoTrack account |
| Role | Supervisor, Accountant, Manager or Administrator | Yes | What each role may do is set under **Settings → Role permissions** |

## The Team list

| Column | Meaning |
|---|---|
| Name | Name and e-mail; "(you)" marks yourself |
| Role | Owner, Admin, Supervisor, Accountant or Manager |
| Team | Number of employees whose supervisor is this person |
| Zones | Zones this person supervises |
| Status | Invited, Active, Suspended or Inactive |
| Last sign-in | How long ago, or "never" |

## Row actions (⋯)

| Action | When shown | What it does |
|---|---|---|
| **Edit name / role** | Always | Change **Name** and **Mobile**; the owner can also change **Role**. E-mail cannot be changed here. |
| **Set team** | Always | Choose which employees report to this person |
| **Resend invitation** | Status Invited | Makes a new 72-hour link; older links stop working |
| **Activate** | Suspended or Inactive | They can sign in again. Refused with *This person has not activated their invitation yet.* if they never set a password |
| **Suspend** | Active | *They are signed out now and cannot sign in until activated again.* |
| **Deactivate** | Not yet Inactive | *They are signed out, removed as supervisor of their employees and zones, and no longer count towards your plan.* |

## Set the team of a supervisor

1. Click **⋯ → Set team** on the supervisor's row.
2. In **(Name)'s team**, tick the employees who report to them. Each name shows its employee ID, or *now: (other supervisor)* if someone else supervises them today.
3. Click **Save team**. You see *Team saved*.

An employee has one supervisor. Choosing them here moves them from their current supervisor. Unticking someone leaves them with no supervisor.

> [!TIP]
> To give a supervisor everyone at a site, make them a **Zone supervisor** on that zone instead (**Zones → edit zone → Zone supervisors**). They then see every employee assigned to that zone.

## Example

A Sambalpur security agency promotes guard-in-charge Deepak Sahu to supervisor of the Hirakud site:

1. **Team → Invite**: Name *Deepak Sahu*, E-mail *deepak.sahu@example.com*, Role *Supervisor*, **Send invitation**.
2. Deepak sets his password from the e-mail.
3. **⋯ → Set team**: tick the 12 guards at Hirakud, **Save team**.

Deepak now sees only those 12 guards on the live map, attendance and reports.

## Common mistakes

- **Inviting with an e-mail that is already on an employee record.** One e-mail can belong to only one account: *Another account already uses this e-mail.*
- **Expecting a deactivated supervisor's team to move to someone else.** Their employees are left without a supervisor. Set a new supervisor for them.
- **Admins looking for the Administrator role.** Only the owner can invite or edit administrators.

## Frequently asked questions

### Are portal users billed like employees?

No. The per-employee price applies to **employees** (ChefoTrack Field users) with status Active. Team members are not on that count.

### Can a team member use ChefoTrack Field?

No. The app refuses portal accounts: *ChefoTrack Field is for employees. Owners sign in at the ChefoTrack Owner portal.*

### How does a team member reset a forgotten password?

On the portal sign-in page, click **Forgot password?**, enter the e-mail, then the 4-digit code from the e-mail, and choose a new password. They can change it any time under **Settings → Account & security**.

### Can I change a team member's e-mail?

Not from the Team page. Deactivate the account and invite the person again with the new e-mail. Leave **Mobile** empty on the new invitation if the old account has that number, because each number can belong to only one account.
