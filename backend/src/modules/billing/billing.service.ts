import { DateTime } from "luxon";
import { Types } from "mongoose";
import { env } from "../../config/env";
import { logger } from "../../config/logger";
import { BillingDay, Company, Counter, Employee, Invoice, Subscription } from "../../models";
import { dateIn } from "../../utils/time";

/* ChefoTrack billing — one flat price per ACTIVE employee per month.

   - No plans, no feature tiers, no limits, and nothing is ever locked when a
     bill is unpaid. An invoice is a statement of what the month cost.
   - Billable = an employee on the list whose status is "active". Invited (not
     yet signed in), suspended, deactivated and removed employees cost nothing.
   - Prorated by day, like Google Workspace's flexible plan: an employee
     active for 10 of 31 days costs price × 10 ÷ 31.
   - Every day the server notes who was active (BillingDay, "live"). A day the
     server missed is filled in once from join/remove dates ("estimated").
   - Days inside the free trial are counted and shown but not charged. */

export const BILLABLE = { deletedAt: null, status: "active" } as const;
const round2 = (n: number) => Math.round(n * 100) / 100;

export function pricing() {
  return {
    pricePerEmployee: env.BILLING_PRICE_PER_EMPLOYEE,
    gstPercent: env.BILLING_GST_PERCENT,
    currency: "INR",
    freeTrialDays: env.BILLING_FREE_TRIAL_DAYS,
  };
}

export function seller() {
  return {
    name: env.BILLING_SELLER_NAME,
    address: env.BILLING_SELLER_ADDRESS,
    phone: env.BILLING_SELLER_PHONE,
    email: env.BILLING_SELLER_EMAIL,
    gstin: env.BILLING_GSTIN,
    upi: env.BILLING_UPI_ID,
  };
}

interface Co {
  _id: Types.ObjectId;
  timezone?: string | null;
  createdAt?: Date;
}
const tzOf = (c: Co) => c.timezone || "Asia/Kolkata";

/** Month bounds of a YYYY-MM period. */
export function monthOf(period: string) {
  const start = DateTime.fromISO(`${period}-01`);
  return { start: start.toISODate()!, end: start.endOf("month").toISODate()!, days: start.daysInMonth! };
}

/** Note today's active employees. Safe to call any number of times a day; it only adds. */
export async function recordToday(companyId: Types.ObjectId) {
  const c = await Company.findById(companyId, { timezone: 1 }).lean();
  if (!c) return;
  const day = dateIn(tzOf(c));
  const ids = (await Employee.find({ companyId, ...BILLABLE }, { _id: 1 }).lean()).map((e) => e._id);
  await BillingDay.updateOne(
    { companyId, day },
    { $addToSet: { employeeIds: { $each: ids } }, $set: { source: "live" } },
    { upsert: true },
  );
}

/** Fire-and-forget version for request handlers (an employee added or removed). */
export function noteChange(companyId: Types.ObjectId) {
  recordToday(companyId).catch((e) => logger.warn(`[billing] recordToday failed: ${(e as Error).message}`));
}

/** Make sure every day from `from` to `to` (both past days) has a record; missing ones are estimated. */
async function fillGaps(c: Co, from: string, to: string) {
  if (from > to) return;
  const tz = tzOf(c);
  const have = new Set((await BillingDay.find({ companyId: c._id, day: { $gte: from, $lte: to } }, { day: 1 }).lean()).map((d) => d.day));
  const missing: string[] = [];
  for (let d = DateTime.fromISO(from); d.toISODate()! <= to; d = d.plus({ days: 1 })) if (!have.has(d.toISODate()!)) missing.push(d.toISODate()!);
  if (!missing.length) return;
  // Everyone who could have been active in the range, including removed people.
  const people = await Employee.find(
    { companyId: c._id, status: "active", createdAt: { $lte: DateTime.fromISO(to, { zone: tz }).endOf("day").toJSDate() } },
    { _id: 1, createdAt: 1, deletedAt: 1 },
  ).lean();
  for (const day of missing) {
    const s = DateTime.fromISO(day, { zone: tz }).startOf("day").toJSDate();
    const e = DateTime.fromISO(day, { zone: tz }).endOf("day").toJSDate();
    const ids = people.filter((p) => (p.createdAt as Date) <= e && (!p.deletedAt || p.deletedAt >= s)).map((p) => p._id);
    await BillingDay.updateOne({ companyId: c._id, day }, { $setOnInsert: { employeeIds: ids, source: "estimated" } }, { upsert: true }).catch(() => undefined);
  }
}

async function trialEnd(companyId: Types.ObjectId, tz: string): Promise<string | null> {
  const sub = await Subscription.findOne({ companyId }, { trialEndsAt: 1 }).lean();
  return sub?.trialEndsAt ? dateIn(tz, sub.trialEndsAt) : null;
}

export interface Line {
  employeeId: Types.ObjectId;
  name: string;
  code: string;
  status?: string;
  days: number;
  freeDays: number;
  firstDay: string | null;
  lastDay: string | null;
  amount: number;
  /** Current month only: days still to come if they stay active. */
  projectedDays?: number;
  projectedAmount?: number;
}

/** What a month costs: per-employee lines. For the running month, counts up to today and projects the rest. */
export async function computeMonth(companyId: Types.ObjectId, period: string) {
  const c = await Company.findById(companyId, { timezone: 1, createdAt: 1 }).lean();
  if (!c) throw new Error("Company not found");
  const tz = tzOf(c);
  const { pricePerEmployee, gstPercent } = pricing();
  const m = monthOf(period);
  const today = dateIn(tz);
  const companyStart = c.createdAt ? dateIn(tz, c.createdAt as Date) : m.start;
  const from = companyStart > m.start ? companyStart : m.start;
  const lastCounted = today < m.end ? today : m.end;
  const running = today >= m.start && today <= m.end;

  if (running) await recordToday(companyId);
  const yesterday = DateTime.fromISO(today).minus({ days: 1 }).toISODate()!;
  await fillGaps(c, from, lastCounted < today ? lastCounted : yesterday);

  const days = await BillingDay.find({ companyId, day: { $gte: m.start, $lte: lastCounted } }, { day: 1, employeeIds: 1 }).sort({ day: 1 }).lean();
  const trialUntil = await trialEnd(companyId, tz); // last free day, inclusive
  const isFree = (d: string) => !!trialUntil && d <= trialUntil;

  const per = new Map<string, { days: number; free: number; first: string; last: string }>();
  for (const d of days) {
    for (const id of d.employeeIds) {
      const k = String(id);
      const x = per.get(k) ?? { days: 0, free: 0, first: d.day, last: d.day };
      if (isFree(d.day)) x.free++;
      else x.days++;
      x.last = d.day;
      per.set(k, x);
    }
  }

  const ids = [...per.keys()].map((k) => new Types.ObjectId(k));
  const people = await Employee.find({ _id: { $in: ids } }, { name: 1, code: 1, status: 1, deletedAt: 1 }).lean();
  const byId = new Map(people.map((p) => [String(p._id), p]));
  const activeNow = running ? new Set((await Employee.find({ companyId, ...BILLABLE }, { _id: 1 }).lean()).map((e) => String(e._id))) : new Set<string>();
  // Days after today until the month ends that would be charged.
  let remaining = 0;
  if (running) for (let d = DateTime.fromISO(today).plus({ days: 1 }); d.toISODate()! <= m.end; d = d.plus({ days: 1 })) if (!isFree(d.toISODate()!)) remaining++;

  const lines: Line[] = [...per.entries()].map(([k, x]) => {
    const p = byId.get(k);
    const amount = round2((pricePerEmployee * x.days) / m.days);
    const line: Line = {
      employeeId: new Types.ObjectId(k),
      name: p?.name ?? "Removed employee",
      code: p?.code ?? "",
      status: p ? (p.deletedAt ? "removed" : p.status) : "removed",
      days: x.days,
      freeDays: x.free,
      firstDay: x.first,
      lastDay: x.last,
      amount,
    };
    if (running) {
      const extra = activeNow.has(k) ? remaining : 0;
      line.projectedDays = x.days + extra;
      line.projectedAmount = round2((pricePerEmployee * (x.days + extra)) / m.days);
    }
    return line;
  });
  // Active today but not yet on any day record cannot happen (recordToday ran), so lines cover everyone.
  lines.sort((a, b) => b.days - a.days || a.name.localeCompare(b.name));

  const subtotal = round2(lines.reduce((s, l) => s + l.amount, 0));
  const gstAmount = round2((subtotal * gstPercent) / 100);
  const projectedSubtotal = running ? round2(lines.reduce((s, l) => s + (l.projectedAmount ?? l.amount), 0)) : subtotal;
  const projectedGst = round2((projectedSubtotal * gstPercent) / 100);
  return {
    period,
    periodStart: m.start,
    periodEnd: m.end,
    daysInMonth: m.days,
    countedUpTo: lastCounted,
    running,
    pricePerEmployee,
    gstPercent,
    trialEndsOn: trialUntil,
    lines,
    employees: lines.filter((l) => l.days > 0).length,
    activeNow: running ? activeNow.size : undefined,
    employeeDays: lines.reduce((s, l) => s + l.days, 0),
    freeEmployeeDays: lines.reduce((s, l) => s + l.freeDays, 0),
    subtotal,
    gstAmount,
    total: round2(subtotal + gstAmount),
    projectedTotal: round2(projectedSubtotal + projectedGst),
  };
}

/** "Bill to" block: the billing details the owner saved, else the company profile. */
export async function billTo(c: { _id: Types.ObjectId; name: string; code: string; email: string; phone: string; address?: unknown }) {
  const sub = await Subscription.findOne({ companyId: c._id }, { billing: 1 }).lean();
  const b = (sub?.billing ?? {}) as { legalName?: string; address?: string; gstin?: string; email?: string; phone?: string };
  const a = c.address as { line?: string; city?: string; state?: string; pin?: string } | undefined;
  return {
    name: b.legalName || c.name,
    code: c.code,
    email: b.email || c.email,
    phone: b.phone || c.phone,
    address: b.address || [a?.line, a?.city, a?.state, a?.pin].filter(Boolean).join(", "),
    gstin: b.gstin || "",
  };
}

async function nextNumber(period: string) {
  const key = `invoice-${period.slice(0, 4)}`;
  const c = await Counter.findOneAndUpdate({ _id: key }, { $inc: { seq: 1 } }, { new: true, upsert: true }).lean();
  return `CT-${period.replace("-", "")}-${String(c!.seq).padStart(4, "0")}`;
}

/**
 * Create (or, if still unpaid, refresh) a month's invoice. A month that costs
 * nothing gets no invoice. A paid or void invoice is never changed.
 */
export async function generateInvoice(companyId: Types.ObjectId, period: string, opts: { refresh?: boolean } = {}) {
  const existing = await Invoice.findOne({ companyId, period }).lean();
  if (existing && (existing.status !== "unpaid" || !opts.refresh)) return { invoice: existing, created: false };
  const c = await Company.findById(companyId).lean();
  if (!c) return { invoice: null, created: false };
  const tz = tzOf(c as Co);
  if (dateIn(tz) <= monthOf(period).end) throw new Error(`${period} has not ended yet.`);
  const mth = await computeMonth(companyId, period);
  if (mth.total <= 0 && !existing) return { invoice: null, created: false };
  const issuedAt = new Date();
  const doc = {
    companyId,
    period,
    periodStart: mth.periodStart,
    periodEnd: mth.periodEnd,
    daysInMonth: mth.daysInMonth,
    pricePerEmployee: mth.pricePerEmployee,
    currency: "INR",
    lines: mth.lines.map(({ projectedDays: _a, projectedAmount: _b, status: _c, ...l }) => l),
    employees: mth.employees,
    employeeDays: mth.employeeDays,
    freeEmployeeDays: mth.freeEmployeeDays,
    trialEndsOn: mth.trialEndsOn,
    subtotal: mth.subtotal,
    gstPercent: mth.gstPercent,
    gstAmount: mth.gstAmount,
    total: mth.total,
    issuedAt,
    dueOn: dateIn(tz, new Date(issuedAt.getTime() + env.BILLING_DUE_DAYS * 86400_000)),
    billTo: await billTo(c),
    seller: seller(),
  };
  if (existing) {
    const inv = await Invoice.findOneAndUpdate({ _id: existing._id, status: "unpaid" }, { $set: doc }, { new: true }).lean();
    return { invoice: inv, created: false };
  }
  try {
    const inv = await Invoice.create({ ...doc, number: await nextNumber(period), status: "unpaid" });
    return { invoice: inv.toObject(), created: true };
  } catch (e) {
    // Another worker made it first.
    if ((e as { code?: number }).code === 11000) return { invoice: await Invoice.findOne({ companyId, period }).lean(), created: false };
    throw e;
  }
}

/** Hourly job: note today's active employees everywhere and bill any month that has ended. */
export async function billingSweep() {
  const companies = await Company.find({ status: { $ne: "deactivated" } }, { _id: 1, timezone: 1, createdAt: 1 }).lean();
  let made = 0;
  for (const c of companies) {
    try {
      await recordToday(c._id);
      const tz = tzOf(c as Co);
      const last = DateTime.fromISO(dateIn(tz)).minus({ months: 1 }).toFormat("yyyy-MM");
      // Bill the month that just ended, unless the company did not exist yet.
      if (c.createdAt && dateIn(tz, c.createdAt as Date) > monthOf(last).end) continue;
      if (await Invoice.exists({ companyId: c._id, period: last })) continue;
      const r = await generateInvoice(c._id, last);
      if (r.created) made++;
    } catch (e) {
      logger.error(`[billing] company ${c._id}: ${(e as Error).message}`);
    }
  }
  return made;
}

/** Active employees per day of a month (for the usage chart). */
export async function dailyUsage(companyId: Types.ObjectId, period: string) {
  const m = monthOf(period);
  const days = await BillingDay.find({ companyId, day: { $gte: m.start, $lte: m.end } }, { day: 1, employeeIds: 1, source: 1 }).sort({ day: 1 }).lean();
  return days.map((d) => ({ day: d.day, count: d.employeeIds.length, estimated: d.source === "estimated" }));
}
