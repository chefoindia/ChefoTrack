---
id: employees-common-scenarios
title: "Common employee situations: joiners, leavers, wrong numbers and lost phones"
slug: employees/common-employee-scenarios
category: employees
order: 60
description: "Step-by-step answers for everyday employee changes in ChefoTrack: a new joiner, someone leaving, someone rejoining, a wrong phone number, an expired invitation, a lost phone and a change of supervisor."
audience: [owner, admin]
module: employees
permissions: [employees.manage]
status: available
keywords: [new joiner, employee left, resignation, rehire, rejoin, wrong phone number, wrong mobile, re-invite, resend link, lost phone, new phone, change supervisor, transfer employee, employee access]
related: [employees/add-and-invite-employees, employees/activate-suspend-deactivate, employees/edit-employee-details, employees/employee-passwords-and-sign-in]
reviewed: 2026-12-27
---

Quick recipes for the employee changes owners and admins make most often. Each one uses only buttons that exist in the Owner portal today.

## Who can use it

Owners and admins, or anyone with *Manage employees* (`employees.manage`). Changing a supervisor needs the owner or an admin.

## A new person joins

1. **Employees → Add employee**, fill in the form, keep **Create an invitation link now** ticked, click **Add employee**.
2. In **Employee added — share the invitation**, click **Share on WhatsApp**.
3. Ask them to install ChefoTrack Field and tap the link. When they have set a password, their status turns **Active**.

Full guide: [Add an employee and send the invitation](/docs/employees/add-and-invite-employees).

## Someone leaves

1. Ask them to check out for the last time.
2. **Employees → (employee) → ⋯ → Deactivate → Deactivate**.
3. They are signed out on every phone and stop being billed from the next day. Their history stays.
4. If they supervised nobody in the portal, nothing else is needed. If they were also a portal user (for example a supervisor), deactivate them on **Team** too — see [Team members](/docs/users-roles/team-members).

## Someone rejoins

Do not add them again: their employee ID, e-mail and mobile number are still held by their old record.

1. **Employees →** filter **Inactive** → open them.
2. **⋯ → Activate → Activate**.
3. If they remember their old password, they can sign in. If not, click **Reset password** and send the link.

## You typed the wrong phone number

- **They have not activated yet:** **Edit** → correct **Mobile** → **Save changes**, then **Resend invitation** and send the new link to the right number. The old link stops working.
- **They are already active:** **Edit** → correct **Mobile** → **Save changes**. Their password is unchanged; they can now sign in with the new number (or company code + employee ID).

## The invitation expired or was lost

Open the employee and click **Resend invitation**. The new link is valid for 72 hours and works once. See [Invitation link is not working or has expired](/docs/troubleshooting/invitation-link-not-working).

## An employee lost their phone or got a new one

1. On the new phone, install ChefoTrack Field and sign in with the same details.
2. If the old phone may be in someone else's hands, click **Reset password** on the profile first: every phone is signed out, and you send a new password link to the employee's new phone.

## An employee moves to another supervisor or team

- One person: **Edit → Supervisor** → choose the new supervisor → **Save changes**.
- Several people: **Team → (supervisor) → ⋯ → Set team**, tick the employees, **Save team**. Choosing an employee here moves them from their current supervisor.

## Example

A Puri hotel-supplies company moves delivery boy Rakesh Jena from supervisor Bikash's team to Smita's. The admin opens **Team**, clicks **⋯** next to Smita, **Set team**, ticks Rakesh (the list shows *now: Bikash*), and clicks **Save team**. Bikash stops seeing Rakesh; Smita sees him within about a minute.

## Frequently asked questions

### Does any of this change what we are billed?

Only status changes do: **Active** employees are billed by the day; Invited, Suspended and Inactive ones are not. See [What each status costs](/docs/employees/activate-suspend-deactivate#what-each-status-costs).

### Is there an "easy join" code that lets employees register themselves?

No. An employee can only sign in after you add them. The company code alone is not enough; it is used together with the employee ID you assigned.
