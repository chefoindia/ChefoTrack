# E-mail codes (4-digit OTP) and SOPs — API contract

All paths are under `/api/v1`. Errors use the usual `{ "error": { "code", "message", "details"? } }` shape.

## 1. Four-digit e-mail codes

A code is 4 digits, valid **10 minutes**, allows **5 wrong tries** (then it is dead and a new one
must be requested), and a new code can be requested after **60 seconds**. Requesting a new code
kills the previous one. Codes are stored hashed.

In development (`MAIL_ENABLED=false`, not production) responses also carry `devCode` so the flow
can be tested without e-mail. Clients may show it in a small "Development code: 1234" note
when present; never rely on it.

### Forgot password / first-time activation (staff and employees, web and app)

One flow does both: an **invited** account that sets its password this way becomes **active**
(the code proves they own the inbox). So an employee who got an invitation can simply open the
app → "First time here? / Forgot password" → e-mail → code → new password.

| Step | Request | Response |
|---|---|---|
| 1 | `POST /auth/otp/request` `{ email }` | `200 { ok, message, expiresInSeconds: 600, resendAfterSeconds: 60, devCode? }` — always 200 whether or not the e-mail exists (no account enumeration). |
| 2 | `POST /auth/otp/verify` `{ email, code }` | `200 { resetToken, expiresInSeconds: 600 }` |
| 3 | `POST /auth/reset-password` `{ token: resetToken, password, confirmPassword }` | `200 { ok, role }` — all other sessions of the account are signed out. |

Step 2 errors (`400`): `OTP_INVALID` (`details.attemptsLeft`), `OTP_EXPIRED` (expired, used, or
too many tries — request a new code). `/auth/otp/request` within 60 s of the last code sends nothing new (the earlier code stays valid) and, to avoid revealing accounts, says so only in its normal message. Password rule: 8+ characters with a letter and a number.

After step 3 the client signs in normally with e-mail + new password.

### E-mail verification for a signed-in owner/admin/supervisor

Registration e-mails a 4-digit code (the old link in the same mail still works).
`POST /auth/company/register` response carries `devVerificationCode` in development.

| Request | Response |
|---|---|
| `POST /auth/verify-email/send` (signed in) | `200 { ok, alreadyVerified?, cooldown?, resendAfterSeconds, devCode? }` — `cooldown: true` means a code went out under a minute ago and is still valid; nothing new is sent. |
| `POST /auth/verify-email/code` (signed in) `{ code }` | `200 { ok }`; errors `OTP_INVALID` / `OTP_EXPIRED` |

`GET /auth/me` → `user.emailVerifiedAt` tells whether it is done.

### Sign-in (unchanged)

`POST /auth/login` `{ identifier, password, companyCode?, platform, deviceId?, device? }`.
`identifier` is an e-mail, a mobile number, or an employee ID (then `companyCode` is required).
Employees: `platform: "android"` only. Staff: web only.

## 2. SOPs (company procedures and records)

Owner and admins write and publish SOPs; supervisors can read them and see who acknowledged;
employees read published SOPs addressed to them in the app and tap **I have read this** when the
SOP asks for it. Editing the title/body of a published SOP raises its `version`, so everyone must
acknowledge again.

```ts
interface Sop {
  _id: string; companyId: string;
  title: string;            // 3–160
  category: string;         // free text, e.g. "Safety", "HR policy", default "General"
  body: string;             // plain text with line breaks, up to 20 000 chars
  attachments: { url: string; name: string }[];
  audience: { all: boolean; departmentIds: string[] };   // all=true → every employee
  requireAck: boolean;
  version: number;          // starts at 1
  status: "draft" | "published" | "archived";
  publishedAt: string | null; createdAt: string; updatedAt: string;
}
```

### Staff (`company_owner`, `company_admin` write; `supervisor` read)

| Request | Response |
|---|---|
| `GET /sops?status=&q=&category=&page=&limit=` | `{ items: (Sop & { ackCount, audienceCount })[], total, page, limit }` |
| `POST /sops` `{ title, category?, body, audience?, requireAck?, publish? }` | `201 { sop }` (`publish: true` publishes immediately) |
| `GET /sops/:id` | `{ sop, acknowledged: { employee: {_id,name,code}, at }[], pending: {_id,name,code}[] }` (for the current version) |
| `PATCH /sops/:id` `{ title?, category?, body?, audience?, requireAck? }` | `{ sop }`; `409 SOP_ARCHIVED` for archived SOPs (publish again first) |
| `POST /sops/:id/publish` | `{ sop }` — notifies the audience (in-app + push) |
| `POST /sops/:id/archive` | `{ sop }` — hidden from employees |
| `DELETE /sops/:id` | `{ ok }` — drafts only (`409 SOP_NOT_DRAFT` otherwise; archive instead) |
| `POST /sops/:id/attachments` multipart `file` (pdf/jpg/png/docx, ≤10 MB) | `{ sop }`; `503 UPLOADS_DISABLED` without Cloudinary |
| `DELETE /sops/:id/attachments/:index` | `{ sop }` |
| `GET /sops/categories` | `{ items: string[] }` |

### Employee (app)

| Request | Response |
|---|---|
| `GET /me/sops` | `{ items: { _id, title, category, version, publishedAt, requireAck, acknowledged, updatedAt }[] }` — published, addressed to me, newest first |
| `GET /me/sops/:id` | `{ sop: { _id, title, category, body, attachments, version, publishedAt, requireAck }, acknowledged, acknowledgedAt }` |
| `POST /me/sops/:id/ack` | `{ ok, acknowledgedAt }` |

Notification type for a new/updated SOP: `sop.published` with `data.sopId`.
