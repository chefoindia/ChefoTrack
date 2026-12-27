import { Types } from "mongoose";
import { SOCKET_EVENTS } from "@chefotrack/shared-types";
import { CompanySettings, Notification, User } from "../models";
import { emitToUser, supervisorsOf, type EmployeeRef } from "../sockets";
import { button, esc, sendMail } from "./mailer";
import { logger } from "../config/logger";
import { env } from "../config/env";

/** Rule keys in CompanySettings.notifications. */
export type RuleKey =
  | "checkIn"
  | "checkOut"
  | "zoneEnter"
  | "zoneExit"
  | "notCheckedIn"
  | "late"
  | "leaveRequest"
  | "correctionRequest"
  | "locationUnavailable"
  | "locationStale"
  | "taskSubmitted"
  | "taskOverdue"
  | "longBreak";

const RULE_DEFAULTS: Partial<Record<RuleKey, { inApp: boolean; email: boolean }>> = {
  taskSubmitted: { inApp: true, email: false },
  taskOverdue: { inApp: true, email: false },
  longBreak: { inApp: true, email: false },
};

/* Staff notifications. Recipients: the owner, admins holding notifications.view,
   and the supervisors of the employee concerned. The company's rule for the
   event decides in-app and e-mail; a rule switched off sends nothing. */
export async function notifyStaff(opts: {
  companyId: Types.ObjectId;
  rule: RuleKey;
  type: string;
  title: string;
  body: string;
  employee?: EmployeeRef | null;
  data?: Record<string, unknown>;
}) {
  try {
    const settings = await CompanySettings.findOne({ companyId: opts.companyId }, { notifications: 1, permissions: 1 }).lean();
    // A company document written before a rule existed lacks it: use that rule's default.
    const rule = (settings?.notifications as Record<string, { inApp?: boolean; email?: boolean }> | undefined)?.[opts.rule] ?? RULE_DEFAULTS[opts.rule];
    if (!rule || (!rule.inApp && !rule.email)) return 0;

    const adminsSee = ((settings?.permissions as Record<string, string[]> | undefined)?.company_admin ?? []).includes("notifications.view");
    const supSee = ((settings?.permissions as Record<string, string[]> | undefined)?.supervisor ?? []).includes("notifications.view");
    const roles = ["company_owner", ...(adminsSee ? ["company_admin"] : [])];
    const staff = await User.find({ companyId: opts.companyId, status: "active", role: { $in: roles } }, { _id: 1, name: 1, email: 1, notificationPrefs: 1 }).lean();
    const recipients = new Map(staff.map((u) => [String(u._id), u]));
    if (opts.employee && supSee) {
      const sups = await supervisorsOf(opts.employee);
      if (sups.length) {
        const supUsers = await User.find({ _id: { $in: sups }, status: "active" }, { _id: 1, name: 1, email: 1, notificationPrefs: 1 }).lean();
        for (const u of supUsers) recipients.set(String(u._id), u);
      }
    }
    if (!recipients.size) return 0;

    if (rule.inApp) {
      const docs = await Notification.insertMany(
        [...recipients.keys()].map((userId) => ({
          companyId: opts.companyId,
          userId,
          type: opts.type,
          title: opts.title,
          body: opts.body,
          data: { ...(opts.data ?? {}), employeeId: opts.employee?._id ? String(opts.employee._id) : undefined },
        })),
      );
      for (const d of docs) emitToUser(d.userId as unknown as Types.ObjectId, SOCKET_EVENTS.notificationNew, d.toObject());
    }
    if (rule.email) {
      for (const u of recipients.values()) {
        if (u.email && u.notificationPrefs?.email !== false) {
          void sendMail(u.email, `ChefoTrack: ${opts.title}`, opts.title, `<p>Dear ${esc(u.name ?? "Sir/Madam")},</p><p>${esc(opts.body)}</p>${button(`${env.OWNER_PORTAL_URL}/dashboard`, "Open ChefoTrack")}<p style="color:#6b778c;font-size:13px">You can turn these e-mails off any time in ChefoTrack under Settings, Notifications.</p>`);
        }
      }
    }
    return recipients.size;
  } catch (e) {
    logger.error(`notifyStaff(${opts.type}) failed: ${(e as Error).message}`);
    return 0;
  }
}

/** A notification for one user (e.g. the employee whose leave was decided). */
export async function notifyUser(
  companyId: Types.ObjectId | null,
  userId: Types.ObjectId,
  type: string,
  title: string,
  body: string,
  data: Record<string, unknown> = {},
) {
  const d = await Notification.create({ companyId, userId, type, title, body, data });
  emitToUser(userId, SOCKET_EVENTS.notificationNew, d.toObject());
  return d;
}
