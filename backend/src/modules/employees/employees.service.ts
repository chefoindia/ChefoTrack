import { Types } from "mongoose";
import { env } from "../../config/env";
import { Company, Employee, RefreshSession, User } from "../../models";
import { invalidateAuthCache } from "../../middleware/auth";
import { button, sendMail, esc } from "../../services/mailer";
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
export async function sendInvitation(
  user: { _id: Types.ObjectId; name: string; email?: string | null; companyId: Types.ObjectId },
  employeeCode?: string,
  reason: "invite" | "reset" = "invite",
): Promise<Invitation> {
  const company = await Company.findById(user.companyId, { name: 1, code: 1 }).lean();
  if (!company) throw notFound("Company");
  const hours = 72;
  const token = await issueOneTime("invite", user._id, user.companyId, hours);
  // On a phone with ChefoTrack Field installed this link opens the app (Android App Links); otherwise the website.
  const link = `${env.OWNER_PORTAL_URL}/activate?token=${token}`;
  const getApp = `${env.OWNER_PORTAL_URL}/get-app?c=${encodeURIComponent(company.code)}`;
  let emailed = false;
  if (user.email) {
    const signIn = employeeCode
      ? `<p>Sign in to ChefoTrack Field with this e-mail, or with company code <b>${esc(company.code)}</b> and employee ID <b>${esc(employeeCode)}</b>.</p>`
      : `<p>Then sign in at <a href="${env.OWNER_PORTAL_URL}/login">${env.OWNER_PORTAL_URL}</a>.</p>`;
    const steps = employeeCode
      ? `<ol><li>Install <b>ChefoTrack Field</b> from Google Play: <a href="${getApp}">${getApp}</a></li><li>Tap the button below on your phone and choose a password. You are signed in straight away.</li></ol>`
      : "";
    const reset = reason === "reset";
    const m = await sendMail(
      user.email,
      reset ? `${company.name} reset your ChefoTrack password` : `${company.name} invited you to ChefoTrack`,
      reset ? "Choose a new password" : `You are invited to join ${esc(company.name)} on ChefoTrack`,
      (reset
        ? `<p>Dear ${esc(user.name)},</p><p><b>${esc(company.name)}</b> has reset the password of your ChefoTrack account. Your old password no longer works. Please choose a new one with the button below.</p>`
        : `<p>Dear ${esc(user.name)},</p><p><b>${esc(company.name)}</b> uses ChefoTrack for attendance and field work, and has invited you to join. Welcome to the team.</p>${steps}`) +
        `${button(link, reset ? "Choose a new password" : "Set my password")}${signIn}<p>This link is valid for ${hours} hours and works once. If it expires, please ask ${esc(company.name)} to send a new one.</p>`,
      link,
    );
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
