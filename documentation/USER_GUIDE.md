# How ChefoTrack works — owner and employee

## Owner (ChefoTrack Owner, web)

### 1. Create the account
1. Open the portal → **Register your company**.
2. Three short steps: company (name, e-mail, phone, address), owner (name, e-mail, mobile,
   password), working hours (time zone, shift start/end).
3. The company is created with a **company code** (e.g. `PORFX4`), a default shift, default
   settings and a 14-day trial. The owner is signed in straight away.
4. A **4-digit code** is e-mailed to the owner. Enter it in the "Verify your e-mail" box (the yellow
   banner). The e-mail also has a link that does the same. Resend is allowed after 60 seconds;
   a code works for 10 minutes and 5 tries.

### 2. Sign in / sign out / passwords
- **Sign in** with e-mail or mobile number + password. Five wrong passwords lock the account for
  15 minutes.
- **Forgot password**: Forgot password → e-mail → 4-digit code → new password. All other
  sessions are signed out.
- **Change password** (signed in): Settings → Account → Change password.
- **Sign out**: the menu under your name. Settings → Account also lists signed-in devices and can
  sign out all of them.
- Sessions: a 15-minute access token that renews itself silently; the renewal token is an
  HttpOnly cookie that rotates on every use.

### 3. Set up the company
Settings: company profile and logo, shifts, departments and designations, attendance rules
(grace minutes, half-day hours, auto check-out after N hours), tracking rules (interval, accuracy), breaks,
leave types and holidays, notification rules, what admins/supervisors may do (permissions), data
retention (location history kept 90 days by default), export, deactivate company.

### 4. Zones (geofences)
Zones → draw a circle on the map (office, site, client, warehouse), give a radius, optional
working hours, assign supervisors. Employees assigned to a zone must check in inside it.

### 5. Add and manage employees
- Employees → **Add employee**: name, employee ID, e-mail and/or mobile, department, designation,
  supervisor, shift, zones. An **invitation** is created (e-mailed when e-mail is set up; the link
  can also be copied and sent by WhatsApp/SMS).
- Manage: edit, change department/zones/supervisor, **suspend** (blocks sign-in and tracking),
  re-activate, **reset password** (makes a new invitation), resend invitation, delete (soft).
- **Staff** (Team page): add admins (owner only) and supervisors; supervisors see only their own
  team (employees they supervise or in zones they supervise).

### 5b. Choose what your company uses (Settings → Features)
- Turn on or off, for the whole company: **Leave requests, Breaks, SOPs, Attendance corrections, Check in again after check-out**. Turned off = hidden in the employee app; old records stay in the portal. **Breaks start turned off**: employees see no break button until you turn Breaks on.
- **Phone alerts:** *Voice on check-in and check-out* (the phone says that location is now shared with your company, and when it stops) and *Missed check-in alarm* (rings on the employee's phone with a spoken reminder N minutes after shift start if they have not checked in; quiet on weekly offs, holidays and approved leave).
- When an employee checks in again after checking out, you get a notification with their reason; Attendance shows "Checked in again", and the day's detail lists each reason and the off-duty time (not counted as worked).

### 6. SOPs and company records
SOPs → **New SOP**: title, category, text, attachments (PDF/Word/images), who it is for (all
employees or chosen departments), and whether employees must confirm they read it.
**Publish** notifies the employees in the app. The SOP page shows who has acknowledged and who
has not. Editing a published SOP's text raises its version and asks everyone to confirm again.
Archive hides it; drafts can be deleted.

### 7. Daily work
- **Dashboard**: employees, checked in, late, on break, on leave, absent, tracking live / delayed /
  interrupted, inside/outside zone, pending leaves and corrections.
- **Live map**: every checked-in employee with how fresh the location is (live, delayed, last
  known). A stale location is never shown as live. If tracking stops, the reason is shown
  (permission turned off, GPS off, app stopped, no network).
- **Location history**: one employee's day: route, stops, gaps, distance, zone entries/exits.
- **Attendance**: daily register, edit/manual entry (audited), approve correction requests.
- **Breaks, Leaves** (approve/reject), **Reports** (attendance, late, overtime, breaks, zones,
  distance, leaves; CSV, Excel, PDF), **Notifications**, **Audit log**.

## Employee (ChefoTrack Field, Android)

### 1. First time
1. The owner adds the employee. The employee gets an invitation (e-mail or a shared link).
2. Either tap the link and set a password, **or** open the app → **First time? Set your
   password** → e-mail → 4-digit code → choose a password. The account becomes active.

### 2. Sign in / sign out / passwords
- **Sign in** with e-mail (or mobile) + password. Alternative: company code + employee ID +
  password.
- **Forgot password**: same as first time: e-mail → 4-digit code → new password.
- **Change password**: Profile → Change password.
- **Sign out**: Profile → Sign out. If still checked in, the app asks to check out first, because
  signing out stops location sharing.
- Employees cannot sign in to the owner portal, and owners cannot sign in to the app.

### 3. Tracking notice and permissions
Before the first check-in the app explains, in plain words, that location is collected **only
between check-in and check-out**, why, and who can see it. The employee accepts. Then the app asks
for location (and, optionally, "Allow all the time" for reliability), notifications and battery
optimisation exemption. Nothing is hidden: while tracking, a permanent notification is shown.

### 4. Working day
- Checked out too early or called back? Tap **Check in again**, pick a reason and write a few words. Your company sees the reason; the time in between is not counted as worked. (Only if your company allows it.)
- The phone speaks when you check in ("your location is now being shared with …") and when you check out, and can ring an alarm if your shift has started and you have not checked in — your company decides whether these are on.
- While you are checked in, a notification you cannot clear shows your check-in time, km travelled today and time worked.
- **Check in**: the server's clock decides the time; if the employee has zones, they must be
  inside one. Late is calculated from the shift.
- **While checked in**: the location is recorded about every 30 s while moving and every 4 minutes while still (company-adjustable), stored on the phone
  when offline and uploaded later without duplicates. Entering/leaving zones is recorded.
- **Breaks** (only if the company turned them on): start/end break (tracking continues during breaks unless the company turns that off).
- **Check out**: ends tracking. Forgetting to check out → the day is closed automatically after 16 hours
  (company-adjustable) and marked *incomplete*.
- **Leaves**: apply, see balance and status. **Attendance history**, **notifications**,
  **SOPs** (read and confirm), **diagnostics** (shows exactly why tracking might not work),
  **Help & support**.

## Super Admin (ChefoTech)
`/admin`: platform stats, companies (suspend/activate, change plan/trial), plans, support requests,
audit log, and location-history access for support — only with a written reason, which is saved in
that company's audit log.
