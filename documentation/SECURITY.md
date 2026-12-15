# Security & privacy

## Principles
- **Transparent tracking only.** Location is collected only between check-in and check-out, by a
  foreground service with a permanent notification. No stealth mode, no hidden collection, no
  permission bypass. The employee must accept a plain-language tracking notice in the app before the
  first check-in (`employees.trackingConsentAt`, audited).
- **Honest reporting.** When tracking stops (permission revoked, GPS off, service killed, no data),
  the server records the interruption with its reason and shows it to the owner. Old points are shown
  with their age, never as live. Points sent outside a working session are refused, not stored.
- **Data minimisation (DPDP Act 2023).** Only location, accuracy, speed, battery and network type are
  collected; no contacts, photos, call logs or app usage. Retention is configurable per company and
  capped by plan; points are deleted automatically. Owners can export company data and deactivate.
- **Least privilege.** Owners grant admins/supervisors permissions from a fixed list; supervisors see
  only their team and zone employees. Super Admins see company aggregates; opening an employee's
  location history requires a written reason and is audited every time.

## Controls implemented
| Area | Control |
|---|---|
| Passwords | bcrypt (cost 12), min 8 with letter+digit; 5 failures → 15-minute lock; no password is ever generated, shown or e-mailed — invitations carry a single-use 72-hour link |
| Tokens | Access JWT 15 min (issuer-checked); refresh tokens random 384-bit, stored as sha256, rotated on every use, family revoked on reuse; HttpOnly `Secure` `SameSite` cookie on the web (path-scoped to `/api/v1/auth`), Android Keystore-encrypted storage on the phone |
| Sessions | List/revoke own sessions; password reset, suspension and company suspension revoke them |
| One-time links | sha256-hashed, single use, expiring (verify 48 h, reset 1 h, invite 72 h); issuing a new one voids the old |
| Tenancy | `companyId` always from the token; every query filters by it; cross-tenant reads return 404 (tested) |
| Input | Zod on every body/query/params (unknown keys stripped), `express-mongo-sanitize`, regex search escaped, 1 MB JSON limit, image uploads type/size-checked |
| Transport/headers | Helmet, CORS allowlist (`ALLOWED_ORIGINS`), HTTPS in production (cleartext only to the emulator host in debug Android builds) |
| Abuse | Global API rate limit; stricter limit on register/login/reset; account enumeration avoided on forgot-password |
| Audit | Logins, employee/staff changes, settings, manual attendance, corrections, leave decisions, zone changes, history views/exports, report exports, company export/deactivation, admin actions |
| Exports | CSV cells starting with `= + - @` are quoted to prevent formula injection |
| Secrets | Only in `.env` files (gitignored); `.env.example` documents names with no values |

## Not done / to configure before production
- Real e-mail (Brevo sender domain verification), Cloudinary and Firebase credentials.
- A WAF/CDN in front of the API and a managed secret store for the JWT secrets.
- Penetration test and a DPDP privacy notice reviewed by counsel (the in-app notice is a starting point).
