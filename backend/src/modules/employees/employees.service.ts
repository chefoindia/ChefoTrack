import { Types } from "mongoose";
import { env } from "../../config/env";
import { Company, Employee, RefreshSession, User } from "../../models";
import { invalidateAuthCache } from "../../middleware/auth";
import { button, sendMail } from "../../services/mailer";
import { conflict, notFound } from "../../utils/errors";
import { issueOneTime } from "../auth/auth.service";

export interface Invitation {
  link: string;
  companyCode: string;
  employeeCode?: string;
  emailed: boolean;
  expiresInHours: number;
}

/** Make (or re-make) an invitation. The link is returned so the owner can share it by WhatsApp/SMS when there is no e-mail. */
export async function sendInvitation(user: { _id: Types.ObjectId; name: string; email?: string | null; companyId: Types.ObjectId }, employeeCode?: string): Promise<Invitation> {
  const company = await Company.findById(user.companyId, { name: 1, code: 1 }).lean();
  if (!company) throw notFound("Company");
  const hours = 72;
  const token = await issueOneTime("invite", user._id, user.companyId, hours);
  const link = `${env.OWNER_PORTAL_URL}/activate?token=${token}`;
  let emailed = false;
  if (user.email) {
    const howToLogin = employeeCode
      ? `<p>After you set your password, install <b>ChefoTrack Field</b> and sign in with company code <b>${company.code}</b> and employee ID <b>${employeeCode}</b> (or your e-mail).</p>`
      : `<p>After you set your password, sign in at <a href="${env.OWNER_PORTAL_URL}/login">${env.OWNER_PORTAL_URL}</a>.</p>`;
    const m = await sendMail(user.email, `${company.name} invited you to ChefoTrack`, `Hello ${user.name}`, `<p>${company.name} uses ChefoTrack for attendance and field work.</p>${howToLogin}${button(link, "Activate your account")}<p>This invitation is valid for ${hours} hours.</p>`, link);
    emailed = m.sent;
  }
  return { link, companyCode: company.code, employeeCode, emailed, expiresInHours: hours };
}

/** Make sure an e-mail / phone is not already another login. */
export async function assertLoginFree(email?: string | null, phone?: string | null, exceptUserId?: Types.ObjectId | null) {
  const ex = exceptUserId ? { _id: { $ne: exceptUserId } } : {};
  if (email && (await User.exists({ email, ...ex }))) throw conflict("Another account already uses this e-mail.", "EMAIL_IN_USE");
  if (phone && (await User.exists({ phone, ...ex }))) throw conflict("Another account already uses this phone number.", "PHONE_IN_USE");
}

export async function revokeUserSessions(userId: Types.ObjectId, reason: string) {
  await RefreshSession.updateMany({ userId, revokedAt: null }, { $set: { revokedAt: new Date(), revokedReason: reason } });
  invalidateAuthCache(String(userId));
}

export async function employeeView(companyId: Types.ObjectId, id: string | Types.ObjectId) {
  const e = await Employee.findOne({ _id: id, companyId, deletedAt: null })
    .populate("departmentId", "name")
    .populate("designationId", "name")
    .populate("supervisorUserId", "name email role")
    .populate("zoneIds", "name type active")
    .populate("shiftId", "name start end")
    .lean();
  if (!e) throw notFound("Employee");
  return e;
}
