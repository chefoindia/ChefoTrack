/* Fixes made together:
   A. Quotation & Billing actions where the portal and the server asked for different permissions:
      customer statement, recording the customer's rejection, taking money off an invoice.
   B. ChefoTrack billing details: an optional GSTIN, checked, printed in the bill's "Bill to".
   C. A deactivated company gets one final ChefoTrack bill for the days up to deactivation, then none.
   D. A new company's admin does not have "Change company settings" by default (left as designed). */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import mongoose, { Types } from "mongoose";
import { DateTime } from "luxon";
import { env } from "../src/config/env";
import { connectDatabase } from "../src/database/connect";
import { createApp } from "../src/app";
import { BillingDay, Company, Employee, Invoice, Subscription } from "../src/models";
import { DEFAULT_ROLE_PERMISSIONS } from "../src/models/settings";
import { billingSweep, computeMonth, generateInvoice, monthOf, pricing } from "../src/modules/billing/billing.service";

const app = createApp();
const api = () => request(app);
const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
const tokenFrom = (link: string) => new URL(link).searchParams.get("token")!;

const CH = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
/** A GSTIN with a correct check digit, for a state and PAN. */
function gstin(state: string, pan: string) {
  const body = `${state}${pan}1Z`;
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const p = CH.indexOf(body[i]) * (i % 2 ? 2 : 1);
    sum += Math.floor(p / 36) + (p % 36);
  }
  return body + CH[(36 - (sum % 36)) % 36];
}

const S: Record<string, string> = {};
const TZ = "Asia/Kolkata";
const today = () => DateTime.now().setZone(TZ);
/** The month that has just ended (YYYY-MM), in company time. */
const lastMonth = () => today().minus({ months: 1 }).toFormat("yyyy-MM");

beforeAll(async () => {
  await connectDatabase(env.MONGODB_URI);
  await mongoose.connection.db!.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
});

afterAll(async () => {
  await mongoose.connection.db?.dropDatabase().catch(() => undefined);
  await mongoose.disconnect();
});

async function register(tag: string) {
  const r = await api().post("/api/v1/auth/company/register").send({
    companyName: `${tag} Services`, companyEmail: `office@${tag}.test`, companyPhone: `9${String(Math.floor(Math.random() * 1e9)).padStart(9, "0")}`,
    ownerName: `${tag} Owner`, ownerEmail: `owner@${tag}.test`, ownerPhone: `8${String(Math.floor(Math.random() * 1e9)).padStart(9, "0")}`,
    password: "Owner@1234", confirmPassword: "Owner@1234", city: "Bhubaneswar", state: "Odisha",
    timezone: TZ, shiftStart: "09:00", shiftEnd: "18:00",
  });
  expect(r.status).toBe(201);
  const me = await api().get("/api/v1/auth/me").set(auth(r.body.accessToken));
  return { token: r.body.accessToken as string, companyId: new Types.ObjectId(String(me.body.company._id ?? me.body.company.id)) };
}

async function staff(owner: string, name: string, email: string, role: string) {
  const u = await api().post("/api/v1/users").set(auth(owner)).send({ name, email, role });
  expect(u.status).toBe(201);
  await api().post("/api/v1/employees/activate").send({ token: tokenFrom(u.body.invitation.link), password: "Staff@1234", confirmPassword: "Staff@1234" });
  const l = await api().post("/api/v1/auth/login").send({ identifier: email, password: "Staff@1234" });
  expect(l.status).toBe(200);
  return l.body.accessToken as string;
}

/** A company that has existed (and an active employee) since three months ago, with the free trial over. */
async function backdate(companyId: Types.ObjectId, owner: string, code: string) {
  const since = today().minus({ months: 3 }).startOf("month").toJSDate();
  await Company.collection.updateOne({ _id: companyId }, { $set: { createdAt: since } });
  await Subscription.updateOne({ companyId }, { $set: { trialEndsAt: since } });
  const e = await api().post("/api/v1/employees").set(auth(owner)).send({ name: `Field ${code}`, code, email: `${code.toLowerCase()}@field.test`, sendInvite: false });
  expect(e.body.error ?? null).toBeNull();
  expect(e.status).toBe(201);
  const id = new Types.ObjectId(String(e.body.employee._id));
  await Employee.collection.updateOne({ _id: id }, { $set: { status: "active", createdAt: since } });
  return id;
}

describe("A. portal and server agree on Quotation & Billing permissions", () => {
  it("setup: billing on, a customer, an issued invoice, a sent quotation, an accountant, a manager and a supervisor", async () => {
    const a = await register("alpha");
    S.owner = a.token;
    S.companyA = String(a.companyId);
    const on = await api().post("/api/v1/settings/onboarding/modules").set(auth(S.owner)).send({ billing: true, acceptCharges: true });
    expect(on.status).toBe(200);
    const st = await api()
      .patch("/api/v1/business/settings")
      .set(auth(S.owner))
      .send({ gstin: gstin("21", "AAACA1234C"), legalName: "Alpha Services Pvt Ltd" });
    expect(st.status).toBe(200);
    const c = await api()
      .post("/api/v1/business/customers")
      .set(auth(S.owner))
      .send({ name: "Kalinga Hotels", phone: "9876543210", billingAddress: { line: "Plot 1", city: "Bhubaneswar", state: "Odisha", pin: "751001" } });
    expect(c.status).toBe(201);
    S.cust = c.body.customer._id;
    const d = await api().post("/api/v1/business/invoices").set(auth(S.owner)).send({ customerId: S.cust, items: [{ name: "AC service", quantity: 1, rate: 100000, taxRateBp: 1800 }] });
    expect(d.status).toBe(201);
    S.inv = d.body.invoice._id;
    expect((await api().post(`/api/v1/business/invoices/${S.inv}/issue`).set(auth(S.owner)).send({})).status).toBe(200);
    S.acc = await staff(S.owner, "Ankit Accounts", "ankit@alpha.test", "accountant");
    S.mgr = await staff(S.owner, "Mona Manager", "mona@alpha.test", "manager");
    S.sup = await staff(S.owner, "Sunil Supervisor", "sunil@alpha.test", "supervisor");
  });

  it("1. customer statement: anyone who sees invoices or payments (the portal shows the tab on the same rule)", async () => {
    const path = `/api/v1/business/customers/${S.cust}/statement`;
    // Manager: invoices.view + payments.view, no finance.reports. Used to be hidden in the portal although allowed.
    expect(DEFAULT_ROLE_PERMISSIONS.manager).not.toContain("finance.reports");
    expect((await api().get(path).set(auth(S.mgr))).status).toBe(200);
    expect((await api().get(path).set(auth(S.acc))).status).toBe(200);
    // Supervisor: neither.
    expect((await api().get(path).set(auth(S.sup))).status).toBe(403);
  });

  it("2. recording the customer's rejection needs quotations.approve, like recording their approval", async () => {
    const mk = async () => {
      const q = await api().post("/api/v1/business/quotations").set(auth(S.owner)).send({ customerId: S.cust, items: [{ name: "AMC visit", quantity: 1, rate: 150000, taxRateBp: 1800 }] });
      expect(q.status).toBe(201);
      expect((await api().post(`/api/v1/business/quotations/${q.body.quotation._id}/mark-sent`).set(auth(S.owner)).send({})).status).toBe(200);
      return q.body.quotation._id as string;
    };
    const q1 = await mk();
    // Accountant: quotations.view only.
    expect((await api().post(`/api/v1/business/quotations/${q1}/reject`).set(auth(S.acc)).send({ reason: "Too costly" })).status).toBe(403);
    // Manager has quotations.approve by default.
    const ok = await api().post(`/api/v1/business/quotations/${q1}/reject`).set(auth(S.mgr)).send({ reason: "Too costly" });
    expect(ok.status).toBe(200);
    expect(ok.body.quotation.status).toBe("rejected");

    // quotations.manage alone is not enough; quotations.approve alone is.
    const q2 = await mk();
    const perms = await api()
      .patch("/api/v1/settings/permissions")
      .set(auth(S.owner))
      .send({
        manager: DEFAULT_ROLE_PERMISSIONS.manager.filter((p) => p !== "quotations.approve"),
        accountant: [...DEFAULT_ROLE_PERMISSIONS.accountant, "quotations.approve"],
      });
    expect(perms.status).toBe(200);
    expect((await api().post(`/api/v1/business/quotations/${q2}/reject`).set(auth(S.mgr)).send({})).status).toBe(403);
    expect((await api().post(`/api/v1/business/quotations/${q2}/reject`).set(auth(S.acc)).send({})).status).toBe(200);
    await api().patch("/api/v1/settings/permissions").set(auth(S.owner)).send({ manager: DEFAULT_ROLE_PERMISSIONS.manager, accountant: DEFAULT_ROLE_PERMISSIONS.accountant }).expect(200);
  });

  it("3. taking money off an invoice needs payments.confirm; payments.record is not enough", async () => {
    const p = await api().post("/api/v1/business/payments").set(auth(S.owner)).send({ customerId: S.cust, amount: 50000, method: "cash", allocations: [{ invoiceId: S.inv, amount: 50000 }] });
    expect(p.status).toBe(201);
    const pay = p.body.payment;
    const allocationId = pay.allocations[0]._id;
    // Manager records payments but cannot confirm them.
    expect(DEFAULT_ROLE_PERMISSIONS.manager).toContain("payments.record");
    expect(DEFAULT_ROLE_PERMISSIONS.manager).not.toContain("payments.confirm");
    const no = await api().post(`/api/v1/business/payments/${pay._id}/unallocate`).set(auth(S.mgr)).send({ allocationId, reason: "Wrong invoice" });
    expect(no.status).toBe(403);
    const yes = await api().post(`/api/v1/business/payments/${pay._id}/unallocate`).set(auth(S.acc)).send({ allocationId, reason: "Wrong invoice" });
    expect(yes.status).toBe(200);
    expect(yes.body.payment.allocations[0].releasedAmount).toBe(50000);
  });
});

describe("B. GSTIN in ChefoTrack billing details", () => {
  it("an invalid GSTIN is refused; a valid one is saved and printed on unpaid bills", async () => {
    const companyId = new Types.ObjectId(S.companyA);
    await backdate(companyId, S.owner, "B1");
    const made = await generateInvoice(companyId, lastMonth());
    expect(made.invoice).toBeTruthy();
    const invId = String(made.invoice!._id);
    expect(made.invoice!.billTo?.gstin ?? "").toBe("");

    const good = gstin("21", "AAACA1234C");
    const bad = good.slice(0, 14) + (good[14] === "0" ? "1" : "0"); // right shape, wrong check digit
    const refused = await api().put("/api/v1/billing/profile").set(auth(S.owner)).send({ gstin: bad });
    expect(refused.status).toBe(400);
    expect((await api().put("/api/v1/billing/profile").set(auth(S.owner)).send({ gstin: "NOT-A-GSTIN" })).status).toBe(400);

    const saved = await api().put("/api/v1/billing/profile").set(auth(S.owner)).send({ legalName: "Alpha Services Pvt Ltd", gstin: good.toLowerCase() });
    expect(saved.status).toBe(200);
    const prof = await api().get("/api/v1/billing/profile").set(auth(S.owner));
    expect(prof.body.profile.gstin).toBe(good);
    expect(prof.body.effective.gstin).toBe(good);

    const view = await api().get(`/api/v1/billing/invoices/${invId}`).set(auth(S.owner));
    expect(view.status).toBe(200);
    expect(view.body.invoice.billTo).toMatchObject({ name: "Alpha Services Pvt Ltd", gstin: good });

    // An admin can read but not change billing details.
    const admin = await staff(S.owner, "Asha Admin", "asha@alpha.test", "company_admin");
    expect((await api().put("/api/v1/billing/profile").set(auth(admin)).send({ gstin: "" })).status).toBe(403);
    S.admin = admin;

    // Clearing it takes it off unpaid bills again.
    await api().put("/api/v1/billing/profile").set(auth(S.owner)).send({ legalName: "Alpha Services Pvt Ltd", gstin: "" }).expect(200);
    expect((await Invoice.findById(invId).lean())!.billTo?.gstin).toBe("");
  });
});

describe("C. a deactivated company is billed once for its final, partial month", () => {
  it("the final month counts the days up to the deactivation day; no later month is billed", async () => {
    const c = await register("charlie");
    const emp = await backdate(c.companyId, c.token, "C1");
    const period = lastMonth();
    const m = monthOf(period);
    const endDay = DateTime.fromISO(m.start).plus({ days: 9 }).toISODate()!; // the 10th

    // The owner deactivates (today's usage is noted first) ...
    const off = await api().post("/api/v1/settings/deactivate").set(auth(c.token)).send({ password: "Owner@1234", confirm: "DEACTIVATE" });
    expect(off.status).toBe(200);
    const todayRec = await BillingDay.findOne({ companyId: c.companyId, day: today().toISODate()! }).lean();
    expect(todayRec?.employeeIds.map(String)).toContain(String(emp));
    // ... and we pretend it happened on the 10th of last month, at noon.
    await Company.collection.updateOne({ _id: c.companyId }, { $set: { deactivatedAt: DateTime.fromISO(`${endDay}T12:00`, { zone: TZ }).toJSDate() } });
    // A day recorded after deactivation must not count.
    const after = DateTime.fromISO(m.start).plus({ days: 19 }).toISODate()!;
    await BillingDay.updateOne({ companyId: c.companyId, day: after }, { $set: { employeeIds: [emp], source: "live" } }, { upsert: true });

    // Not billed before this fix: the sweep skipped deactivated companies.
    await billingSweep();
    const bills = await Invoice.find({ companyId: c.companyId }).lean();
    expect(bills).toHaveLength(1);
    const inv = bills[0];
    expect(inv.period).toBe(period);
    expect(inv.employeeDays).toBe(10);
    expect(inv.lines).toHaveLength(1);
    expect(inv.lines[0]).toMatchObject({ days: 10, freeDays: 0, firstDay: m.start, lastDay: endDay });
    const price = pricing().pricePerEmployee;
    expect(inv.subtotal).toBeCloseTo(Math.round(((price * 10) / m.days) * 100) / 100, 2);

    // Running the sweep again does not bill it twice.
    await billingSweep();
    await billingSweep();
    expect(await Invoice.countDocuments({ companyId: c.companyId })).toBe(1);

    // This month (after deactivation) costs nothing, though the employee is still "active" and today was recorded.
    const now = await computeMonth(c.companyId, today().toFormat("yyyy-MM"));
    expect(now.running).toBe(false);
    expect(now.employeeDays).toBe(0);
    expect(now.total).toBe(0);
    expect(now.projectedTotal).toBe(0);
  });

  it("a company deactivated before last month gets no bill for last month", async () => {
    const d = await register("delta");
    await backdate(d.companyId, d.token, "D1");
    const before = monthOf(today().minus({ months: 2 }).toFormat("yyyy-MM"));
    const endDay = DateTime.fromISO(before.start).plus({ days: 9 }).toISODate()!;
    await Company.collection.updateOne(
      { _id: d.companyId },
      { $set: { status: "deactivated", deactivatedAt: DateTime.fromISO(`${endDay}T12:00`, { zone: TZ }).toJSDate() } },
    );
    await billingSweep();
    expect(await Invoice.countDocuments({ companyId: d.companyId, period: lastMonth() })).toBe(0);
    // Even when asked directly, last month is empty.
    const r = await generateInvoice(d.companyId, lastMonth());
    expect(r.invoice).toBeNull();
    // Its final month still is billable (10 days), if it was missed.
    const fin = await computeMonth(d.companyId, today().minus({ months: 2 }).toFormat("yyyy-MM"));
    expect(fin.employeeDays).toBe(10);
  });
});

describe("D. admin defaults", () => {
  it("a new company's admin may not change company settings until the owner grants it (unchanged, by design)", async () => {
    expect(DEFAULT_ROLE_PERMISSIONS.company_admin).not.toContain("settings.manage");
    const no = await api().patch("/api/v1/settings/retention").set(auth(S.admin)).send({ locationDays: 60 });
    expect(no.status).toBe(403);
    await api()
      .patch("/api/v1/settings/permissions")
      .set(auth(S.owner))
      .send({ company_admin: [...DEFAULT_ROLE_PERMISSIONS.company_admin, "settings.manage"] })
      .expect(200);
    expect((await api().patch("/api/v1/settings/retention").set(auth(S.admin)).send({ locationDays: 60 })).status).toBe(200);
  });
});
