import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import mongoose, { Types } from "mongoose";
import { z } from "zod";
import { env } from "../../config/env";
import {
  Company,
  CompanySettings,
  EmailCode,
  Employee,
  EmployeeDevice,
  OneTimeToken,
  RefreshSession,
  Shift,
  Subscription,
  User,
} from "../../models";
import { signAccessToken, invalidateAuthCache } from "../../middleware/auth";
import { AppError, badRequest, conflict, forbidden, unauthorized } from "../../utils/errors";
import { randomToken, sha256, shortCode } from "../../utils/tokens";
import { button, sendMail, esc } from "../../services/mailer";
import { loginSchema, registerSchema } from "./auth.schemas";

export const hashPassword = (p: string) => bcrypt.hash(p, 12);

/* ---------- one-time tokens ---------- */
export async function issueOneTime(purpose: "verify_email" | "reset_password" | "invite", userId: Types.ObjectId, companyId: Types.ObjectId | null, hours: number) {
  await OneTimeToken.updateMany({ userId, purpose, usedAt: null }, { $set: { usedAt: new Date() } }); // older links stop working
  const token = randomToken();
  await OneTimeToken.create({ purpose, userId, companyId, tokenHash: sha256(token), expiresAt: new Date(Date.now() + hours * 3600_000) });
  return token;
}

export async function consumeOneTime(purpose: "verify_email" | "reset_password" | "invite", token: string) {
  const t = await OneTimeToken.findOneAndUpdate(
    { tokenHash: sha256(token), purpose, usedAt: null, expiresAt: { $gt: new Date() } },
    { $set: { usedAt: new Date() } },
    { new: true },
  );
  if (!t) throw badRequest("This link is invalid or has expired. Ask for a new one.", undefined, "TOKEN_EXPIRED");
  return t;
}

/** Look at a one-time token without using it up (e.g. to greet the person on the invitation page). */
export async function peekOneTime(purpose: "verify_email" | "reset_password" | "invite", token: string) {
  const t = await OneTimeToken.findOne({ tokenHash: sha256(token), purpose, usedAt: null, expiresAt: { $gt: new Date() } }).lean();
  if (!t) throw badRequest("This link is invalid or has expired. Ask for a new one.", undefined, "TOKEN_EXPIRED");
  return t;
}

/* ---------- four-digit e-mail codes ---------- */
export const CODE_TTL_S = 600;
export const CODE_RESEND_S = 60;
export const CODE_MAX_TRIES = 5;
type CodePurpose = "reset_password" | "verify_email";
const codeHash = (userId: Types.ObjectId, purpose: string, code: string) => sha256(`${userId}:${purpose}:${code}:${env.JWT_ACCESS_SECRET}`);

/**
 * Make a fresh 4-digit code (killing earlier ones) unless one was sent less than a minute ago.
 * Returns the code, or null when the cooldown applies (the caller then sends nothing).
 */
export async function issueCode(purpose: CodePurpose, userId: Types.ObjectId, companyId: Types.ObjectId | null): Promise<string | null> {
  const last = await EmailCode.findOne({ userId, purpose }).sort({ createdAt: -1 }).lean();
  if (last && !last.usedAt && Date.now() - new Date(last.createdAt as Date).getTime() < CODE_RESEND_S * 1000) return null;
  await EmailCode.updateMany({ userId, purpose, usedAt: null }, { $set: { usedAt: new Date() } });
  const code = String(crypto.randomInt(0, 10000)).padStart(4, "0");
  await EmailCode.create({ purpose, userId, companyId, codeHash: codeHash(userId, purpose, code), expiresAt: new Date(Date.now() + CODE_TTL_S * 1000) });
  return code;
}

/** Check a code. Wrong codes count; after 5 the code is dead. */
export async function checkCode(purpose: CodePurpose, userId: Types.ObjectId | null | undefined, code: string) {
  const expired = () => badRequest("This code has expired or was used too many times. Ask for a new code.", undefined, "OTP_EXPIRED");
  if (!userId) throw expired();
  const c = await EmailCode.findOne({ userId, purpose, usedAt: null, expiresAt: { $gt: new Date() } }).sort({ createdAt: -1 });
  if (!c || c.attempts >= CODE_MAX_TRIES) throw expired();
  const ok = crypto.timingSafeEqual(Buffer.from(c.codeHash), Buffer.from(codeHash(userId, purpose, code)));
  if (!ok) {
    c.attempts += 1;
    if (c.attempts >= CODE_MAX_TRIES) c.usedAt = new Date();
    await c.save();
    const left = CODE_MAX_TRIES - c.attempts;
    if (left <= 0) throw expired();
    throw badRequest(`Wrong code. ${left} ${left === 1 ? "try" : "tries"} left.`, { attemptsLeft: left }, "OTP_INVALID");
  }
  c.usedAt = new Date();
  await c.save();
  return c;
}

const codeBox = (code: string) =>
  `<p style="margin:20px 0;text-align:center"><span style="display:inline-block;background:#f4f7fc;border:1px solid #dde4f0;border-radius:10px;padding:12px 26px;font-size:30px;font-weight:700;letter-spacing:10px;color:#0F1B33">${code}</span></p><p>This code works for 10 minutes. Please do not share it with anyone; ChefoTech staff will never ask you for it.</p><p style="color:#6b778c;font-size:13px">If you did not ask for this code, you can safely ignore this e-mail.</p>`;

export async function mailResetCode(email: string, name: string, code: string, invited: boolean) {
  const title = invited ? "Set your ChefoTrack password" : "Reset your ChefoTrack password";
  return sendMail(email, `${code} is your ChefoTrack code`, title, `<p>Dear ${esc(name)},</p><p>${invited ? "Please use the code below to set your password and activate your ChefoTrack account." : "We received a request to reset your ChefoTrack password. Please use the code below to choose a new one."}</p>${codeBox(code)}`);
}

/* ---------- sessions ---------- */
export interface IssuedTokens {
  accessToken: string;
  refreshToken: string;
  refreshExpiresAt: Date;
}

export async function issueSession(
  user: { _id: Types.ObjectId; role: string; companyId?: Types.ObjectId | null; employeeId?: Types.ObjectId | null },
  meta: { platform: "web" | "android"; deviceId?: string | null; userAgent?: string; ip?: string },
  family = randomToken(12),
): Promise<IssuedTokens> {
  const refreshToken = randomToken(48);
  const refreshExpiresAt = new Date(Date.now() + env.REFRESH_TOKEN_DAYS * 86400_000);
  await RefreshSession.create({
    userId: user._id,
    companyId: user.companyId ?? null,
    family,
    tokenHash: sha256(refreshToken),
    platform: meta.platform,
    deviceId: meta.deviceId ?? null,
    userAgent: (meta.userAgent ?? "").slice(0, 300),
    ip: meta.ip ?? "",
    expiresAt: refreshExpiresAt,
  });
  const accessToken = signAccessToken({
    sub: String(user._id),
    role: user.role as never,
    cid: user.companyId ? String(user.companyId) : null,
    eid: user.employeeId ? String(user.employeeId) : null,
  });
  return { accessToken, refreshToken, refreshExpiresAt };
}

/** Rotate a refresh token. Presenting an already-rotated token revokes the whole family (stolen-token defence). */
export async function rotate(refreshToken: string, meta: { userAgent?: string; ip?: string }): Promise<IssuedTokens & { userId: Types.ObjectId }> {
  const s = await RefreshSession.findOne({ tokenHash: sha256(refreshToken) });
  if (!s) throw unauthorized("Session expired. Sign in again.", "REFRESH_INVALID");
  if (s.revokedAt) {
    if (s.revokedReason === "rotated") {
      await RefreshSession.updateMany({ family: s.family, revokedAt: null }, { $set: { revokedAt: new Date(), revokedReason: "reuse_detected" } });
    }
    throw unauthorized("Session expired. Sign in again.", "REFRESH_REVOKED");
  }
  if (s.expiresAt < new Date()) throw unauthorized("Session expired. Sign in again.", "REFRESH_EXPIRED");
  const user = await User.findById(s.userId, { role: 1, companyId: 1, employeeId: 1, status: 1 }).lean();
  if (!user || user.status !== "active") throw unauthorized("This account is not active.", "ACCOUNT_INACTIVE");
  if (user.companyId) {
    const c = await Company.findById(user.companyId, { status: 1 }).lean();
    if (c?.status !== "active") throw forbidden("This company account is suspended. Contact ChefoTech support.", "COMPANY_SUSPENDED");
  }
  // Atomic: only one concurrent refresh can rotate this token.
  const claimed = await RefreshSession.findOneAndUpdate(
    { _id: s._id, revokedAt: null },
    { $set: { revokedAt: new Date(), revokedReason: "rotated", lastUsedAt: new Date() } },
  );
  if (!claimed) throw unauthorized("Session expired. Sign in again.", "REFRESH_RACE");
  const issued = await issueSession(
    user as never,
    { platform: s.platform as "web" | "android", deviceId: s.deviceId, userAgent: meta.userAgent ?? s.userAgent, ip: meta.ip ?? s.ip },
    s.family,
  );
  return { ...issued, userId: user._id };
}

export async function revokeRefresh(refreshToken: string) {
  await RefreshSession.updateOne({ tokenHash: sha256(refreshToken), revokedAt: null }, { $set: { revokedAt: new Date(), revokedReason: "logout" } });
}

/* ---------- registration ---------- */
async function uniqueCompanyCode(name: string): Promise<string> {
  const letters = name.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3).padEnd(3, "X");
  for (let i = 0; i < 8; i++) {
    const code = letters + shortCode(3);
    if (!(await Company.exists({ code }))) return code;
  }
  return shortCode(8);
}

export async function registerCompany(input: z.infer<typeof registerSchema>) {
  if (await Company.exists({ email: input.companyEmail })) throw conflict("A company is already registered with this e-mail.", "COMPANY_EXISTS");
  if (await User.exists({ email: input.ownerEmail })) throw conflict("An account already uses this owner e-mail.", "EMAIL_IN_USE");
  if (await User.exists({ phone: input.ownerPhone })) throw conflict("An account already uses this owner phone number.", "PHONE_IN_USE");

  const session = await mongoose.startSession();
  try {
    let result!: { companyId: Types.ObjectId; userId: Types.ObjectId };
    await session.withTransaction(async () => {
      const [company] = await Company.create(
        [
          {
            name: input.companyName,
            code: await uniqueCompanyCode(input.companyName),
            email: input.companyEmail,
            phone: input.companyPhone,
            address: { line: input.address, city: input.city, state: input.state, pin: input.pin },
            industry: input.industry,
            timezone: input.timezone,
          },
        ],
        { session },
      );
      const [user] = await User.create(
        [
          {
            companyId: company._id,
            role: "company_owner",
            name: input.ownerName,
            email: input.ownerEmail,
            phone: input.ownerPhone,
            passwordHash: await hashPassword(input.password),
            status: "active",
            passwordChangedAt: new Date(),
          },
        ],
        { session },
      );
      company.ownerUserId = user._id;
      await company.save({ session });
      await CompanySettings.create([{ companyId: company._id }], { session });
      await Shift.create(
        [{ companyId: company._id, name: "General shift", start: input.shiftStart, end: input.shiftEnd, isDefault: true }],
        { session },
      );
      await Subscription.create(
        [{ companyId: company._id, planKey: "per_employee", status: "trial", trialEndsAt: new Date(Date.now() + env.BILLING_FREE_TRIAL_DAYS * 86400_000), history: [{ at: new Date(), planKey: "per_employee", status: "trial", by: "registration" }] }],
        { session },
      );
      result = { companyId: company._id, userId: user._id };
    });
    return result;
  } finally {
    await session.endSession();
  }
}

/** Verification mail: a 4-digit code and, as a fallback, a link. `code` is null when the 60 s cooldown applies. */
export async function sendVerification(userId: Types.ObjectId, companyId: Types.ObjectId | null, email: string, name: string) {
  const code = await issueCode("verify_email", userId, companyId);
  if (!code) return { sent: false, devLink: undefined, code: null as string | null, cooldown: true };
  const token = await issueOneTime("verify_email", userId, companyId, 48);
  const link = `${env.OWNER_PORTAL_URL}/verify-email?token=${token}`;
  const m = await sendMail(
    email,
    `${code} is your ChefoTrack verification code`,
    `Welcome to ChefoTrack`,
    `<p>Dear ${esc(name)},</p><p>Thank you for creating your ChefoTrack account. We are delighted to have you with us. To keep your account safe, please confirm your e-mail address by entering this code in ChefoTrack:</p>${codeBox(code)}<p>Or confirm with one click:</p>${button(link, "Confirm my e-mail")}<p>Once your e-mail is confirmed, we will send you your welcome letter and joining kit.</p>`,
    link,
    { preheader: `Your verification code is ${code}. Confirm your e-mail to get your welcome kit.` },
  );
  return { ...m, code, cooldown: false };
}

/* ---------- login ---------- */
const LOCK_AFTER = 5;
const LOCK_MINUTES = 15;

export async function login(input: z.infer<typeof loginSchema>) {
  const id = input.identifier.trim();
  let user;
  if (id.includes("@")) {
    user = await User.findOne({ email: id.toLowerCase() }).select("+passwordHash");
  } else if (/^\+?\d{10,15}$/.test(id.replace(/[\s-]/g, ""))) {
    user = await User.findOne({ phone: id.replace(/[\s-]/g, "") }).select("+passwordHash");
  } else {
    if (!input.companyCode) throw badRequest("Enter your company code with your employee ID.", undefined, "COMPANY_CODE_REQUIRED");
    const company = await Company.findOne({ code: input.companyCode }, { _id: 1 }).lean();
    const emp = company ? await Employee.findOne({ companyId: company._id, code: id.toUpperCase(), deletedAt: null }, { userId: 1 }).lean() : null;
    user = emp?.userId ? await User.findById(emp.userId).select("+passwordHash") : null;
  }
  const fail = unauthorized("Incorrect login details.", "BAD_CREDENTIALS");
  if (!user) throw fail;
  // No password yet (new invitation, or the employer reset it): say so, so the person knows to use the link.
  if (!user.passwordHash) {
    if (user.status === "invited") throw forbidden("Set your password from the link your employer sent you first.", "NOT_ACTIVATED");
    throw fail;
  }
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    throw new AppError(429, "ACCOUNT_LOCKED", `Too many attempts. Try again after ${Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000)} minutes.`);
  }
  const ok = await bcrypt.compare(input.password, user.passwordHash);
  if (!ok) {
    const failed = (user.failedLogins ?? 0) + 1;
    await User.updateOne(
      { _id: user._id },
      { $set: { failedLogins: failed >= LOCK_AFTER ? 0 : failed, lockedUntil: failed >= LOCK_AFTER ? new Date(Date.now() + LOCK_MINUTES * 60000) : null } },
    );
    throw fail;
  }
  if (user.status === "invited") throw forbidden("Activate your account from the invitation first.", "NOT_ACTIVATED");
  if (user.status !== "active") throw forbidden("This account is suspended. Contact your company administrator.", "ACCOUNT_SUSPENDED");
  if (user.role === "employee" && input.platform !== "android") {
    throw forbidden("Employees sign in with the ChefoTrack Field app.", "USE_FIELD_APP");
  }
  if (user.role !== "employee" && input.platform === "android") {
    throw forbidden("ChefoTrack Field is for employees. Owners sign in at the ChefoTrack Owner portal.", "USE_OWNER_PORTAL");
  }
  if (user.companyId) {
    const c = await Company.findById(user.companyId, { status: 1 }).lean();
    if (c?.status !== "active") throw forbidden("This company account is suspended. Contact ChefoTech support.", "COMPANY_SUSPENDED");
  }
  if (user.role === "employee") {
    const emp = await Employee.findById(user.employeeId, { status: 1, deletedAt: 1 }).lean();
    if (!emp || emp.deletedAt || emp.status !== "active") throw forbidden("Your employee account is not active.", "EMPLOYEE_INACTIVE");
    if (input.deviceId) {
      await EmployeeDevice.updateOne(
        { employeeId: user.employeeId, deviceId: input.deviceId },
        {
          $set: { companyId: user.companyId, userId: user._id, lastSeenAt: new Date(), revokedAt: null, ...(input.device ?? {}) },
        },
        { upsert: true },
      );
    }
  }
  await User.updateOne({ _id: user._id }, { $set: { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() } });
  return user;
}

export async function changePassword(userId: Types.ObjectId, current: string, next: string) {
  const u = await User.findById(userId).select("+passwordHash");
  if (!u?.passwordHash || !(await bcrypt.compare(current, u.passwordHash))) throw badRequest("Current password is incorrect.", undefined, "BAD_PASSWORD");
  u.passwordHash = await hashPassword(next);
  u.passwordChangedAt = new Date();
  await u.save();
  invalidateAuthCache(String(userId));
}

/** Everything the client needs about the signed-in user. */
export async function me(userId: Types.ObjectId) {
  const user = await User.findById(userId, { passwordHash: 0 }).lean();
  if (!user) throw unauthorized();
  const company = user.companyId ? await Company.findById(user.companyId).lean() : null;
  const employee = user.employeeId
    ? await Employee.findById(user.employeeId)
        // Same shape as GET /me/profile: the Android app reads every reference as {_id, name, …};
        // a bare id string here made sign-in fail for employees with a supervisor, shift or zone.
        .populate("departmentId", "name")
        .populate("designationId", "name")
        .populate("supervisorUserId", "name email role")
        .populate("zoneIds", "name type active")
        .populate("shiftId", "name start end")
        .lean()
    : null;
  return { user, company, employee };
}
