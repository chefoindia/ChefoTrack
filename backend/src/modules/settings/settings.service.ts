import { Types } from "mongoose";
import { Company, CompanySettings, Shift, type SettingsDoc, type ShiftDoc } from "../../models";
import type { NextFunction, Request, Response } from "express";
import { hm } from "../../utils/time";
import { forbidden } from "../../utils/errors";

/* Company settings are read on every check-in and every location batch, so they
   are cached briefly in-process; every write calls invalidateSettings. */
type Entry = { at: number; settings: SettingsDoc; tz: string };
const cache = new Map<string, Entry>();
const TTL = 15_000;

export function invalidateSettings(companyId: Types.ObjectId | string) {
  cache.delete(String(companyId));
}

export async function loadSettings(companyId: Types.ObjectId): Promise<{ settings: SettingsDoc; tz: string }> {
  const k = String(companyId);
  const hit = cache.get(k);
  if (hit && Date.now() - hit.at < TTL) return hit;
  let settings = await CompanySettings.findOne({ companyId });
  if (!settings) settings = await CompanySettings.create({ companyId });
  const company = await Company.findById(companyId, { timezone: 1 }).lean();
  const e = { at: Date.now(), settings, tz: company?.timezone ?? "Asia/Kolkata" };
  cache.set(k, e);
  return e;
}

/** The shift that applies to an employee: their own, else the company default, else the first. */
export async function shiftForEmployee(companyId: Types.ObjectId, shiftId?: Types.ObjectId | null): Promise<ShiftDoc | null> {
  if (shiftId) {
    const s = await Shift.findOne({ _id: shiftId, companyId });
    if (s) return s;
  }
  return (await Shift.findOne({ companyId, isDefault: true })) ?? (await Shift.findOne({ companyId }).sort({ createdAt: 1 }));
}

export const isOvernight = (s: { start: string; end: string }) => hm(s.end) <= hm(s.start);


export type FeatureName = "leaves" | "breaks" | "sops" | "corrections" | "tasks";
export const FEATURE_LABEL: Record<FeatureName, string> = { leaves: "Leave requests", breaks: "Breaks", sops: "SOPs", corrections: "Attendance corrections", tasks: "Tasks" };

/** The Employee tracking module as a whole. Off: check-in, tracking and every employee feature stop. */
export function workforceOn(settings: SettingsDoc): boolean {
  return (settings as unknown as { features?: { workforce?: boolean } }).features?.workforce !== false;
}

/** Live location sharing during duty: needs the Employee tracking module and its tracking switch. */
export function trackingOn(settings: SettingsDoc): boolean {
  return workforceOn(settings) && (settings as unknown as { features?: { tracking?: boolean } }).features?.tracking !== false;
}

export function featureOn(settings: SettingsDoc, f: FeatureName): boolean {
  if (!workforceOn(settings)) return false;
  const features = (settings as unknown as { features?: Record<string, unknown> }).features;
  // Breaks are opt-in: not shown to employees until the owner turns them on. The rest count as on
  // when a document written before the switches existed lacks them.
  // Tasks are opt-in too: off until the owner switches them on.
  if (f === "breaks" || f === "tasks") return features?.[f] === true;
  return features?.[f] !== false;
}

/** Refuses an employee route when the company has turned the feature off. */
export function requireFeature(f: FeatureName) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const companyId = req.auth?.companyId;
    if (!companyId) return next();
    loadSettings(companyId as Types.ObjectId)
      .then(({ settings }) =>
        featureOn(settings, f) ? next() : next(forbidden(`${FEATURE_LABEL[f]} are turned off by your company.`, "FEATURE_DISABLED")),
      )
      .catch(next);
  };
}
