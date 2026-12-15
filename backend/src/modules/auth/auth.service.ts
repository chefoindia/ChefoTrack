import bcrypt from "bcryptjs";
import mongoose, { Types } from "mongoose";
import { z } from "zod";
import { env } from "../../config/env";
import {
  Company,
  CompanySettings,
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
import { button, sendMail } from "../../services/mailer";
import { ensurePlans } from "../subscriptions/subscriptions.service";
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
  await ensurePlans();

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
        [{ companyId: company._id, planKey: "starter", status: "trial", trialEndsAt: new Date(Date.now() + 14 * 86400_000), history: [{ at: new Date(), planKey: "starter", status: "trial", by: "registration" }] }],
        { session },
      );
      result = { companyId: company._id, userId: user._id };
    });
    return result;
  } finally {
    await session.endSession();
  }
}

export async function sendVerification(userId: Types.ObjectId, companyId: Types.ObjectId | null, email: string, name: string) {
  const token = await issueOneTime("verify_email", userId, companyId, 48);
  const link = `${env.OWNER_PORTAL_URL}/verify-email?token=${token}`;
  return sendMail(email, "Verify your ChefoTrack e-mail", `Welcome, ${name}`, `<p>Confirm this e-mail address to finish setting up ChefoTrack.</p>${button(link, "Verify e-mail")}`, link);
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
  if (!user || !user.passwordHash) throw fail;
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
    ? await Employee.findById(user.employeeId).populate("departmentId", "name").populate("designationId", "name").lean()
    : null;
  return { user, company, employee };
}
