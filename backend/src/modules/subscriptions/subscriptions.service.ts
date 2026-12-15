import type { NextFunction, Request, Response } from "express";
import { Types } from "mongoose";
import { Employee, Plan, Subscription, User, Zone } from "../../models";
import { paymentRequired } from "../../utils/errors";

/* Plans are data, not code: ChefoTech edits names, limits and prices in the
   Super Admin panel. These three are created once if the collection is empty,
   with NO price — a price is never hardcoded. */
const DEFAULT_PLANS = [
  { key: "starter", name: "Starter", sort: 1, description: "Small teams getting started", limits: { maxEmployees: 25, maxSupervisors: 3, maxZones: 5, historyRetentionDays: 30, reports: true, advancedAnalytics: false, exports: true } },
  { key: "professional", name: "Professional", sort: 2, description: "Growing field teams", limits: { maxEmployees: 200, maxSupervisors: 20, maxZones: 50, historyRetentionDays: 90, reports: true, advancedAnalytics: true, exports: true } },
  { key: "enterprise", name: "Enterprise", sort: 3, description: "Large organisations", limits: { maxEmployees: 100000, maxSupervisors: 10000, maxZones: 10000, historyRetentionDays: 365, reports: true, advancedAnalytics: true, exports: true } },
];

let ensured = false;
export async function ensurePlans() {
  if (ensured) return;
  if ((await Plan.estimatedDocumentCount()) === 0) {
    await Plan.insertMany(DEFAULT_PLANS).catch(() => undefined); // a concurrent boot may have inserted them
  }
  ensured = true;
}

export interface Limits {
  maxEmployees: number;
  maxSupervisors: number;
  maxZones: number;
  historyRetentionDays: number;
  reports: boolean;
  advancedAnalytics: boolean;
  exports: boolean;
}

export async function entitlements(companyId: Types.ObjectId): Promise<{ planKey: string; status: string; limits: Limits }> {
  await ensurePlans();
  const sub = await Subscription.findOne({ companyId }).lean();
  const plan = await Plan.findOne({ key: sub?.planKey ?? "starter" }).lean();
  const limits = (plan?.limits ?? DEFAULT_PLANS[0].limits) as Limits;
  let status = sub?.status ?? "trial";
  if (status === "trial" && sub?.trialEndsAt && sub.trialEndsAt < new Date()) status = "past_due";
  return { planKey: sub?.planKey ?? "starter", status, limits };
}

export async function assertEmployeeCapacity(companyId: Types.ObjectId, adding = 1) {
  const { limits, planKey } = await entitlements(companyId);
  const n = await Employee.countDocuments({ companyId, deletedAt: null, status: { $ne: "inactive" } });
  if (n + adding > limits.maxEmployees) {
    throw paymentRequired(`Your ${planKey} plan allows ${limits.maxEmployees} employees. Upgrade to add more.`, "PLAN_EMPLOYEE_LIMIT");
  }
}

export async function assertZoneCapacity(companyId: Types.ObjectId) {
  const { limits, planKey } = await entitlements(companyId);
  const n = await Zone.countDocuments({ companyId, deletedAt: null });
  if (n + 1 > limits.maxZones) throw paymentRequired(`Your ${planKey} plan allows ${limits.maxZones} zones. Upgrade to add more.`, "PLAN_ZONE_LIMIT");
}

export async function assertSupervisorCapacity(companyId: Types.ObjectId) {
  const { limits, planKey } = await entitlements(companyId);
  const n = await User.countDocuments({ companyId, role: "supervisor", status: { $ne: "inactive" } });
  if (n + 1 > limits.maxSupervisors) {
    throw paymentRequired(`Your ${planKey} plan allows ${limits.maxSupervisors} supervisors. Upgrade to add more.`, "PLAN_SUPERVISOR_LIMIT");
  }
}

/** Route guard for plan features (exports, reports, advanced analytics). */
export const requireFeature =
  (feature: "reports" | "exports" | "advancedAnalytics") => async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const { limits, planKey } = await entitlements(req.auth!.companyId!);
      if (!limits[feature]) throw paymentRequired(`Your ${planKey} plan does not include ${feature}.`, "PLAN_FEATURE");
      next();
    } catch (e) {
      next(e);
    }
  };
