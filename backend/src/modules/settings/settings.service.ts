import { Types } from "mongoose";
import { Company, CompanySettings, Shift, type SettingsDoc, type ShiftDoc } from "../../models";
import { hm } from "../../utils/time";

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
