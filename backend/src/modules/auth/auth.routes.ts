import { Router, type Request, type Response, type CookieOptions } from "express";
import rateLimit from "express-rate-limit";
import { Types } from "mongoose";
import { env, isProd, isTest } from "../../config/env";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { RefreshSession, User, Company } from "../../models";
import { ah, notFound } from "../../utils/errors";
import { audit } from "../../utils/audit";
import { button, sendMail } from "../../services/mailer";
import * as svc from "./auth.service";
import {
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
const meta = (req: Request) => ({ userAgent: req.get("user-agent") ?? "", ip: req.ip ?? "" });

/** Web keeps the refresh token in an HttpOnly cookie; Android receives it in the body for encrypted storage. */
function sendTokens(res: Response, platform: "web" | "android", t: svc.IssuedTokens, extra: object = {}) {
  if (platform === "web") {
    res.cookie(COOKIE, t.refreshToken, cookieOpts(t.refreshExpiresAt));
    return res.json({ accessToken: t.accessToken, ...extra });
  }
  return res.json({ accessToken: t.accessToken, refreshToken: t.refreshToken, refreshExpiresAt: t.refreshExpiresAt, ...extra });
}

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
      ...(!env.MAIL_ENABLED && !isProd ? { devVerificationLink: mail.devLink } : {}),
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
      const m = await sendMail(user.email!, "Reset your ChefoTrack password", "Reset your password", `<p>This link works for one hour.</p>${button(link, "Choose a new password")}`, link);
      devLink = m.devLink;
    }
    // Same answer whether or not the e-mail exists — no account enumeration.
    res.json({ ok: true, message: "If that e-mail has an account, a reset link is on its way.", ...(!env.MAIL_ENABLED && !isProd && devLink ? { devLink } : {}) });
  }),
);

r.post(
  "/reset-password",
  strict,
  validate(resetSchema),
  ah(async (req, res) => {
    const t = await svc.consumeOneTime("reset_password", req.body.token);
    await User.updateOne({ _id: t.userId }, { $set: { passwordHash: await svc.hashPassword(req.body.password), passwordChangedAt: new Date(), failedLogins: 0, lockedUntil: null } });
    await RefreshSession.updateMany({ userId: t.userId, revokedAt: null }, { $set: { revokedAt: new Date(), revokedReason: "password_reset" } });
    await audit(null, { companyId: t.companyId as Types.ObjectId, action: "auth.password_reset", entity: "User", entityId: t.userId });
    res.json({ ok: true });
  }),
);

r.post(
  "/verify-email",
  validate(tokenSchema),
  ah(async (req, res) => {
    const t = await svc.consumeOneTime("verify_email", req.body.token);
    const user = await User.findByIdAndUpdate(t.userId, { $set: { emailVerifiedAt: new Date() } }, { new: true }).lean();
    if (user?.role === "company_owner" && user.companyId) await Company.updateOne({ _id: user.companyId }, { $set: { emailVerifiedAt: new Date() } });
    res.json({ ok: true });
  }),
);

r.post(
  "/resend-verification",
  authenticate,
  ah(async (req, res) => {
    const u = await User.findById(req.auth!.userId).lean();
    if (!u?.email) throw notFound("E-mail");
    if (u.emailVerifiedAt) return res.json({ ok: true, alreadyVerified: true });
    const m = await svc.sendVerification(u._id, (u.companyId as Types.ObjectId) ?? null, u.email, u.name);
    res.json({ ok: true, ...(!env.MAIL_ENABLED && !isProd ? { devLink: m.devLink } : {}) });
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
