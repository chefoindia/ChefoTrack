import { z } from "zod";
import { Router, type Request, type Response, type CookieOptions } from "express";
import rateLimit from "express-rate-limit";
import { Types } from "mongoose";
import { noteChange } from "../billing/billing.service";
import { env, isProd, isTest } from "../../config/env";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { RefreshSession, User, Company, Employee } from "../../models";
import { ah, notFound } from "../../utils/errors";
import { invalidateAuthCache } from "../../middleware/auth";
import { audit } from "../../utils/audit";
import { button, esc, sendMail } from "../../services/mailer";
import { sendWelcomeKit } from "../../services/welcome-kit";
import * as svc from "./auth.service";
import {
  codeSchema,
  otpVerifySchema,
  changePasswordSchema,
  emailSchema,
  loginSchema,
  refreshSchema,
  registerSchema,
  resetSchema,
  tokenSchema,
} from "./auth.schemas";

const r = Router();
const COOKIE = "ct_rt";
const cookieOpts = (expires?: Date): CookieOptions => ({
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? "none" : "lax",
  path: "/api/v1/auth",
  expires,
});

const strict = rateLimit({ windowMs: 15 * 60_000, limit: isTest ? 10_000 : 30, standardHeaders: true, legacyHeaders: false });
const otpLimit = rateLimit({ windowMs: 15 * 60_000, limit: isTest ? 10_000 : 12, standardHeaders: true, legacyHeaders: false });
const dev = !env.MAIL_ENABLED && !isProd;
const meta = (req: Request) => ({ userAgent: req.get("user-agent") ?? "", ip: req.ip ?? "" });

/** Web keeps the refresh token in an HttpOnly cookie; Android receives it in the body for encrypted storage. */
function sendTokens(res: Response, platform: "web" | "android", t: svc.IssuedTokens, extra: object = {}) {
  if (platform === "web") {
    res.cookie(COOKIE, t.refreshToken, cookieOpts(t.refreshExpiresAt));
    return res.json({ accessToken: t.accessToken, ...extra });
  }
  return res.json({ accessToken: t.accessToken, refreshToken: t.refreshToken, refreshExpiresAt: t.refreshExpiresAt, ...extra });
}

/* "Use my current location" on the sign-up and address forms: the browser shares a GPS point (only
   when the person clicks and allows it) and gets back street, city, state and PIN to fill in. Open
   without a session because sign-up has none yet, so it is rate-limited. */
const locateLimit = rateLimit({ windowMs: 15 * 60_000, limit: isTest ? 10_000 : 20, standardHeaders: true, legacyHeaders: false });
r.get(
  "/locate",
  locateLimit,
  validate(z.object({ lat: z.coerce.number().min(-90).max(90), lng: z.coerce.number().min(-180).max(180) }), "query"),
  ah(async (req, res) => {
    const { addressPartsAt } = await import("../../services/geocode");
    const q = req.query as unknown as { lat: number; lng: number };
    res.json({ address: await addressPartsAt(q.lat, q.lng) });
  }),
);

r.post(
  "/company/register",
  strict,
  validate(registerSchema),
  ah(async (req, res) => {
    const { companyId, userId } = await svc.registerCompany(req.body);
    const mail = await svc.sendVerification(userId, companyId, req.body.ownerEmail, req.body.ownerName);
    await audit(null, { companyId, action: "company.registered", entity: "Company", entityId: companyId, after: { name: req.body.companyName } });
    const user = await User.findById(userId).lean();
    const tokens = await svc.issueSession(user as never, { platform: "web", ...meta(req) });
    res.status(201);
    sendTokens(res, "web", tokens, {
      ...(await svc.me(userId)),
      ...(dev ? { devVerificationLink: mail.devLink, devVerificationCode: mail.code } : {}),
    });
  }),
);

r.post(
  "/login",
  strict,
  validate(loginSchema),
  ah(async (req, res) => {
    const user = await svc.login(req.body);
    const tokens = await svc.issueSession(user as never, { platform: req.body.platform, deviceId: req.body.deviceId, ...meta(req) });
    await audit(null, { companyId: user.companyId as Types.ObjectId, action: "auth.login", entity: "User", entityId: user._id, meta: { platform: req.body.platform } });
    sendTokens(res, req.body.platform, tokens, await svc.me(user._id));
  }),
);

r.post(
  "/refresh",
  validate(refreshSchema),
  ah(async (req, res) => {
    const fromBody = req.body.refreshToken as string | undefined;
    const token = fromBody ?? (req.cookies?.[COOKIE] as string | undefined);
    if (!token) return res.status(401).json({ error: { code: "NO_REFRESH", message: "Sign in again." } });
    const t = await svc.rotate(token, meta(req));
    sendTokens(res, fromBody ? "android" : "web", t);
  }),
);

r.post(
  "/logout",
  validate(refreshSchema),
  ah(async (req, res) => {
    const token = (req.body.refreshToken as string | undefined) ?? (req.cookies?.[COOKIE] as string | undefined);
    if (token) await svc.revokeRefresh(token);
    res.clearCookie(COOKIE, cookieOpts());
    res.json({ ok: true });
  }),
);

r.post(
  "/forgot-password",
  strict,
  validate(emailSchema),
  ah(async (req, res) => {
    const user = await User.findOne({ email: req.body.email, status: { $in: ["active", "invited"] } }).lean();
    let devLink: string | undefined;
    if (user) {
      const token = await svc.issueOneTime("reset_password", user._id, (user.companyId as Types.ObjectId) ?? null, 1);
      const link = `${env.OWNER_PORTAL_URL}/reset-password?token=${token}`;
      const m = await sendMail(
        user.email!,
        "Reset your ChefoTrack password",
        "Reset your password",
        `<p>Dear ${esc(user.name)},</p><p>We received a request to reset the password of your ChefoTrack account. Please use the button below to choose a new one. For your security, the link works for one hour and only once.</p>${button(link, "Choose a new password")}<p>If you did not ask for this, you can safely ignore this e-mail. Your password stays the same.</p>`,
        link,
      );
      devLink = m.devLink;
    }
    // Same answer whether or not the e-mail exists — no account enumeration.
    res.json({ ok: true, message: "If that e-mail has an account, a reset link is on its way.", ...(!env.MAIL_ENABLED && !isProd && devLink ? { devLink } : {}) });
  }),
);

/** Step 1 of forgot-password / first-time activation: e-mail a 4-digit code. Same answer for unknown e-mails. */
r.post(
  "/otp/request",
  otpLimit,
  validate(emailSchema.extend({ purpose: z.enum(["reset_password", "activate"]).optional() })),
  ah(async (req, res) => {
    const user = await User.findOne({ email: req.body.email, status: { $in: ["active", "invited"] } }).lean();
    let devCode: string | undefined;
    if (user) {
      const code = await svc.issueCode("reset_password", user._id, (user.companyId as Types.ObjectId) ?? null);
      if (code) {
        await svc.mailResetCode(user.email!, user.name, code, user.status === "invited");
        devCode = code;
      }
    }
    res.json({
      ok: true,
      message: "If that e-mail has a ChefoTrack account, a 4-digit code is on its way.",
      expiresInSeconds: svc.CODE_TTL_S,
      resendAfterSeconds: svc.CODE_RESEND_S,
      ...(dev && devCode ? { devCode } : {}),
    });
  }),
);

/** Step 2: trade a correct code for a short-lived reset token. */
r.post(
  "/otp/verify",
  otpLimit,
  validate(otpVerifySchema),
  ah(async (req, res) => {
    const user = await User.findOne({ email: req.body.email, status: { $in: ["active", "invited"] } }, { _id: 1, companyId: 1 }).lean();
    await svc.checkCode("reset_password", user?._id, req.body.code);
    const resetToken = await svc.issueOneTime("reset_password", user!._id, (user!.companyId as Types.ObjectId) ?? null, svc.CODE_TTL_S / 3600);
    res.json({ resetToken, expiresInSeconds: svc.CODE_TTL_S });
  }),
);

r.post(
  "/reset-password",
  strict,
  validate(resetSchema),
  ah(async (req, res) => {
    const t = await svc.consumeOneTime("reset_password", req.body.token);
    const before = await User.findById(t.userId, { status: 1, employeeId: 1, role: 1 }).lean();
    if (!before || !["active", "invited"].includes(before.status as string)) throw notFound("Account");
    const activating = before.status === "invited";
    await User.updateOne(
      { _id: t.userId },
      {
        $set: {
          passwordHash: await svc.hashPassword(req.body.password),
          passwordChangedAt: new Date(),
          failedLogins: 0,
          lockedUntil: null,
          // Getting the code or link proves the inbox, and an invited account becomes active.
          emailVerifiedAt: new Date(),
          ...(activating ? { status: "active" } : {}),
        },
      },
    );
    if (activating && before.employeeId) {
      await Employee.updateOne({ _id: before.employeeId, status: "invited" }, { $set: { status: "active" } });
      if (before.companyId) noteChange(before.companyId as Types.ObjectId);
    }
    await RefreshSession.updateMany({ userId: t.userId, revokedAt: null }, { $set: { revokedAt: new Date(), revokedReason: "password_reset" } });
    invalidateAuthCache(String(t.userId));
    await audit(null, { companyId: t.companyId as Types.ObjectId, action: activating ? "account.activated" : "auth.password_reset", entity: "User", entityId: t.userId });
    res.json({ ok: true, role: before.role });
  }),
);

r.post(
  "/verify-email",
  validate(tokenSchema),
  ah(async (req, res) => {
    const t = await svc.consumeOneTime("verify_email", req.body.token);
    const user = await User.findByIdAndUpdate(t.userId, { $set: { emailVerifiedAt: new Date() } }, { new: true }).lean();
    if (user?.role === "company_owner" && user.companyId) {
      await Company.updateOne({ _id: user.companyId }, { $set: { emailVerifiedAt: new Date() } });
      void sendWelcomeKit(user.companyId as Types.ObjectId);
    }
    res.json({ ok: true });
  }),
);

const sendVerificationHandler = ah(async (req, res) => {
    const u = await User.findById(req.auth!.userId).lean();
    if (!u?.email) throw notFound("E-mail");
    if (u.emailVerifiedAt) return res.json({ ok: true, alreadyVerified: true });
    const m = await svc.sendVerification(u._id, (u.companyId as Types.ObjectId) ?? null, u.email, u.name);
    // Signed in, so saying "the last code is still on its way" reveals nothing.
    if (m.cooldown) return res.json({ ok: true, cooldown: true, message: "A code was sent less than a minute ago. Use that code, or try again shortly.", resendAfterSeconds: svc.CODE_RESEND_S });
    res.json({ ok: true, resendAfterSeconds: svc.CODE_RESEND_S, ...(dev && m.code ? { devLink: m.devLink, devCode: m.code } : {}) });
  });
r.post("/resend-verification", authenticate, sendVerificationHandler);
r.post("/verify-email/send", authenticate, sendVerificationHandler);
r.post(
  "/verify-email/code",
  authenticate,
  otpLimit,
  validate(codeSchema),
  ah(async (req, res) => {
    await svc.checkCode("verify_email", req.auth!.userId, req.body.code);
    const user = await User.findByIdAndUpdate(req.auth!.userId, { $set: { emailVerifiedAt: new Date() } }, { new: true }).lean();
    if (user?.role === "company_owner" && user.companyId) {
      await Company.updateOne({ _id: user.companyId }, { $set: { emailVerifiedAt: new Date() } });
      void sendWelcomeKit(user.companyId as Types.ObjectId);
    }
    await audit(req, { action: "auth.email_verified", entity: "User", entityId: req.auth!.userId });
    res.json({ ok: true });
  }),
);

r.get("/me", authenticate, ah(async (req, res) => res.json({ ...(await svc.me(req.auth!.userId)), permissions: [...req.auth!.permissions] })));

r.post(
  "/change-password",
  authenticate,
  validate(changePasswordSchema),
  ah(async (req, res) => {
    await svc.changePassword(req.auth!.userId, req.body.currentPassword, req.body.newPassword);
    await audit(req, { action: "auth.password_changed", entity: "User", entityId: req.auth!.userId });
    res.json({ ok: true });
  }),
);

/* Device / session management */
r.get(
  "/sessions",
  authenticate,
  ah(async (req, res) => {
    const rows = await RefreshSession.find({ userId: req.auth!.userId, revokedAt: null, expiresAt: { $gt: new Date() } }, { tokenHash: 0 })
      .sort({ lastUsedAt: -1 })
      .lean();
    res.json({ items: rows });
  }),
);
r.delete(
  "/sessions/:id",
  authenticate,
  ah(async (req, res) => {
    const s = await RefreshSession.findOneAndUpdate(
      { _id: req.params.id, userId: req.auth!.userId, revokedAt: null },
      { $set: { revokedAt: new Date(), revokedReason: "revoked_by_user" } },
    );
    if (!s) throw notFound("Session");
    res.json({ ok: true });
  }),
);
r.post(
  "/sessions/revoke-all",
  authenticate,
  ah(async (req, res) => {
    const n = await RefreshSession.updateMany({ userId: req.auth!.userId, revokedAt: null }, { $set: { revokedAt: new Date(), revokedReason: "revoked_all" } });
    res.clearCookie(COOKIE, cookieOpts());
    res.json({ ok: true, revoked: n.modifiedCount });
  }),
);

export default r;
