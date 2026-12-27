/* Quotation & Billing, end to end through the real app against the _test
   database: module switch, customers, quotations (revisions, approval link),
   advances, work orders with extra work, invoices, partial payments,
   pending vs confirmed money, credit notes, refunds, cancellation, reports,
   PDFs, templates and role permissions. */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import { env } from "../src/config/env";
import { connectDatabase } from "../src/database/connect";
import { createApp } from "../src/app";
import fs from "node:fs";
import path from "node:path";
import { isValidGstin } from "../src/modules/business/money";

/** Set PDF_DUMP_DIR to keep the PDFs the tests produce, to look at them. */
const dump = (name: string, buf: Buffer) => {
  const dir = process.env.PDF_DUMP_DIR;
  if (dir) fs.writeFileSync(path.join(dir, `${name}.pdf`), buf);
};

const app = createApp();
const api = () => request(app);
const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
const tokenFrom = (link: string) => new URL(link).searchParams.get("token")!;
const binary = (r: request.Test) =>
  r.buffer(true).parse((res, cb) => {
    const chunks: Buffer[] = [];
    res.on("data", (c: Buffer) => chunks.push(c));
    res.on("end", () => cb(null, Buffer.concat(chunks)));
  });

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
const N: Record<string, number> = {};

beforeAll(async () => {
  await connectDatabase(env.MONGODB_URI);
  await mongoose.connection.db!.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
});

afterAll(async () => {
  await mongoose.connection.db?.dropDatabase().catch(() => undefined);
  await mongoose.disconnect();
});

async function staff(owner: string, name: string, email: string, role: string) {
  const u = await api().post("/api/v1/users").set(auth(owner)).send({ name, email, role });
  expect(u.status).toBe(201);
  await api().post("/api/v1/employees/activate").send({ token: tokenFrom(u.body.invitation.link), password: "Staff@1234", confirmPassword: "Staff@1234" });
  const l = await api().post("/api/v1/auth/login").send({ identifier: email, password: "Staff@1234" });
  expect(l.status).toBe(200);
  return l.body.accessToken as string;
}

describe("Quotation & Billing", () => {
  it("0. the GSTIN helper agrees with the server's check", () => {
    expect(isValidGstin(gstin("21", "AAACB1234C"))).toBe(true);
    expect(isValidGstin("21AAACB1234C1Z0") && isValidGstin("21AAACB1234C1Z1")).toBe(false);
  });

  it("1. the module is off until chosen; reading still works, writing does not", async () => {
    const r = await api().post("/api/v1/auth/company/register").send({
      companyName: "Bright Electricals", companyEmail: "office@bright.test", companyPhone: "9000000101",
      ownerName: "Priya Owner", ownerEmail: "priya@bright.test", ownerPhone: "9000000102",
      password: "Owner@1234", confirmPassword: "Owner@1234", city: "Bhubaneswar", state: "Odisha",
      timezone: "Asia/Kolkata", shiftStart: "09:00", shiftEnd: "18:00",
    });
    expect(r.status).toBe(201);
    S.owner = r.body.accessToken;
    const off = await api().post("/api/v1/business/customers").set(auth(S.owner)).send({ name: "Nope" });
    expect(off.status).toBe(403);
    expect(off.body.error.code).toBe("FEATURE_DISABLED");
    expect((await api().get("/api/v1/business/customers").set(auth(S.owner))).status).toBe(200);
  });

  it("2. choosing Quotation & Billing at onboarding also turns on customers", async () => {
    // A paid module: refused until the owner accepts the price.
    const ask = await api().post("/api/v1/settings/onboarding/modules").set(auth(S.owner)).send({ billing: true });
    expect(ask.status).toBe(409);
    expect(ask.body.error.code).toBe("PAID_MODULE_CONSENT");
    expect(ask.body.error.details.price).toBe(299);
    const still = await api().post("/api/v1/business/customers").set(auth(S.owner)).send({ name: "Nope" });
    expect(still.body.error.code).toBe("FEATURE_DISABLED");
    const r = await api().post("/api/v1/settings/onboarding/modules").set(auth(S.owner)).send({ billing: true, acceptCharges: true });
    expect(r.status).toBe(200);
    // It shows on this month's bill, free while the trial runs.
    const sum = await api().get("/api/v1/billing/summary").set(auth(S.owner));
    const addon = sum.body.month.addons[0];
    expect(addon).toMatchObject({ key: "billing", name: "Quotation & Billing", price: 299, on: true, days: 0 });
    expect(addon.freeDays).toBeGreaterThanOrEqual(1);
    expect(sum.body.pricing.addons.billing.price).toBe(299);
    // Saving it again while on needs no new consent and opens no second charge.
    const again = await api().patch("/api/v1/settings/features").set(auth(S.owner)).send({ billing: true });
    expect(again.status).toBe(200);
    expect(r.body.settings.features.billing).toBe(true);
    expect(r.body.settings.features.customers).toBe(true);
    expect(r.body.settings.onboarding.modulesChosenAt).toBeTruthy();
  });

  it("3. business settings: GSTIN is checked, state follows it, numbering is configurable", async () => {
    const bad = await api().patch("/api/v1/business/settings").set(auth(S.owner)).send({ gstin: "21AAACB1234C1Z0" });
    expect(bad.status).toBe(400);
    const g = gstin("21", "AAACB1234C");
    const ok = await api()
      .patch("/api/v1/business/settings")
      .set(auth(S.owner))
      .send({ gstin: g, legalName: "Bright Electricals Pvt Ltd", bank: { accountName: "Bright Electricals", accountNumber: "1234567890", ifsc: "SBIN0001234", upiId: "bright@sbi" }, numbering: { quotation: { prefix: "QUO", start: 1, pad: 4, yearFormat: "calendar", separator: "-" } } });
    expect(ok.body.error ?? null).toBeNull();
    expect(ok.status).toBe(200);
    expect(ok.body.settings.stateCode).toBe("21");
    const meta = await api().get("/api/v1/business/meta").set(auth(S.owner));
    expect(meta.body.nextNumbers.quotation).toMatch(/^QUO-\d{4}-0001$/);
    const check = await api().get(`/api/v1/business/gstin/${g}`).set(auth(S.owner));
    expect(check.body).toMatchObject({ valid: true, stateCode: "21", stateName: "Odisha" });
  });

  it("3b. a new unit can be added from a line and is offered next time; duplicates are not added", async () => {
    const add = await api().post("/api/v1/business/settings/units").set(auth(S.owner)).send({ unit: " rft " });
    expect(add.status).toBe(201);
    expect(add.body.unit).toBe("rft");
    const again = await api().post("/api/v1/business/settings/units").set(auth(S.owner)).send({ unit: "RFT" });
    expect(again.status).toBe(200);
    expect(again.body.unit).toBe("rft");
    const meta = await api().get("/api/v1/business/meta").set(auth(S.owner));
    expect(meta.body.units.filter((u: string) => u === "rft")).toHaveLength(1);
    const empty = await api().post("/api/v1/business/settings/units").set(auth(S.owner)).send({ unit: "  " });
    expect(empty.status).toBe(400);
  });

  it("4. customers: locations, duplicate warning", async () => {
    const body = {
      name: "Sunrise Apartments RWA", contactPerson: "A. Mohanty", phone: "9876543210", email: "rwa@sunrise.test",
      billingAddress: { line: "Plot 12, Saheed Nagar", city: "Bhubaneswar", state: "Odisha", pin: "751007" },
      locations: [{ label: "Block C basement", line: "Plot 12", city: "Bhubaneswar", state: "Odisha" }],
    };
    const c = await api().post("/api/v1/business/customers").set(auth(S.owner)).send(body);
    expect(c.status).toBe(201);
    S.cust = c.body.customer._id;
    expect(c.body.customer.billingAddress.stateCode).toBe("21");
    expect(c.body.customer.locations).toHaveLength(1);
    const dup = await api().post("/api/v1/business/customers").set(auth(S.owner)).send(body);
    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe("DUPLICATE_CUSTOMER");
    const other = await api().post("/api/v1/business/customers").set(auth(S.owner)).send({ name: "Kalinga Hotels", phone: "9876500000", gstin: gstin("27", "AABCK9876L"), billingAddress: { city: "Mumbai" } });
    expect(other.status).toBe(201);
    expect(other.body.customer.billingAddress.stateCode).toBe("27");
    S.cust2 = other.body.customer._id;
  });

  it("5. a quotation: exact totals, discount shared before tax, intra-state GST", async () => {
    const r = await api()
      .post("/api/v1/business/quotations")
      .set(auth(S.owner))
      .send({
        customerId: S.cust,
        title: "Rewiring, Block C",
        serviceLocation: { label: "Block C basement", line: "Plot 12", city: "Bhubaneswar", stateCode: "21" },
        items: [
          { name: "Concealed wiring", quantity: 1, unit: "job", rate: 500000, taxRateBp: 1800 },
          { name: "Switch replacement", quantity: 3, unit: "pieces", rate: 33333, taxRateBp: 1800 },
        ],
        discount: { type: "percent", value: 1000 },
        advance: { type: "percent", value: 4000 },
      });
    expect(r.status).toBe(201);
    const q = r.body.quotation;
    S.q1 = q._id;
    expect(q.number).toMatch(/^QUO-\d{4}-0001$/);
    expect(q.status).toBe("draft");
    expect(q.taxMode).toBe("intra");
    const t = q.totals;
    expect(t.subtotal).toBe(599999);
    expect(t.docDiscount).toBe(60000);
    expect(q.items.reduce((a: number, l: { docDiscount: number }) => a + l.docDiscount, 0)).toBe(60000);
    expect(t.taxable).toBe(539999);
    expect(t.cgst).toBe(t.sgst);
    expect(t.igst).toBe(0);
    expect(t.grandTotal).toBe(t.taxable + t.tax + t.roundOff);
    expect(t.grandTotal % 100).toBe(0);
    expect(q.advance.amount).toBe(Math.round(t.grandTotal * 0.4));
    N.q1Total = t.grandTotal;
  });

  it("6. another state's customer is charged IGST", async () => {
    const r = await api().post("/api/v1/business/quotations").set(auth(S.owner)).send({ customerId: S.cust2, items: [{ name: "AMC visit", quantity: 2, rate: 150000, taxRateBp: 1800 }] });
    expect(r.status).toBe(201);
    expect(r.body.quotation.taxMode).toBe("inter");
    expect(r.body.quotation.totals.igst).toBe(54000);
    expect(r.body.quotation.totals.cgst).toBe(0);
  });

  it("7. sent quotations are frozen; a revision keeps the original", async () => {
    const sent = await api().post(`/api/v1/business/quotations/${S.q1}/mark-sent`).set(auth(S.owner)).send({ via: "WhatsApp" });
    expect(sent.body.quotation.status).toBe("sent");
    const edit = await api().patch(`/api/v1/business/quotations/${S.q1}`).set(auth(S.owner)).send({ customerId: S.cust, items: [{ name: "x", quantity: 1, rate: 1 }] });
    expect(edit.status).toBe(409);
    const rev = await api()
      .post(`/api/v1/business/quotations/${S.q1}/revise`)
      .set(auth(S.owner))
      .send({ changeNote: "Two more switch points found on inspection", items: [{ name: "Concealed wiring", quantity: 1, unit: "job", rate: 500000, taxRateBp: 1800 }, { name: "Switch replacement", quantity: 5, unit: "pieces", rate: 33333, taxRateBp: 1800 }] });
    expect(rev.status).toBe(201);
    S.q2 = rev.body.quotation._id;
    expect(rev.body.quotation.number).toMatch(/-R2$/);
    const old = await api().get(`/api/v1/business/quotations/${S.q1}`).set(auth(S.owner));
    expect(old.body.quotation.status).toBe("revised");
    expect(old.body.quotation.isLatest).toBe(false);
    expect(old.body.quotation.totals.grandTotal).toBe(N.q1Total);
    expect(old.body.revisions).toHaveLength(2);
    const approveOld = await api().post(`/api/v1/business/quotations/${S.q1}/approve`).set(auth(S.owner)).send({ method: "email", approverName: "A. Mohanty" });
    expect(approveOld.status).toBe(409);
  });

  it("8. the customer opens the link and approves it", async () => {
    const early = await api().post(`/api/v1/business/quotations/${S.q2}/share-link`).set(auth(S.owner)).send({});
    expect(early.status).toBe(409);
    await api().post(`/api/v1/business/quotations/${S.q2}/mark-sent`).set(auth(S.owner)).send({});
    const link = await api().post(`/api/v1/business/quotations/${S.q2}/share-link`).set(auth(S.owner)).send({});
    S.token = link.body.url.split("/q/")[1];
    const pub = await api().get(`/api/v1/public/quotations/${S.token}`);
    expect(pub.status).toBe(200);
    expect(pub.body.quotation.status).toBe("viewed");
    expect(pub.body.quotation.canRespond).toBe(true);
    const pdf = await binary(api().get(`/api/v1/public/quotations/${S.token}/pdf`));
    expect(pdf.status).toBe(200);
    expect((pdf.body as Buffer).subarray(0, 4).toString()).toBe("%PDF");
    const yes = await api().post(`/api/v1/public/quotations/${S.token}/respond`).send({ decision: "approve", name: "A. Mohanty", note: "Go ahead" });
    expect(yes.body.status).toBe("approved");
    const again = await api().post(`/api/v1/public/quotations/${S.token}/respond`).send({ decision: "reject", name: "Someone" });
    expect(again.status).toBe(409);
    const q = await api().get(`/api/v1/business/quotations/${S.q2}`).set(auth(S.owner));
    expect(q.body.quotation.approval.method).toBe("approval_link");
    N.q2Total = q.body.quotation.totals.grandTotal;
    N.advance = q.body.quotation.advance.amount;
  });

  it("9. an advance is recorded pending, then confirmed with a receipt number", async () => {
    const p = await api().post("/api/v1/business/payments").set(auth(S.owner)).send({ requestId: "adv-req-0001", customerId: S.cust, quotationId: S.q2, amount: N.advance, method: "upi", reference: "UTR412345678901" });
    expect(p.status).toBe(201);
    expect(p.body.payment.status).toBe("pending");
    expect(p.body.payment.kind).toBe("advance");
    expect(p.body.payment.receiptNumber).toBeNull();
    S.adv = p.body.payment._id;
    const twice = await api().post("/api/v1/business/payments").set(auth(S.owner)).send({ requestId: "adv-req-0001", customerId: S.cust, quotationId: S.q2, amount: N.advance, method: "upi", reference: "UTR412345678901" });
    expect(twice.status).toBe(200);
    expect(twice.body.payment._id).toBe(S.adv);
    const dup = await api().post("/api/v1/business/payments").set(auth(S.owner)).send({ customerId: S.cust, amount: N.advance, method: "upi", reference: "UTR412345678901" });
    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe("DUPLICATE_PAYMENT");
    const c = await api().post(`/api/v1/business/payments/${S.adv}/confirm`).set(auth(S.owner)).send({});
    expect(c.body.payment.status).toBe("confirmed");
    expect(c.body.payment.receiptNumber).toMatch(/^REC-\d{4}-0001$/);
    const rec = await binary(api().get(`/api/v1/business/payments/${S.adv}/receipt`).set(auth(S.owner)));
    expect((rec.body as Buffer).subarray(0, 4).toString()).toBe("%PDF");
    dump("receipt", rec.body as Buffer);
  });

  it("10. approved quotation becomes one work order; the advance follows it", async () => {
    const w = await api().post(`/api/v1/business/quotations/${S.q2}/convert`).set(auth(S.owner)).send({ scheduledDate: "2026-12-30" });
    expect(w.status).toBe(201);
    S.wo = w.body.workOrder._id;
    expect(w.body.workOrder.number).toMatch(/^WO-/);
    expect(w.body.workOrder.status).toBe("scheduled");
    expect(w.body.workOrder.quotedTotal).toBe(N.q2Total);
    const again = await api().post(`/api/v1/business/quotations/${S.q2}/convert`).set(auth(S.owner)).send({});
    expect(again.status).toBe(409);
    const d = await api().get(`/api/v1/business/work-orders/${S.wo}`).set(auth(S.owner));
    expect(d.body.advances.map((a: { _id: string }) => a._id)).toContain(S.adv);
  });

  it("10b. the work order follows the real job: extra work is billed at once, lines are edited and removed, all in the history", async () => {
    const W = `/api/v1/business/work-orders/${S.wo}`;
    const start = (await api().get(W).set(auth(S.owner))).body.workOrder;
    const before = start.totals.grandTotal;
    // Approvals are off by default: extra work goes straight onto the bill.
    const add = await api().post(`${W}/additional`).set(auth(S.owner)).send({ items: [{ name: "Cable tray", quantity: 3, rate: 20000, taxRateBp: 1800 }] });
    expect(add.status).toBe(201);
    expect(add.body.pendingValue).toBe(0);
    const tray = add.body.workOrder.items.find((l: { name: string }) => l.name === "Cable tray");
    expect(tray.approvalStatus).toBe("approved");
    expect(add.body.workOrder.totals.grandTotal).toBeGreaterThan(before);
    // Edit: quantity, rate and GST; a quoted line keeps its quoted quantity.
    const sw = start.items.find((l: { name: string }) => l.name === "Switch replacement");
    const bad = await api().patch(`${W}/items/${sw._id}`).set(auth(S.owner)).send({ taxRateBp: 700 });
    expect(bad.status).toBe(400);
    const ed = await api().patch(`${W}/items/${sw._id}`).set(auth(S.owner)).send({ quantity: 6, rate: sw.rate + 5000, taxRateBp: 1200, note: "Customer asked for one more" });
    expect(ed.status).toBe(200);
    const sw2 = ed.body.workOrder.items.find((l: { _id: string }) => l._id === sw._id);
    expect(sw2.quantity).toBe(sw.quantity);
    expect(sw2.actualQuantity).toBe(6);
    expect(ed.body.workOrder.history.at(-1).note).toMatch(/Switch replacement: quantity 5 → 6, rate .* GST 18% → 12%\. Customer asked for one more/);
    // Remove: kept, struck through, not billed; can be put back.
    const rm = await api().post(`${W}/items/${tray._id}/remove`).set(auth(S.owner)).send({ note: "Not needed" });
    expect(rm.status).toBe(200);
    expect(rm.body.workOrder.items.find((l: { _id: string }) => l._id === tray._id).removed).toBe(true);
    expect(rm.body.workOrder.history.at(-1).note).toBe("Cable tray removed: Not needed");
    const noEdit = await api().patch(`${W}/items/${tray._id}`).set(auth(S.owner)).send({ quantity: 1 });
    expect(noEdit.status).toBe(409);
    const back = await api().post(`${W}/items/${tray._id}/restore`).set(auth(S.owner)).send({});
    expect(back.body.workOrder.items.find((l: { _id: string }) => l._id === tray._id).removed).toBe(false);
    // Leave the job as quoted for the tests that follow: undo the edit, remove the tray for good.
    await api().patch(`${W}/items/${sw._id}`).set(auth(S.owner)).send({ quantity: sw.quantity, rate: sw.rate, taxRateBp: sw.taxRateBp });
    const end = await api().post(`${W}/items/${tray._id}/remove`).set(auth(S.owner)).send({});
    expect(end.body.workOrder.totals.grandTotal).toBe(before);
    const pdf = await binary(api().get(`${W}/pdf`).set(auth(S.owner)));
    expect(pdf.status).toBe(200);
  });

  it("11. with approvals turned on, extra work waits for the customer; actual quantities are billed", async () => {
    const on = await api().patch("/api/v1/business/settings").set(auth(S.owner)).send({ defaults: { additionalWorkNeedsApproval: true } });
    expect(on.status).toBe(200);
    await api().post(`/api/v1/business/work-orders/${S.wo}/status`).set(auth(S.owner)).send({ status: "in_progress" });
    const add = await api().post(`/api/v1/business/work-orders/${S.wo}/additional`).set(auth(S.owner)).send({ items: [{ name: "MCB replacement", quantity: 2, rate: 45000, taxRateBp: 1800 }], note: "Found burnt MCBs" });
    expect(add.status).toBe(201);
    expect(add.body.pendingValue).toBeGreaterThan(0);
    const totalBefore = add.body.workOrder.totals.grandTotal;
    const early = await api().post("/api/v1/business/invoices").set(auth(S.owner)).send({ workOrderIds: [S.wo] });
    expect(early.status).toBe(409);
    expect(early.body.error.code).toBe("NOT_COMPLETED");
    const done = await api().post(`/api/v1/business/work-orders/${S.wo}/status`).set(auth(S.owner)).send({ status: "completed" });
    expect(done.status).toBe(409);
    expect(done.body.error.code).toBe("PENDING_APPROVAL");
    const extra = add.body.workOrder.items.find((l: { name: string }) => l.name === "MCB replacement");
    expect(extra.approvalStatus).toBe("pending");
    const ok = await api()
      .post(`/api/v1/business/work-orders/${S.wo}/additional/decide`)
      .set(auth(S.owner))
      .send({ itemIds: [extra._id], decision: "approve", approval: { method: "whatsapp", approverName: "A. Mohanty", note: "Approved on WhatsApp at 3 pm" } });
    expect(ok.body.error ?? null).toBeNull();
    expect(ok.status).toBe(200);
    expect(ok.body.workOrder.totals.grandTotal).toBeGreaterThan(totalBefore);
    // 5 switches were quoted, 4 were fitted.
    const sw = ok.body.workOrder.items.find((l: { name: string }) => l.name === "Switch replacement");
    const act = await api().patch(`/api/v1/business/work-orders/${S.wo}`).set(auth(S.owner)).send({ actuals: [{ itemId: sw._id, actualQuantity: 4 }] });
    expect(act.status).toBe(200);
    expect(act.body.workOrder.totals.grandTotal).toBeLessThan(ok.body.workOrder.totals.grandTotal);
    N.woTotal = act.body.workOrder.totals.grandTotal;
    const fin = await api().post(`/api/v1/business/work-orders/${S.wo}/status`).set(auth(S.owner)).send({ status: "completed" });
    expect(fin.body.workOrder.status).toBe("completed");
  });

  it("12. invoice from the work order: a draft has no number, and it cannot be made twice", async () => {
    const inv = await api().post("/api/v1/business/invoices").set(auth(S.owner)).send({ requestId: "inv-req-00001", workOrderIds: [S.wo] });
    expect(inv.status).toBe(201);
    S.inv = inv.body.invoice._id;
    expect(inv.body.invoice.number).toBeNull();
    expect(inv.body.invoice.totals.grandTotal).toBe(N.woTotal);
    expect(inv.body.invoice.items.find((l: { name: string }) => l.name === "Switch replacement").quantity).toBe(4);
    expect(inv.body.invoice.items.some((l: { name: string }) => l.name === "MCB replacement")).toBe(true);
    const same = await api().post("/api/v1/business/invoices").set(auth(S.owner)).send({ requestId: "inv-req-00001", workOrderIds: [S.wo] });
    expect(same.status).toBe(200);
    expect(same.body.invoice._id).toBe(S.inv);
    const dup = await api().post("/api/v1/business/invoices").set(auth(S.owner)).send({ workOrderIds: [S.wo] });
    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe("ALREADY_INVOICED");
  });

  it("13. issuing numbers it and applies the advance", async () => {
    // The draft says beforehand which advance issuing will apply, and how much.
    const draft = await api().get(`/api/v1/business/invoices/${S.inv}`).set(auth(S.owner));
    expect(draft.body.payments).toHaveLength(0);
    expect(draft.body.advancesOnIssue.map((p: { amount: number }) => p.amount)).toEqual([N.advance]);
    const r = await api().post(`/api/v1/business/invoices/${S.inv}/issue`).set(auth(S.owner)).send({});
    expect(r.status).toBe(200);
    const inv = r.body.invoice;
    expect(inv.number).toMatch(/^INV-\d{4}-0001$/);
    expect(inv.status).toBe("partially_paid");
    expect(inv.amountPaid).toBe(N.advance);
    expect(inv.balance).toBe(N.woTotal - N.advance);
    const after = await api().get(`/api/v1/business/invoices/${S.inv}`).set(auth(S.owner));
    expect(after.body.advancesOnIssue).toEqual([]);
    const again = await api().post(`/api/v1/business/invoices/${S.inv}/issue`).set(auth(S.owner)).send({});
    expect(again.status).toBe(409);
    const edit = await api().patch(`/api/v1/business/invoices/${S.inv}`).set(auth(S.owner)).send({ items: [{ name: "x", quantity: 1, rate: 100 }] });
    expect(edit.status).toBe(409);
  });

  it("14. a pending payment does not reduce the balance until confirmed; over-payment is refused", async () => {
    const half = 100000;
    const p = await api().post("/api/v1/business/payments").set(auth(S.owner)).send({ customerId: S.cust, amount: half, method: "cheque", reference: "CHQ 000111", allocations: [{ invoiceId: S.inv, amount: half }] });
    expect(p.status).toBe(201);
    S.chq = p.body.payment._id;
    let inv = await api().get(`/api/v1/business/invoices/${S.inv}`).set(auth(S.owner));
    expect(inv.body.invoice.balance).toBe(N.woTotal - N.advance);
    await api().post(`/api/v1/business/payments/${S.chq}/confirm`).set(auth(S.owner)).send({});
    inv = await api().get(`/api/v1/business/invoices/${S.inv}`).set(auth(S.owner));
    expect(inv.body.invoice.balance).toBe(N.woTotal - N.advance - half);
    const left = inv.body.invoice.balance;
    const over = await api().post("/api/v1/business/payments").set(auth(S.owner)).send({ customerId: S.cust, amount: left + 500, method: "cash", allocations: [{ invoiceId: S.inv, amount: left + 500 }] });
    expect(over.status).toBe(409);
    expect(over.body.error.code).toBe("OVER_ALLOCATED");
    N.left = left;
  });

  it("15. a failed payment releases what it covered; the bounced cheque is reversed", async () => {
    const p = await api().post("/api/v1/business/payments").set(auth(S.owner)).send({ customerId: S.cust, amount: 5000, method: "upi", allocations: [{ invoiceId: S.inv, amount: 5000 }] });
    const f = await api().post(`/api/v1/business/payments/${p.body.payment._id}/fail`).set(auth(S.owner)).send({ reason: "UPI shows failed" });
    expect(f.body.payment.status).toBe("failed");
    const rev = await api().post(`/api/v1/business/payments/${S.chq}/reverse`).set(auth(S.owner)).send({ reason: "Cheque bounced" });
    expect(rev.body.payment.status).toBe("reversed");
    const inv = await api().get(`/api/v1/business/invoices/${S.inv}`).set(auth(S.owner));
    expect(inv.body.invoice.balance).toBe(N.woTotal - N.advance);
    N.left = inv.body.invoice.balance;
  });

  it("16. paying the rest makes it paid", async () => {
    const p = await api().post("/api/v1/business/payments").set(auth(S.owner)).send({ customerId: S.cust, amount: N.left, method: "bank_transfer", reference: "NEFT N123", status: "confirmed", allocations: [{ invoiceId: S.inv, amount: N.left }] });
    expect(p.status).toBe(201);
    expect(p.body.payment.receiptNumber).toBeTruthy();
    S.last = p.body.payment._id;
    const inv = await api().get(`/api/v1/business/invoices/${S.inv}`).set(auth(S.owner));
    expect(inv.body.invoice.status).toBe("paid");
    expect(inv.body.invoice.balance).toBe(0);
  });

  it("16b. e-mail goes to several addresses with CC and BCC, and the addresses are suggested next time", async () => {
    const bad = await api().post(`/api/v1/business/invoices/${S.inv}/send`).set(auth(S.owner)).send({ to: ["ok@client.test", "not-an-email"] });
    expect(bad.status).toBe(400);
    const r = await api()
      .post(`/api/v1/business/invoices/${S.inv}/send`)
      .set(auth(S.owner))
      .send({ to: ["Accounts@Client.test", "owner@client.test"], cc: ["accounts@client.test", "manager@client.test"], bcc: ["files@bright.test"], message: "Please see attached." });
    expect(r.status).toBe(200);
    const line = r.body.invoice.history.at(-1).note as string;
    expect(line).toContain("accounts@client.test, owner@client.test");
    expect(line).toContain("CC manager@client.test"); // the To address is not repeated in CC
    expect(line).not.toContain("files@bright.test"); // BCC stays hidden
    // An older client still sends one address as a string.
    const one = await api().post(`/api/v1/business/invoices/${S.inv}/send`).set(auth(S.owner)).send({ to: "owner@client.test", reminder: true });
    expect(one.status).toBe(200);
    const sug = await api().get("/api/v1/business/mail-contacts?q=client").set(auth(S.owner));
    expect(sug.status).toBe(200);
    const emails = sug.body.contacts.map((c: { email: string }) => c.email);
    expect(emails[0]).toBe("owner@client.test"); // used twice, so first
    expect(emails).toEqual(expect.arrayContaining(["accounts@client.test", "manager@client.test"]));
    expect(emails).not.toContain("files@bright.test");
    const all = await api().get("/api/v1/business/mail-contacts").set(auth(S.owner));
    expect(all.body.contacts.map((c: { email: string }) => c.email)).toContain("files@bright.test");
  });

  it("17. a credit note on a paid invoice frees money, which can then be refunded", async () => {
    const cancel = await api().post(`/api/v1/business/invoices/${S.inv}/cancel`).set(auth(S.owner)).send({ reason: "Wrong customer" });
    expect(cancel.status).toBe(409);
    expect(cancel.body.error.code).toBe("HAS_PAYMENTS");
    const cn = await api().post(`/api/v1/business/invoices/${S.inv}/credit-notes`).set(auth(S.owner)).send({ kind: "partial", reason: "One MCB returned unused", lines: [{ description: "MCB returned", taxable: 45000, taxRateBp: 1800 }] });
    expect(cn.status).toBe(201);
    expect(cn.body.creditNote.number).toMatch(/^CN-/);
    expect(cn.body.creditNote.amount).toBe(45000 + 8100);
    expect(cn.body.invoice.status).toBe("paid");
    expect(cn.body.invoice.balance).toBe(0);
    const pay = await api().get(`/api/v1/business/payments/${S.last}`).set(auth(S.owner));
    expect(pay.body.payment.unallocated).toBe(53100);
    const tooMuch = await api().post(`/api/v1/business/payments/${S.last}/refund`).set(auth(S.owner)).send({ amount: 60000, method: "upi", reason: "Returned item" });
    expect(tooMuch.status).toBe(409);
    const rf = await api().post(`/api/v1/business/payments/${S.last}/refund`).set(auth(S.owner)).send({ amount: 53100, method: "upi", reference: "UPI REF 99", reason: "Returned MCB", creditNoteId: cn.body.creditNote._id });
    expect(rf.status).toBe(201);
    expect(rf.body.refund.number).toMatch(/^RF-/);
    const pdf = await binary(api().get(`/api/v1/business/credit-notes/${cn.body.creditNote._id}/pdf`).set(auth(S.owner)));
    expect((pdf.body as Buffer).subarray(0, 4).toString()).toBe("%PDF");
  });

  it("18. a standalone invoice with nothing paid can be cancelled; its number is not reused", async () => {
    const d = await api().post("/api/v1/business/invoices").set(auth(S.owner)).send({ customerId: S.cust2, items: [{ name: "Inspection visit", quantity: 1, rate: 100000, taxRateBp: 1800 }] });
    expect(d.status).toBe(201);
    const i = await api().post(`/api/v1/business/invoices/${d.body.invoice._id}/issue`).set(auth(S.owner)).send({});
    expect(i.body.invoice.number).toMatch(/-0002$/);
    expect(i.body.invoice.taxMode).toBe("inter");
    const c = await api().post(`/api/v1/business/invoices/${d.body.invoice._id}/cancel`).set(auth(S.owner)).send({ reason: "Raised by mistake" });
    expect(c.body.invoice.status).toBe("cancelled");
    expect(c.body.invoice.number).toMatch(/-0002$/);
    const n = await api().post("/api/v1/business/invoices").set(auth(S.owner)).send({ customerId: S.cust2, items: [{ name: "Inspection visit", quantity: 1, rate: 100000, taxRateBp: 1800 }] });
    const i2 = await api().post(`/api/v1/business/invoices/${n.body.invoice._id}/issue`).set(auth(S.owner)).send({});
    expect(i2.body.invoice.number).toMatch(/-0003$/);
    S.inv3 = n.body.invoice._id;
  });

  it("19. reports count confirmed money only and export as CSV, Excel and PDF", async () => {
    const recv = await api().get("/api/v1/business/reports/received?from=2026-01-01&to=2030-12-31").set(auth(S.owner));
    expect(recv.status).toBe(200);
    // advance + final payment are confirmed; the reversed cheque and the failed UPI are not.
    expect(recv.body.rows).toHaveLength(2);
    const out = await api().get("/api/v1/business/reports/outstanding").set(auth(S.owner));
    expect(out.body.rows.length).toBe(1);
    const tax = await api().get("/api/v1/business/reports/tax?from=2026-01-01&to=2030-12-31").set(auth(S.owner));
    expect(tax.body.rows.some((r: { doc: string }) => r.doc.startsWith("Less"))).toBe(true);
    for (const t of ["quotations", "conversion", "invoices", "pending_payments", "overdue", "customers", "services", "methods", "credit_notes", "refunds"]) {
      const r = await api().get(`/api/v1/business/reports/${t}?from=2026-01-01&to=2030-12-31`).set(auth(S.owner));
      expect(r.status, t).toBe(200);
    }
    const csv = await api().get("/api/v1/business/reports/invoices?format=csv&from=2026-01-01&to=2030-12-31").set(auth(S.owner));
    expect(csv.headers["content-type"]).toMatch(/text\/csv/);
    const xlsx = await binary(api().get("/api/v1/business/reports/customers?format=xlsx").set(auth(S.owner)));
    expect(xlsx.status).toBe(200);
    expect((xlsx.body as Buffer).subarray(0, 2).toString()).toBe("PK");
    const pdf = await binary(api().get("/api/v1/business/reports/invoices?format=pdf&from=2026-01-01&to=2030-12-31").set(auth(S.owner)));
    expect((pdf.body as Buffer).subarray(0, 4).toString()).toBe("%PDF");
    const ov = await api().get("/api/v1/business/overview").set(auth(S.owner));
    expect(ov.status).toBe(200);
    expect(ov.body.invoices.outstanding).toBeGreaterThan(0);
    const st = await api().get(`/api/v1/business/customers/${S.cust}/statement?from=2026-01-01&to=2030-12-31`).set(auth(S.owner));
    expect(st.body.closing).toBe(0);
    const stPdf = await binary(api().get(`/api/v1/business/customers/${S.cust}/statement?format=pdf`).set(auth(S.owner)));
    expect((stPdf.body as Buffer).subarray(0, 4).toString()).toBe("%PDF");
    dump("statement", stPdf.body as Buffer);
    dump("report-invoices", pdf.body as Buffer);
  });

  it("20. every document prints", async () => {
    for (const p of [`quotations/${S.q2}/pdf`, `invoices/${S.inv}/pdf`, `work-orders/${S.wo}/pdf`, `invoices/${S.inv3}/pdf`]) {
      const r = await binary(api().get(`/api/v1/business/${p}`).set(auth(S.owner)));
      expect(r.status, p).toBe(200);
      expect((r.body as Buffer).subarray(0, 4).toString(), p).toBe("%PDF");
      dump(p.split("/")[0] + "-" + p.split("/")[1].slice(-4), r.body as Buffer);
    }
  });

  it("21. templates: presets, publish versions, restore, default, preview", async () => {
    const pr = await api().get("/api/v1/business/templates/presets").set(auth(S.owner));
    expect(pr.body.presets.quotation.length).toBeGreaterThanOrEqual(4);
    expect(pr.body.presets.invoice.length).toBeGreaterThanOrEqual(4);
    expect(pr.body.presets.receipt.length).toBeGreaterThanOrEqual(3);
    const t = await api().post("/api/v1/business/templates").set(auth(S.owner)).send({ docType: "invoice", name: "Our invoice", preset: "classic_corporate" });
    expect(t.status).toBe(201);
    expect(t.body.template.isDefault).toBe(true);
    const design = { ...t.body.template.design, colors: { ...t.body.template.design.colors, primary: "#0B6E4F" } };
    const draft = await api().patch(`/api/v1/business/templates/${t.body.template._id}`).set(auth(S.owner)).send({ design });
    expect(draft.body.template.version).toBe(1);
    expect(draft.body.template.draft.colors.primary).toBe("#0B6E4F");
    const pub = await api().patch(`/api/v1/business/templates/${t.body.template._id}`).set(auth(S.owner)).send({ design, publish: true, note: "Green" });
    expect(pub.body.template.version).toBe(2);
    expect(pub.body.template.design.colors.primary).toBe("#0B6E4F");
    const back = await api().post(`/api/v1/business/templates/${t.body.template._id}/restore-version`).set(auth(S.owner)).send({ version: 1 });
    expect(back.body.template.version).toBe(3);
    expect(back.body.template.design.colors.primary).not.toBe("#0B6E4F");
    const prev = await binary(api().post("/api/v1/business/templates/preview").set(auth(S.owner)).send({ docType: "invoice", design }));
    expect((prev.body as Buffer).subarray(0, 4).toString()).toBe("%PDF");
    const real = await binary(api().post("/api/v1/business/templates/preview").set(auth(S.owner)).send({ docType: "invoice", design, documentId: S.inv }));
    expect((real.body as Buffer).subarray(0, 4).toString()).toBe("%PDF");
    for (const docType of ["quotation", "receipt", "work_order", "credit_note", "statement", "report"]) {
      const r = await binary(api().post("/api/v1/business/templates/preview").set(auth(S.owner)).send({ docType }));
      expect(r.status, docType).toBe(200);
      dump(`sample-${docType}`, r.body as Buffer);
    }
    const archive = await api().post(`/api/v1/business/templates/${t.body.template._id}/archive`).set(auth(S.owner)).send({});
    expect(archive.status).toBe(409);
  });

  it("21b. a revised approved quotation: one work order for the job, and the earlier advance follows it", async () => {
    const line = [{ name: "Panel servicing", quantity: 1, unit: "job", rate: 200000, taxRateBp: 1800 }];
    const a = await api().post("/api/v1/business/quotations").set(auth(S.owner)).send({ customerId: S.cust, title: "Panel servicing", items: line });
    expect(a.status).toBe(201);
    const qa = a.body.quotation._id;
    await api().post(`/api/v1/business/quotations/${qa}/mark-sent`).set(auth(S.owner)).send({});
    const ok = await api().post(`/api/v1/business/quotations/${qa}/approve`).set(auth(S.owner)).send({ method: "whatsapp", approverName: "A. Mohanty", note: "Agreed on WhatsApp" });
    expect(ok.body.error ?? null).toBeNull();
    expect(ok.status).toBe(200);
    // Money taken against the first version.
    const adv = await api().post("/api/v1/business/payments").set(auth(S.owner)).send({ customerId: S.cust, quotationId: qa, amount: 50000, method: "cash" });
    expect(adv.status).toBe(201);
    await api().post(`/api/v1/business/payments/${adv.body.payment._id}/confirm`).set(auth(S.owner)).send({});
    // Revised after approval: the first version keeps its approval.
    const rev = await api().post(`/api/v1/business/quotations/${qa}/revise`).set(auth(S.owner)).send({ changeNote: "One more panel", items: [{ ...line[0], quantity: 2 }] });
    expect(rev.status).toBe(201);
    const qb = rev.body.quotation._id;
    expect((await api().get(`/api/v1/business/quotations/${qa}`).set(auth(S.owner))).body.quotation.status).toBe("approved");
    await api().post(`/api/v1/business/quotations/${qb}/approve`).set(auth(S.owner)).send({ method: "whatsapp", approverName: "A. Mohanty", note: "Agreed on WhatsApp" });
    const w = await api().post(`/api/v1/business/quotations/${qb}/convert`).set(auth(S.owner)).send({});
    expect(w.status).toBe(201);
    // The old version cannot become a second work order, nor be invoiced on its own.
    const dupWo = await api().post(`/api/v1/business/quotations/${qa}/convert`).set(auth(S.owner)).send({});
    expect(dupWo.status).toBe(409);
    expect(dupWo.body.error.code).toBe("ALREADY_CONVERTED");
    const dupInv = await api().post("/api/v1/business/invoices").set(auth(S.owner)).send({ quotationId: qa });
    expect(dupInv.status).toBe(409);
    // Both versions show the one work order and the advance.
    const da = await api().get(`/api/v1/business/quotations/${qa}`).set(auth(S.owner));
    expect(da.body.workOrder?._id).toBe(w.body.workOrder._id);
    const wo = await api().get(`/api/v1/business/work-orders/${w.body.workOrder._id}`).set(auth(S.owner));
    expect(wo.body.advances.map((x: { _id: string }) => x._id)).toContain(adv.body.payment._id);
  });

  it("22. roles: an accountant handles money but cannot approve quotations; a manager cannot confirm money", async () => {
    S.acc = await staff(S.owner, "Ankit Accounts", "ankit@bright.test", "accountant");
    S.mgr = await staff(S.owner, "Mona Manager", "mona@bright.test", "manager");
    expect((await api().get("/api/v1/business/invoices").set(auth(S.acc))).status).toBe(200);
    const q = await api().post("/api/v1/business/quotations").set(auth(S.acc)).send({ customerId: S.cust, items: [{ name: "x", quantity: 1, rate: 100 }] });
    expect(q.status).toBe(403);
    const tpl = await api().post("/api/v1/business/templates").set(auth(S.acc)).send({ docType: "quotation", name: "Mine" });
    expect(tpl.status).toBe(403);
    const pay = await api().post("/api/v1/business/payments").set(auth(S.acc)).send({ customerId: S.cust2, amount: 10000, method: "cash", status: "confirmed" });
    expect(pay.status).toBe(201);
    const mq = await api().post("/api/v1/business/quotations").set(auth(S.mgr)).send({ customerId: S.cust, items: [{ name: "Fan fitting", quantity: 1, rate: 50000, taxRateBp: 1800 }] });
    expect(mq.status).toBe(201);
    const mp = await api().post("/api/v1/business/payments").set(auth(S.mgr)).send({ customerId: S.cust2, amount: 10000, method: "cash", status: "confirmed" });
    expect(mp.status).toBe(403);
    const mpend = await api().post("/api/v1/business/payments").set(auth(S.mgr)).send({ customerId: S.cust2, amount: 10000, method: "cash" });
    expect(mpend.status).toBe(201);
    const mconf = await api().post(`/api/v1/business/payments/${mpend.body.payment._id}/confirm`).set(auth(S.mgr)).send({});
    expect(mconf.status).toBe(403);
    const rep = await api().get("/api/v1/business/reports/invoices").set(auth(S.mgr));
    expect(rep.status).toBe(403);
    expect((await api().get("/api/v1/business/reports/invoices").set(auth(S.acc))).status).toBe(200);
  });

  it("22b. each section has its own switch: off hides nothing saved, but nothing new is made in it", async () => {
    const off = await api().patch("/api/v1/settings/features").set(auth(S.owner)).send({ quotations: false, invoices: false });
    expect(off.status).toBe(200);
    expect(off.body.settings.features.billing).toBe(true);
    expect(off.body.settings.features.quotations).toBe(false);
    // Old documents still open.
    expect((await api().get("/api/v1/business/quotations").set(auth(S.owner))).status).toBe(200);
    expect((await api().get(`/api/v1/business/invoices/${S.inv}`).set(auth(S.owner))).status).toBe(200);
    const q = await api().post("/api/v1/business/quotations").set(auth(S.owner)).send({ customerId: S.cust, items: [{ name: "x", quantity: 1, rate: 1 }] });
    expect(q.status).toBe(403);
    expect(q.body.error.code).toBe("FEATURE_DISABLED");
    expect(q.body.error.message).toMatch(/Quotations are turned off/);
    // Credit notes need invoices, so they are off with them.
    const cn = await api().post(`/api/v1/business/invoices/${S.inv}/credit-notes`).set(auth(S.owner)).send({ reason: "x", amount: 1 });
    expect(cn.body.error.code).toBe("FEATURE_DISABLED");
    // Work orders were left on: the switch lets the request through (this one is finished, so the job itself says no).
    const wo = await api().patch(`/api/v1/business/work-orders/${S.wo}`).set(auth(S.owner)).send({ description: "Still on" });
    expect(wo.body.error?.code).not.toBe("FEATURE_DISABLED");
    const on = await api().patch("/api/v1/settings/features").set(auth(S.owner)).send({ quotations: true, invoices: true });
    expect(on.body.settings.features.quotations).toBe(true);
  });

  it("23. another company sees nothing; turning the module off keeps the data", async () => {
    const b = await api().post("/api/v1/auth/company/register").send({
      companyName: "Other Co", companyEmail: "o@other.test", companyPhone: "9100000201", ownerName: "Olu", ownerEmail: "olu@other.test",
      ownerPhone: "9100000202", password: "Owner@1234", confirmPassword: "Owner@1234",
    });
    const bt = b.body.accessToken;
    expect((await api().get(`/api/v1/business/invoices/${S.inv}`).set(auth(bt))).status).toBe(404);
    expect((await api().get(`/api/v1/public/quotations/${"x".repeat(32)}`)).status).toBe(404);
    const off = await api().patch("/api/v1/settings/features").set(auth(S.owner)).send({ customers: false });
    expect(off.body.settings.features.billing).toBe(false);
    const list = await api().get("/api/v1/business/invoices").set(auth(S.owner));
    expect(list.body.items.length).toBeGreaterThan(0);
    const write = await api().post("/api/v1/business/quotations").set(auth(S.owner)).send({ customerId: S.cust, items: [{ name: "x", quantity: 1, rate: 1 }] });
    expect(write.body.error.code).toBe("FEATURE_DISABLED");
    // Switching it off stops the charge.
    const sum = await api().get("/api/v1/billing/summary").set(auth(S.owner));
    expect(sum.body.month.addons[0].on).toBe(false);
  });

  it("24. the monthly ChefoTrack invoice charges Rs. 299 a month for the days the module was on", async () => {
    const { Company, Subscription } = await import("../src/models");
    const { generateInvoice } = await import("../src/modules/billing/billing.service");
    const { DateTime } = await import("luxon");
    const co = await Company.findOne({ email: "office@bright.test" }).lean();
    const now = DateTime.now().setZone("Asia/Kolkata");
    const last = now.minus({ months: 1 });
    const period = last.toFormat("yyyy-MM");
    // Pretend the company is older, its trial long over, and the module was on from the 11th to the 20th last month.
    await Company.collection.updateOne({ _id: co!._id }, { $set: { createdAt: now.minus({ months: 3 }).toJSDate() } });
    await Subscription.collection.updateOne(
      { companyId: co!._id },
      {
        $set: {
          trialEndsAt: now.minus({ months: 3 }).toJSDate(),
          addons: [{ key: "billing", price: 299, startedAt: last.set({ day: 11, hour: 10 }).toJSDate(), endedAt: last.set({ day: 20, hour: 18 }).toJSDate(), acceptedBy: "Priya Owner" }],
        },
      },
    );
    const { invoice } = await generateInvoice(co!._id, period);
    expect(invoice).toBeTruthy();
    const days = last.daysInMonth!;
    const expected = Math.round(((299 * 10) / days) * 100) / 100;
    expect(invoice!.addons).toHaveLength(1);
    expect(invoice!.addons[0]).toMatchObject({ key: "billing", name: "Quotation & Billing", price: 299, days: 10, amount: expected });
    expect(invoice!.subtotal).toBeCloseTo(invoice!.lines.reduce((n: number, l: { amount: number }) => n + l.amount, 0) + expected, 2);
    expect(invoice!.total).toBeCloseTo(invoice!.subtotal + invoice!.gstAmount, 2);
  });
});
