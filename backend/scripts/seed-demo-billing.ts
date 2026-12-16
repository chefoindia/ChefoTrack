/* Billing history for the DEMO company — DEV DATABASE ONLY.

   Gives "Kalinga Field Services" (made by seed-demo.ts) a believable billing
   past so the Billing screens have something to show:
     - customer since 1 Oct 2026, free trial 1–14 Oct;
     - October: 11 staff all month;
     - November: Smruti joins on 1 Nov, Sourav on 18 Nov;
     - December: Subhashree joins on 3 Dec (everyone else carries on);
     - October's bill is paid by UPI, November's is unpaid.

   Touches only this company's Subscription, BillingDay, Invoice and Payment
   records and its createdAt date. Employees, users and sign-ins are left as
   they are, so phones signed in to the demo stay signed in. Re-runnable.
   Refuses to run with NODE_ENV=production.

     npx tsx scripts/seed-demo-billing.ts */
import { DateTime } from "luxon";
import { env } from "../src/config/env";
import { connectDatabase, disconnectDatabase } from "../src/database/connect";
import { BillingDay, Company, Employee, Invoice, Payment, Subscription } from "../src/models";
import { generateInvoice } from "../src/modules/billing/billing.service";
import { recordPayment } from "../src/modules/billing/payments.service";

const COMPANY_EMAIL = "contact@kalinga-field.example.test";
const TZ = "Asia/Kolkata";
const JOINS: Record<string, string> = {
  "Smruti Ranjan Das": "2026-11-01",
  "Sourav Mishra": "2026-11-18",
  "Subhashree Mohanty": "2026-12-03",
};

async function main() {
  if (env.NODE_ENV === "production") throw new Error("seed-demo-billing refuses to run with NODE_ENV=production");
  await connectDatabase(env.MONGODB_URI);
  const c = await Company.findOne({ email: COMPANY_EMAIL }).lean();
  if (!c) throw new Error("Demo company not found. Run `npm run seed:demo` first.");
  const companyId = c._id;

  const since = DateTime.fromISO("2026-10-01", { zone: TZ });
  await Company.collection.updateOne({ _id: companyId }, { $set: { createdAt: since.toJSDate() } });
  await Subscription.updateOne(
    { companyId },
    { $set: { planKey: "per_employee", status: "active", trialEndsAt: since.plus({ days: 13 }).endOf("day").toJSDate() } },
    { upsert: true },
  );

  const payments = await Payment.find({ companyId }, { _id: 1 }).lean();
  await Payment.deleteMany({ _id: { $in: payments.map((p) => p._id) } });
  await Invoice.deleteMany({ companyId });
  await BillingDay.deleteMany({ companyId });

  const staff = await Employee.find({ companyId, deletedAt: null, status: "active" }, { name: 1 }).lean();
  const today = DateTime.now().setZone(TZ).toISODate()!;
  const docs = [];
  for (let d = since; d.toISODate()! < today; d = d.plus({ days: 1 })) {
    const day = d.toISODate()!;
    const ids = staff.filter((e) => !JOINS[e.name] || JOINS[e.name] <= day).map((e) => e._id);
    docs.push({ companyId, day, employeeIds: ids, source: "live" });
  }
  await BillingDay.insertMany(docs);

  const oct = await generateInvoice(companyId, "2026-10");
  const nov = await generateInvoice(companyId, "2026-11");
  // Back-date them to when they would have been issued.
  await Invoice.updateOne({ _id: oct.invoice!._id }, { $set: { issuedAt: new Date("2026-11-01T03:30:00Z"), dueOn: "2026-11-11" } });
  await Invoice.updateOne({ _id: nov.invoice!._id }, { $set: { issuedAt: new Date("2026-12-01T03:30:00Z"), dueOn: "2026-12-11" } });
  await recordPayment({
    invoiceId: String(oct.invoice!._id),
    method: "upi",
    reference: "UPI 6421 8890 1173",
    note: "Paid by the owner from PhonePe",
    paidAt: new Date("2026-11-06T06:12:00Z"),
    recordedBy: "seed-demo-billing",
  });

  for (const i of await Invoice.find({ companyId }).sort({ period: 1 }).lean()) {
    console.log(`✓ ${i.number}  ${i.period}  ${i.employees} staff  ${i.employeeDays} staff-days  ₹${i.total.toFixed(2)}  ${i.status}`);
  }
  console.log(`✓ ${docs.length} days of usage from ${since.toISODate()} to yesterday`);
  await disconnectDatabase();
}

main().catch(async (e) => {
  console.error(e);
  await disconnectDatabase().catch(() => undefined);
  process.exit(1);
});
