# Coverage: getting started, company, modules, subscription, security & privacy, sign-in troubleshooting

Checked against the code on 2026-12-27.

| Topic | Article (slug#anchor) | Status | Evidence |
|---|---|---|---|
| What is ChefoTrack | getting-started/what-is-chefotrack | Available | `apps/owner-portal/components/shell/nav.ts`, `backend/src/modules/auth/auth.service.ts` (login role checks) |
| Ecosystem: Owner portal vs ChefoTrack Field | getting-started/what-is-chefotrack#what-it-does | Available | `auth.service.ts` `login()` (USE_FIELD_APP / USE_OWNER_PORTAL), `app/(auth)/login/page.tsx` |
| Company registration | getting-started/register-your-company | Available | `app/(auth)/register/page.tsx`, `backend/src/modules/auth/auth.schemas.ts` `registerSchema`, `auth.service.ts` `registerCompany()` |
| E-mail verification (code + link) | getting-started/register-your-company#verify-your-e-mail | Available | `components/verify-email-code.tsx`, `app/(auth)/verify-email/page.tsx`, `auth.routes.ts` `/verify-email*`, `auth.service.ts` (CODE_TTL_S, CODE_MAX_TRIES, 48 h link), `components/shell/app-shell.tsx` `VerifyBanner` |
| First-time login (identifier = e-mail / mobile) | getting-started/sign-in-to-the-owner-portal | Available | `app/(auth)/login/page.tsx`, `lib/auth.tsx` `homeFor()`, `auth.schemas.ts` `loginSchema` |
| Company code explained | getting-started/company-code | Available | `models/identity.ts` (Company.code), `auth.service.ts` `uniqueCompanyCode()`, `utils/tokens.ts` `shortCode`, Android `ui/login/Login.kt` |
| Understanding the dashboard | getting-started/dashboard | Available | `app/(app)/dashboard/page.tsx`, `backend/src/modules/dashboard/dashboard.routes.ts` |
| Initial setup / onboarding (module chooser) | modules/turn-modules-on-and-off#step-by-step-choose-modules-after-sign-up | Available | `app/onboarding/modules/page.tsx`, `settings.routes.ts` `POST /onboarding/modules` |
| Dashboard setup checklist | getting-started/onboarding-checklist | Partly available (no checklist UI exists in the portal; the article is a written checklist) | grep for checklist in `app/`, `components/` finds none for onboarding |
| Step-by-step onboarding guide for a new business | getting-started/onboarding-checklist | Available | Combination of the pages above |
| Inviting your first employee | getting-started/onboarding-checklist#9-add-your-first-employee (details: employees/add-and-invite-employees) | Available | `components/employees/employee-form.tsx`, `backend/src/modules/employees/employees.routes.ts` |
| Installing the Android app | getting-started/install-the-field-app | Available (APK from website; Google Play switch via `NEXT_PUBLIC_PLAY_STORE_LIVE`) | `app/get-app/page.tsx`, `lib/field-app.ts`, `components/share-app-dialog.tsx`, `documentation/PLAY_STORE.md` |
| Connecting employees to the company | getting-started/install-the-field-app#how-a-phone-gets-connected-to-your-company | Available | `app/(auth)/activate/page.tsx`, `auth.routes.ts` `/reset-password` (activation), `auth.service.ts` (EmployeeDevice upsert) |
| Completing the first check-in | getting-started/onboarding-checklist#11-see-the-first-check-in (details: attendance/check-in-check-out) | Available | `backend/src/modules/attendance/attendance.service.ts`, `attendance.routes.ts` (CONSENT_REQUIRED) |
| Subscription and pricing | subscription/pricing-and-free-trial | Available | `backend/src/modules/billing/billing.service.ts`, `backend/src/config/env.ts` `BILLING_*` |
| Available modules | modules/available-modules | Available | `models/settings.ts` `features`, `components/settings/rules-sections.tsx` `FeatureSwitches`, `lib/queries.ts` `useFeatureOn` |
| Company profile | company/company-profile | Available | `components/settings/company-sections.tsx` `CompanyProfile`, `settings.routes.ts` `PATCH /company` |
| Business information (industry, phone) | company/company-profile#fields-explained | Available | same |
| Logo & branding | company/company-profile#step-by-step-upload-a-logo | Available | `settings.routes.ts` `POST /company/logo`, `services/uploads.ts` (3 MB, PNG/JPEG/WebP, 600 px), `business/pdf/view.ts` |
| Address | company/company-profile#fields-explained | Available | `company-sections.tsx`, `models/identity.ts` |
| Departments | company/departments-and-designations | Available | `settings.routes.ts` departments loop, `company-sections.tsx` `OrgLists`, `components/employees/managed-select.tsx` |
| Designations | company/departments-and-designations | Available | same |
| Employee hierarchy / supervisors / reporting managers | company/supervisors-and-reporting | Partly available (one Supervisor per employee plus zone supervisors; no multi-level hierarchy or separate "reporting manager") | `models/identity.ts` `supervisorUserId`, `middleware/auth.ts` `supervisorScope()`, `employees.routes.ts` supervisor check, `components/zones/zone-editor.tsx` |
| Company code management | getting-started/company-code#frequently-asked-questions | Partly available (view only; cannot be changed in the portal) | `settings.routes.ts` `companyPatch` has no `code`; `company-sections.tsx` shows it read-only |
| Company preferences / organization settings (time zone etc.) | company/company-profile#frequently-asked-questions | Partly available (time zone only; no date-format, language or currency settings) | `company-sections.tsx` (TIMEZONES), `lib/format.ts`, `app/(app)/settings/page.tsx` tabs |
| Modules: activation / deactivation | modules/turn-modules-on-and-off | Available | `settings.routes.ts` `PATCH /features`, `rules-sections.tsx` |
| Modules: dependencies | modules/turn-modules-on-and-off#dependencies-applied-automatically | Available | `settings.routes.ts` `withModuleDependencies()`, `business/workorders.routes.ts` (tasks needed) |
| Modules: during onboarding | modules/turn-modules-on-and-off#step-by-step-choose-modules-after-sign-up | Available | `app/onboarding/modules/page.tsx` |
| Modules: what happens when disabled | modules/available-modules | Available | `settings.service.ts` `requireFeature()`, `business/service.ts` `requireBusiness()`, `components/shell/app-shell.tsx` `useVisibleNav` |
| Modules: access permissions | modules/turn-modules-on-and-off#who-can-use-it, troubleshooting/module-not-visible | Available | `settings.routes.ts` `paidModuleGate()`, `components/shell/nav.ts` |
| Paid-module consent dialog | modules/turn-modules-on-and-off#step-by-step-switch-on-quotation--billing | Available | `components/billing/module-charge-dialog.tsx`, `settings.routes.ts` (PAID_MODULE_CONSENT) |
| ₹99 per active employee, prorated by day | subscription/pricing-and-free-trial#how-a-day-is-counted | Available | `billing.service.ts` `computeMonth()` |
| 14-day free trial | subscription/pricing-and-free-trial#when-the-free-trial-ends | Available | `auth.service.ts` `registerCompany()`, `env.ts` `BILLING_FREE_TRIAL_DAYS` |
| Who is billable | subscription/pricing-and-free-trial#who-is-charged | Available | `billing.service.ts` `BILLABLE` |
| Quotation & Billing ₹299/month prorated, owner consent | subscription/pricing-and-free-trial#example-3--adding-quotation--billing | Available | `billing.service.ts` `ADDONS`, `addonLines()`, `setAddon()` |
| Monthly invoice | subscription/billing-page-and-invoices#how-the-monthly-bill-is-made | Available | `billing.service.ts` `generateInvoice()`, `billingSweep()`, `components/billing/invoice-document.tsx` |
| Final bill after deactivating the company | security-privacy/data-retention-export-and-deletion#step-by-step-deactivate-the-company | Available (one bill for the deactivation month, days up to the deactivation day; no later month; days off before a reactivation cost nothing) | `billing.service.ts` `deactivationDay()`, `computeMonth()`, `billingSweep()`, `markDaysOff()`; `settings.routes.ts` `/deactivate`; `admin.routes.ts` company status |
| How to pay | subscription/billing-page-and-invoices#step-by-step-pay-a-bill | Partly available (offline UPI / bank transfer only; online gateway shown as "Coming soon") | `billing/payments.service.ts` `gatewayStatus()`, `components/billing/pay-dialog.tsx` |
| Nothing is locked when unpaid | subscription/billing-page-and-invoices#frequently-asked-questions | Available (the Terms of service say the same: nothing is switched off, reminders are sent, suspension only after written notice) | `app/(app)/billing/page.tsx`, `billing.routes.ts` header comment |
| Billing details ("Bill to") editing | subscription/billing-page-and-invoices#step-by-step-change-the-bill-to-details | Available (name, e-mail, address, phone, optional GSTIN with check digit; GSTIN printed under Bill to) | `billing.routes.ts` `PUT /profile`, `app/(app)/billing/page.tsx`, `components/billing/invoice-document.tsx` `BillingDetails` |
| Password management | security-privacy/passwords | Available | `components/settings/account-sections.tsx`, `auth.routes.ts` `/change-password`, `auth.schemas.ts` |
| Forgot / reset password (OTP) | security-privacy/passwords#reset-a-forgotten-password | Available | `app/(auth)/forgot-password/page.tsx`, `app/(auth)/reset-password/page.tsx`, `auth.routes.ts` `/otp/*`, `documentation/AUTH_OTP_AND_SOPS.md` |
| Secure access (sessions, refresh tokens) | security-privacy/sessions-and-devices | Available | `auth.service.ts` `issueSession()`/`rotate()`, `env.ts` (15 min / 30 days), `account-sections.tsx` `Sessions` |
| Company data isolation | security-privacy/privacy-and-location-consent#how-your-companys-data-is-kept-separate | Available | `middleware/auth.ts` (`cid`, context from token), `documentation/SECURITY.md` |
| Employee privacy and location-sharing consent | security-privacy/privacy-and-location-consent | Available | Android `ui/consent/Consent.kt`, `me.routes.ts` `/consent`, `attendance.routes.ts` CONSENT_REQUIRED, `tracking.service.ts` `outside_work_session` |
| Data collected | security-privacy/privacy-and-location-consent#what-data-is-collected | Available | `app/privacy/page.tsx`, `documentation/ANDROID_TRACKING.md` |
| Data retention | security-privacy/data-retention-export-and-deletion | Available | `rules-sections.tsx` `Retention`, `settings.routes.ts` `retention` (7–3650), `jobs/index.ts` `retentionSweep()` |
| Account deletion | security-privacy/data-retention-export-and-deletion#account-deletion | Partly available (deletion is by request to employer/ChefoTech; the owner can only deactivate in the portal) | `app/delete-account/page.tsx`, `settings.routes.ts` `/deactivate`, `/export` |
| Privacy policy and terms | security-privacy/data-retention-export-and-deletion#privacy-policy-and-terms | Available | `app/privacy/page.tsx`, `app/terms/page.tsx` |
| Security best practices | security-privacy/security-best-practices | Available | `documentation/SECURITY.md`, `auth.service.ts` (lockout), `app.ts` rate limit |
| Two-step sign-in (2FA) | security-privacy/security-best-practices#frequently-asked-questions | Not in ChefoTrack | No 2FA code in `backend/src/modules/auth/*` |
| Payroll module | modules/available-modules#frequently-asked-questions | Not in ChefoTrack | No payroll module in `backend/src/modules` |
| General FAQ | faq/general | Available | All of the above |
| Troubleshooting: cannot sign in to the portal | troubleshooting/cannot-sign-in-to-portal | Available | `auth.service.ts` `login()` error codes, `app/(auth)/login/page.tsx` |
| Troubleshooting: company code is incorrect | troubleshooting/company-code-incorrect | Available | `auth.service.ts` `login()` (employee-ID branch), Android `ui/login/Login.kt` `describe()` |
| Troubleshooting: verification e-mail / OTP not received | troubleshooting/verification-email-or-code-not-received | Available | `auth.service.ts` `issueCode()`/`checkCode()`, `auth.routes.ts` |
| Troubleshooting: forgot password | troubleshooting/forgot-password | Available | `app/(auth)/forgot-password/page.tsx`, `employees.routes.ts` `/:id/reset-password` |
| Troubleshooting: module is not visible | troubleshooting/module-not-visible | Available | `components/shell/nav.ts`, `components/shell/app-shell.tsx` `useVisibleNav`, `lib/queries.ts` `useFeatureOn` |
