import { Router } from "express";
import { DateTime } from "luxon";
import { Types } from "mongoose";
import { z } from "zod";
import { cid, requireAnyPermission, requirePermission } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { BizInvoice, BizPayment, Company, CreditNote, Customer, Quotation, Refund, WorkOrder } from "../../models";
import { ah, badRequest, notFound } from "../../utils/errors";
import { audit } from "../../utils/audit";
import { addDays } from "../../utils/time";
import { send, type Table } from "../reports/reports.routes";
import { bizSettings, displayStatus, expireQuotations, isoDay, objectId, requireBusiness, today, unallocated } from "./service";
import { formatAmount, money, percent } from "./money";
import { addressLines, blankView, designFor, fmtDay, safeFilename, type DocView } from "./pdf/view";
import { renderPdf } from "./pdf/render";
import { sendPdf } from "./quotations.routes";

/* The business dashboard, financial reports (with CSV / Excel / PDF export)
   and customer statements. Every figure counts confirmed money only:
   pending payments are listed apart and never counted as received. */
export const businessReports = Router();
businessReports.use(requireBusiness("billing"));

const rupees = (p: number) => Math.round(p) / 100;
const daysBetween = (a: string, b: string) => Math.round(DateTime.fromISO(b).diff(DateTime.fromISO(a), "days").days);

/* ---------------- dashboard ---------------- */

businessReports.get(
  "/overview",
  requireAnyPermission("invoices.view", "quotations.view", "payments.view", "workorders.view"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const day = await today(companyId);
    await expireQuotations(companyId, day);
    const monthStart = `${day.slice(0, 8)}01`;
    const since90 = addDays(day, -90);
    const sixMonths = DateTime.fromISO(monthStart).minus({ months: 5 }).toISODate()!;
    const perms = req.auth!.permissions;
    const can = (p: string) => perms.has(p as never);
    const [quoteStats, conv, expiring, woStats, woApprovals, invStats, openInv, payMonth, pending, monthlyInv, monthlyPay, recentQuotes, recentInv, recentPays] = await Promise.all([
      Quotation.aggregate([{ $match: { companyId, isLatest: true } }, { $group: { _id: "$status", n: { $sum: 1 }, value: { $sum: "$totals.grandTotal" } } }]),
      Quotation.aggregate([{ $match: { companyId, date: { $gte: since90 }, status: { $in: ["approved", "rejected", "expired"] } } }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
      Quotation.find({ companyId, isLatest: true, status: { $in: ["sent", "viewed"] }, validUntil: { $gte: day, $lte: addDays(day, 3) } }, { number: 1, "customer.name": 1, validUntil: 1, "totals.grandTotal": 1, status: 1 }).sort({ validUntil: 1 }).limit(10).lean(),
      WorkOrder.aggregate([{ $match: { companyId } }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
      WorkOrder.find({ companyId, status: { $ne: "cancelled" }, items: { $elemMatch: { approvalStatus: "pending", removed: { $ne: true } } } }, { number: 1, "customer.name": 1, status: 1 }).limit(10).lean(),
      BizInvoice.aggregate([{ $match: { companyId, status: { $nin: ["draft", "cancelled"] }, date: { $gte: monthStart, $lte: day } } }, { $group: { _id: null, n: { $sum: 1 }, value: { $sum: "$totals.grandTotal" } } }]),
      BizInvoice.find({ companyId, status: { $in: ["issued", "partially_paid"] }, balance: { $gt: 0 } }, { number: 1, "customer.name": 1, customerId: 1, dueDate: 1, balance: 1, date: 1, status: 1 }).lean(),
      BizPayment.aggregate([{ $match: { companyId, status: { $in: ["confirmed", "refunded"] }, date: { $gte: monthStart, $lte: day } } }, { $group: { _id: null, n: { $sum: 1 }, value: { $sum: "$amount" }, refunded: { $sum: "$refundedAmount" } } }]),
      BizPayment.find({ companyId, status: "pending" }, { number: 1, customerName: 1, amount: 1, method: 1, date: 1, reference: 1 }).sort({ date: 1 }).limit(20).lean(),
      BizInvoice.aggregate([{ $match: { companyId, status: { $nin: ["draft", "cancelled"] }, date: { $gte: sixMonths } } }, { $group: { _id: { $substr: ["$date", 0, 7] }, value: { $sum: "$totals.grandTotal" } } }]),
      BizPayment.aggregate([{ $match: { companyId, status: { $in: ["confirmed", "refunded"] }, date: { $gte: sixMonths } } }, { $group: { _id: { $substr: ["$date", 0, 7] }, value: { $sum: { $subtract: ["$amount", "$refundedAmount"] } } } }]),
      Quotation.find({ companyId, isLatest: true }, { number: 1, "customer.name": 1, status: 1, "totals.grandTotal": 1, date: 1, updatedAt: 1 }).sort({ updatedAt: -1 }).limit(6).lean(),
      BizInvoice.find({ companyId, status: { $ne: "cancelled" } }, { number: 1, "customer.name": 1, status: 1, "totals.grandTotal": 1, balance: 1, dueDate: 1, date: 1, updatedAt: 1 }).sort({ updatedAt: -1 }).limit(6).lean(),
      BizPayment.find({ companyId }, { number: 1, receiptNumber: 1, customerName: 1, status: 1, amount: 1, method: 1, date: 1, updatedAt: 1 }).sort({ updatedAt: -1 }).limit(6).lean(),
    ]);

    const q = Object.fromEntries(quoteStats.map((s) => [s._id, { n: s.n, value: s.value }])) as Record<string, { n: number; value: number }>;
    const c = Object.fromEntries(conv.map((s) => [s._id, s.n])) as Record<string, number>;
    const decided = (c.approved ?? 0) + (c.rejected ?? 0) + (c.expired ?? 0);
    const aging = { notDue: 0, d0_30: 0, d31_60: 0, d61_90: 0, d90: 0 };
    let outstanding = 0;
    let overdue = 0;
    let overdueCount = 0;
    const byCustomer = new Map<string, { customerId: string; name: string; outstanding: number; overdue: number }>();
    for (const i of openInv) {
      outstanding += i.balance;
      const late = i.dueDate < day ? daysBetween(i.dueDate, day) : -1;
      if (late < 0) aging.notDue += i.balance;
      else if (late <= 30) aging.d0_30 += i.balance;
      else if (late <= 60) aging.d31_60 += i.balance;
      else if (late <= 90) aging.d61_90 += i.balance;
      else aging.d90 += i.balance;
      if (late >= 1) {
        overdue += i.balance;
        overdueCount++;
      }
      const k = String(i.customerId);
      const row = byCustomer.get(k) ?? { customerId: k, name: i.customer?.name ?? "", outstanding: 0, overdue: 0 };
      row.outstanding += i.balance;
      if (late >= 1) row.overdue += i.balance;
      byCustomer.set(k, row);
    }
    const months = Array.from({ length: 6 }, (_, k) => DateTime.fromISO(sixMonths).plus({ months: k }).toFormat("yyyy-MM"));
    const mi = new Map(monthlyInv.map((m) => [m._id, m.value]));
    const mp = new Map(monthlyPay.map((m) => [m._id, m.value]));
    res.json({
      day,
      quotations: can("quotations.view")
        ? {
            draft: q.draft ?? { n: 0, value: 0 },
            open: { n: (q.sent?.n ?? 0) + (q.viewed?.n ?? 0), value: (q.sent?.value ?? 0) + (q.viewed?.value ?? 0) },
            approved: q.approved ?? { n: 0, value: 0 },
            rejected: q.rejected ?? { n: 0, value: 0 },
            expired: q.expired ?? { n: 0, value: 0 },
            conversionRate: decided ? Math.round(((c.approved ?? 0) / decided) * 1000) / 10 : null,
            expiringSoon: expiring,
          }
        : null,
      workOrders: can("workorders.view") ? { byStatus: Object.fromEntries(woStats.map((s) => [s._id, s.n])), waitingApproval: woApprovals } : null,
      invoices: can("invoices.view")
        ? {
            thisMonth: invStats[0] ? { n: invStats[0].n, value: invStats[0].value } : { n: 0, value: 0 },
            outstanding,
            overdue,
            overdueCount,
            aging,
            overdueList: openInv.filter((i) => i.dueDate < day).sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 8).map((i) => ({ ...i, daysLate: daysBetween(i.dueDate, day) })),
            topCustomers: [...byCustomer.values()].sort((a, b) => b.outstanding - a.outstanding).slice(0, 6),
          }
        : null,
      payments: can("payments.view")
        ? {
            receivedThisMonth: payMonth[0] ? payMonth[0].value - payMonth[0].refunded : 0,
            receivedCount: payMonth[0]?.n ?? 0,
            pending: { n: pending.length, amount: pending.reduce((a, p) => a + p.amount, 0), list: pending.slice(0, 8) },
          }
        : null,
      monthly: months.map((m) => ({ month: m, invoiced: can("invoices.view") ? mi.get(m) ?? 0 : 0, received: can("payments.view") ? mp.get(m) ?? 0 : 0 })),
      recent: {
        quotations: can("quotations.view") ? recentQuotes : [],
        invoices: can("invoices.view") ? recentInv.map((i) => ({ ...i, displayStatus: displayStatus(i, day) })) : [],
        payments: can("payments.view") ? recentPays : [],
      },
    });
  }),
);

/* ---------------- reports ---------------- */

export const BIZ_REPORTS = {
  quotations: "Quotations",
  conversion: "Quotation conversion by month",
  invoices: "Invoices (sales register)",
  received: "Payments received",
  pending_payments: "Payments waiting for confirmation",
  outstanding: "Outstanding invoices (receivables ageing)",
  overdue: "Overdue invoices",
  customers: "Customer-wise summary",
  services: "Service-wise sales",
  tax: "GST summary",
  methods: "Payment methods",
  credit_notes: "Credit notes",
  refunds: "Refunds",
} as const;
type BizReport = keyof typeof BIZ_REPORTS;

const reportQuery = z.object({
  from: isoDay.optional(),
  to: isoDay.optional(),
  customerId: objectId.optional(),
  status: z.string().max(200).optional(),
  method: z.string().max(200).optional(),
  format: z.enum(["json", "csv", "xlsx", "pdf"]).default("json"),
});
type RQ = z.infer<typeof reportQuery>;
type Summary = { label: string; value: string; strong?: boolean }[];
type BuiltReport = Table & { summary: Summary; money: string[] };

async function build(type: BizReport, companyId: Types.ObjectId, q: RQ): Promise<BuiltReport> {
  const day = await today(companyId);
  const st = await bizSettings(companyId);
  const cur = st.currency ?? "INR";
  const f = st.dateFormat ?? "dd/MM/yyyy";
  const to = q.to ?? day;
  const from = q.from ?? `${to.slice(0, 8)}01`;
  if (from > to) throw badRequest("\"From\" must be before \"To\".");
  if (DateTime.fromISO(to).diff(DateTime.fromISO(from), "days").days > 3700) throw badRequest("Choose a range of at most ten years.");
  const range = { $gte: from, $lte: to };
  const cust = q.customerId ? { customerId: new Types.ObjectId(q.customerId) } : {};
  const M = (p: number) => money(p, cur);
  const title = `${BIZ_REPORTS[type]}, ${fmtDay(from, f)} to ${fmtDay(to, f)}`;

  switch (type) {
    case "quotations": {
      const filter: Record<string, unknown> = { companyId, date: range, ...cust };
      if (q.status) filter.status = { $in: q.status.split(",") };
      const rows = await Quotation.find(filter, { number: 1, date: 1, validUntil: 1, "customer.name": 1, status: 1, totals: 1, title: 1 }).sort({ date: 1 }).lean();
      const by = (s: string) => rows.filter((r) => r.status === s);
      const value = (xs: typeof rows) => xs.reduce((a, r) => a + (r.totals?.grandTotal ?? 0), 0);
      const decided = by("approved").length + by("rejected").length + by("expired").length;
      return {
        title,
        money: ["taxable", "tax", "total"],
        columns: [
          { key: "number", label: "Quotation", width: 16 },
          { key: "date", label: "Date", width: 11 },
          { key: "validUntil", label: "Valid until", width: 11 },
          { key: "customer", label: "Customer", width: 24 },
          { key: "title", label: "Job", width: 22 },
          { key: "status", label: "Status", width: 10 },
          { key: "taxable", label: "Taxable", width: 12 },
          { key: "tax", label: "Tax", width: 10 },
          { key: "total", label: "Total", width: 12 },
        ],
        rows: rows.map((r) => ({ number: r.number, date: fmtDay(r.date, f), validUntil: fmtDay(r.validUntil, f), customer: r.customer?.name ?? "", title: r.title ?? "", status: r.status, taxable: rupees((r.totals?.taxable ?? 0) + (r.totals?.chargesTaxable ?? 0)), tax: rupees(r.totals?.tax ?? 0), total: rupees(r.totals?.grandTotal ?? 0) })),
        summary: [
          { label: "Quotations", value: String(rows.length) },
          { label: "Total quoted", value: M(value(rows)) },
          { label: "Approved", value: `${by("approved").length} · ${M(value(by("approved")))}` },
          { label: "Rejected", value: String(by("rejected").length) },
          { label: "Conversion", value: decided ? `${Math.round((by("approved").length / decided) * 1000) / 10}%` : "-", strong: true },
        ],
      };
    }
    case "conversion": {
      const agg = await Quotation.aggregate([
        { $match: { companyId, date: range, ...cust, status: { $ne: "draft" } } },
        { $group: { _id: { m: { $substr: ["$date", 0, 7] }, s: "$status" }, n: { $sum: 1 }, value: { $sum: "$totals.grandTotal" } } },
      ]);
      const months = [...new Set(agg.map((a) => a._id.m as string))].sort();
      const get = (m: string, s: string) => agg.find((a) => a._id.m === m && a._id.s === s) ?? { n: 0, value: 0 };
      const rows = months.map((m) => {
        const sent = agg.filter((a) => a._id.m === m).reduce((x, a) => x + a.n, 0);
        const ap = get(m, "approved");
        const decided = ap.n + get(m, "rejected").n + get(m, "expired").n;
        return { month: DateTime.fromISO(`${m}-01`).toFormat("MMM yyyy"), sent, approved: ap.n, rejected: get(m, "rejected").n, expired: get(m, "expired").n, open: get(m, "sent").n + get(m, "viewed").n, approvedValue: rupees(ap.value), rate: decided ? `${Math.round((ap.n / decided) * 1000) / 10}%` : "-" };
      });
      return {
        title,
        money: ["approvedValue"],
        columns: [
          { key: "month", label: "Month", width: 12 },
          { key: "sent", label: "Sent", width: 8 },
          { key: "open", label: "Open", width: 8 },
          { key: "approved", label: "Approved", width: 9 },
          { key: "rejected", label: "Rejected", width: 9 },
          { key: "expired", label: "Expired", width: 9 },
          { key: "approvedValue", label: "Approved value", width: 14 },
          { key: "rate", label: "Conversion", width: 10 },
        ],
        rows,
        summary: [{ label: "Approved value", value: M(rows.reduce((a, r) => a + r.approvedValue * 100, 0)), strong: true }],
      };
    }
    case "invoices": {
      const filter: Record<string, unknown> = { companyId, date: range, status: { $nin: ["draft"] }, ...cust };
      if (q.status) filter.status = { $in: q.status.split(",") };
      const rows = await BizInvoice.find(filter, { items: 0, history: 0 }).sort({ date: 1, number: 1 }).lean();
      const live = rows.filter((r) => r.status !== "cancelled");
      const sum = (k: (r: (typeof rows)[number]) => number) => live.reduce((a, r) => a + k(r), 0);
      return {
        title,
        money: ["taxable", "cgst", "sgst", "igst", "total", "paid", "balance"],
        columns: [
          { key: "number", label: "Invoice", width: 14 },
          { key: "date", label: "Date", width: 10 },
          { key: "customer", label: "Customer", width: 19 },
          { key: "gstin", label: "GSTIN", width: 18 },
          { key: "place", label: "POS", width: 5 },
          { key: "taxable", label: "Taxable", width: 11 },
          { key: "cgst", label: "CGST", width: 9 },
          { key: "sgst", label: "SGST", width: 9 },
          { key: "igst", label: "IGST", width: 9 },
          { key: "total", label: "Total", width: 11 },
          { key: "paid", label: "Paid", width: 11 },
          { key: "balance", label: "Balance", width: 11 },
          { key: "status", label: "Status", width: 10 },
        ],
        rows: rows.map((r) => ({
          number: r.number ?? "",
          date: fmtDay(r.date, f),
          customer: r.customer?.name ?? "",
          gstin: r.customer?.gstin ?? "",
          place: r.placeOfSupply ?? "",
          taxable: rupees((r.totals?.taxable ?? 0) + (r.totals?.chargesTaxable ?? 0)),
          cgst: rupees(r.totals?.cgst ?? 0),
          sgst: rupees(r.totals?.sgst ?? 0),
          igst: rupees(r.totals?.igst ?? 0),
          total: rupees(r.totals?.grandTotal ?? 0),
          paid: rupees(r.amountPaid ?? 0),
          balance: rupees(r.status === "cancelled" ? 0 : r.balance ?? 0),
          status: ((x: string) => x.charAt(0).toUpperCase() + x.slice(1).replace(/_/g, " "))(displayStatus(r, day)),
        })),
        summary: [
          { label: "Invoices", value: String(live.length) },
          { label: "Taxable value", value: M(sum((r) => (r.totals?.taxable ?? 0) + (r.totals?.chargesTaxable ?? 0))) },
          { label: "GST", value: M(sum((r) => r.totals?.tax ?? 0)) },
          { label: "Invoiced", value: M(sum((r) => r.totals?.grandTotal ?? 0)), strong: true },
          { label: "Still to collect", value: M(sum((r) => Math.max(0, r.balance ?? 0))) },
        ],
      };
    }
    case "received":
    case "pending_payments": {
      const filter: Record<string, unknown> = { companyId, ...cust };
      if (type === "received") {
        filter.status = { $in: ["confirmed", "refunded"] };
        filter.date = range;
      } else filter.status = "pending";
      if (q.method) filter.method = { $in: q.method.split(",") };
      const rows = await BizPayment.find(filter, { history: 0 }).sort({ date: 1 }).lean();
      const label = (k: string) => st.paymentMethods?.find((m) => m.key === k)?.label ?? k;
      return {
        title: type === "pending_payments" ? `${BIZ_REPORTS[type]} (as of ${fmtDay(day, f)})` : title,
        money: ["amount", "refunded", "unapplied"],
        columns: [
          { key: "number", label: type === "received" ? "Receipt" : "Payment", width: 14 },
          { key: "date", label: "Date", width: 10 },
          { key: "customer", label: "Customer", width: 22 },
          { key: "method", label: "Method", width: 12 },
          { key: "reference", label: "Reference", width: 16 },
          { key: "kind", label: "Type", width: 9 },
          { key: "invoices", label: "Invoices", width: 20 },
          { key: "amount", label: "Amount", width: 11 },
          { key: "refunded", label: "Refunded", width: 10 },
          { key: "unapplied", label: "Unapplied", width: 10 },
        ],
        rows: rows.map((p) => ({
          number: p.receiptNumber ?? p.number,
          date: fmtDay(p.date, f),
          customer: p.customerName,
          method: label(p.method),
          reference: p.reference ?? "",
          kind: p.kind,
          invoices: p.allocations.filter((a) => a.amount - (a.releasedAmount ?? 0) > 0).map((a) => a.invoiceNumber).join(", "),
          amount: rupees(p.amount),
          refunded: rupees(p.refundedAmount ?? 0),
          unapplied: rupees(Math.max(0, unallocated(p))),
        })),
        summary: [
          { label: "Payments", value: String(rows.length) },
          { label: type === "received" ? "Received" : "Waiting for confirmation", value: M(rows.reduce((a, p) => a + p.amount, 0)), strong: true },
          ...(type === "received" ? [{ label: "Refunded since", value: M(rows.reduce((a, p) => a + (p.refundedAmount ?? 0), 0)) }] : []),
        ],
      };
    }
    case "outstanding":
    case "overdue": {
      const filter: Record<string, unknown> = { companyId, status: { $in: ["issued", "partially_paid"] }, balance: { $gt: 0 }, ...cust };
      if (type === "overdue") filter.dueDate = { $lt: day };
      const rows = await BizInvoice.find(filter, { items: 0, history: 0 }).sort({ dueDate: 1 }).lean();
      return {
        title: `${BIZ_REPORTS[type]} as of ${fmtDay(day, f)}`,
        money: ["total", "paid", "balance"],
        columns: [
          { key: "number", label: "Invoice", width: 14 },
          { key: "date", label: "Date", width: 10 },
          { key: "dueDate", label: "Due", width: 10 },
          { key: "customer", label: "Customer", width: 24 },
          { key: "phone", label: "Phone", width: 12 },
          { key: "total", label: "Total", width: 11 },
          { key: "paid", label: "Paid", width: 11 },
          { key: "balance", label: "Balance", width: 11 },
          { key: "late", label: "Days late", width: 8 },
          { key: "bucket", label: "Ageing", width: 10 },
        ],
        rows: rows.map((r) => {
          const late = r.dueDate < day ? daysBetween(r.dueDate, day) : 0;
          return {
            number: r.number ?? "",
            date: fmtDay(r.date, f),
            dueDate: fmtDay(r.dueDate, f),
            customer: r.customer?.name ?? "",
            phone: r.customer?.phone ?? "",
            total: rupees(r.totals?.grandTotal ?? 0),
            paid: rupees((r.amountPaid ?? 0) + (r.creditedAmount ?? 0)),
            balance: rupees(r.balance ?? 0),
            late: late || "",
            bucket: r.dueDate >= day ? "Not due" : late <= 30 ? "1-30 days" : late <= 60 ? "31-60 days" : late <= 90 ? "61-90 days" : "90+ days",
          };
        }),
        summary: [
          { label: "Invoices", value: String(rows.length) },
          { label: type === "overdue" ? "Overdue" : "Outstanding", value: M(rows.reduce((a, r) => a + (r.balance ?? 0), 0)), strong: true },
        ],
      };
    }
    case "customers": {
      const [inv, pays, credits, refunds, customers] = await Promise.all([
        BizInvoice.aggregate([{ $match: { companyId, status: { $nin: ["draft", "cancelled"] }, date: range, ...cust } }, { $group: { _id: "$customerId", n: { $sum: 1 }, invoiced: { $sum: "$totals.grandTotal" } } }]),
        BizPayment.aggregate([{ $match: { companyId, status: { $in: ["confirmed", "refunded"] }, date: range, ...cust } }, { $group: { _id: "$customerId", received: { $sum: "$amount" } } }]),
        CreditNote.aggregate([{ $match: { companyId, date: range, ...cust } }, { $group: { _id: "$customerId", credited: { $sum: "$amount" } } }]),
        Refund.aggregate([{ $match: { companyId, date: range, ...cust } }, { $group: { _id: "$customerId", refunded: { $sum: "$amount" } } }]),
        Customer.find({ companyId, ...(q.customerId ? { _id: q.customerId } : {}) }, { name: 1, phone: 1, gstin: 1 }).lean(),
      ]);
      const open = await BizInvoice.aggregate([{ $match: { companyId, status: { $in: ["issued", "partially_paid"] }, ...cust } }, { $group: { _id: "$customerId", outstanding: { $sum: { $cond: [{ $gt: ["$balance", 0] }, "$balance", 0] } }, overdue: { $sum: { $cond: [{ $and: [{ $gt: ["$balance", 0] }, { $lt: ["$dueDate", day] }] }, "$balance", 0] } } } }]);
      const m = <T extends { _id: Types.ObjectId }>(xs: T[]) => new Map(xs.map((x) => [String(x._id), x]));
      const [mi, mp, mc, mr, mo] = [m(inv), m(pays), m(credits), m(refunds), m(open)];
      const rows = customers
        .map((c) => {
          const k = String(c._id);
          return {
            customer: c.name,
            phone: c.phone ?? "",
            gstin: c.gstin ?? "",
            invoices: mi.get(k)?.n ?? 0,
            invoiced: rupees(mi.get(k)?.invoiced ?? 0),
            credited: rupees(mc.get(k)?.credited ?? 0),
            received: rupees(mp.get(k)?.received ?? 0),
            refunded: rupees(mr.get(k)?.refunded ?? 0),
            outstanding: rupees(mo.get(k)?.outstanding ?? 0),
            overdue: rupees(mo.get(k)?.overdue ?? 0),
          };
        })
        .filter((r) => r.invoices || r.received || r.outstanding || r.credited || r.refunded)
        .sort((a, b) => b.invoiced - a.invoiced);
      const tot = (k: keyof (typeof rows)[number]) => rows.reduce((a, r) => a + Math.round(Number(r[k]) * 100), 0);
      return {
        title,
        money: ["invoiced", "credited", "received", "refunded", "outstanding", "overdue"],
        columns: [
          { key: "customer", label: "Customer", width: 21 },
          { key: "phone", label: "Phone", width: 12 },
          { key: "gstin", label: "GSTIN", width: 18 },
          { key: "invoices", label: "Invoices", width: 8 },
          { key: "invoiced", label: "Invoiced", width: 12 },
          { key: "credited", label: "Credited", width: 10 },
          { key: "received", label: "Received", width: 12 },
          { key: "refunded", label: "Refunded", width: 10 },
          { key: "outstanding", label: "Outstanding (now)", width: 13 },
          { key: "overdue", label: "Overdue (now)", width: 12 },
        ],
        rows,
        summary: [
          { label: "Customers", value: String(rows.length) },
          { label: "Invoiced", value: M(tot("invoiced")) },
          { label: "Received", value: M(tot("received")) },
          { label: "Outstanding", value: M(tot("outstanding")), strong: true },
        ],
      };
    }
    case "services": {
      const agg = await BizInvoice.aggregate([
        { $match: { companyId, status: { $nin: ["draft", "cancelled"] }, date: range, ...cust } },
        { $unwind: "$items" },
        { $group: { _id: { name: "$items.name", unit: "$items.unit", hsn: "$items.hsnSac" }, category: { $first: "$items.category" }, qty: { $sum: "$items.quantity" }, taxable: { $sum: "$items.taxable" }, tax: { $sum: { $add: ["$items.cgst", "$items.sgst", "$items.igst"] } }, invoices: { $addToSet: "$_id" } } },
        { $sort: { taxable: -1 } },
      ]);
      return {
        title,
        money: ["taxable", "tax", "total"],
        columns: [
          { key: "service", label: "Service", width: 26 },
          { key: "category", label: "Category", width: 12 },
          { key: "hsn", label: "SAC/HSN", width: 9 },
          { key: "qty", label: "Quantity", width: 9 },
          { key: "unit", label: "Unit", width: 7 },
          { key: "invoices", label: "Invoices", width: 8 },
          { key: "taxable", label: "Taxable", width: 12 },
          { key: "tax", label: "Tax", width: 10 },
          { key: "total", label: "Total", width: 12 },
        ],
        rows: agg.map((a) => ({ service: a._id.name, category: a.category ?? "", hsn: a._id.hsn ?? "", qty: Math.round(a.qty * 1000) / 1000, unit: a._id.unit ?? "", invoices: a.invoices.length, taxable: rupees(a.taxable), tax: rupees(a.tax), total: rupees(a.taxable + a.tax) })),
        summary: [{ label: "Sales before tax (lines)", value: M(agg.reduce((x, a) => x + a.taxable, 0)), strong: true }],
      };
    }
    case "tax": {
      const [inv, cn] = await Promise.all([
        BizInvoice.aggregate([
          { $match: { companyId, status: { $nin: ["draft", "cancelled"] }, date: range, ...cust } },
          { $unwind: "$totals.taxBreakup" },
          { $group: { _id: { rate: "$totals.taxBreakup.rateBp", mode: "$taxMode" }, taxable: { $sum: "$totals.taxBreakup.taxable" }, cgst: { $sum: "$totals.taxBreakup.cgst" }, sgst: { $sum: "$totals.taxBreakup.sgst" }, igst: { $sum: "$totals.taxBreakup.igst" } } },
        ]),
        CreditNote.aggregate([
          { $match: { companyId, date: range, ...cust } },
          { $unwind: "$lines" },
          { $group: { _id: { rate: "$lines.taxRateBp", mode: "$taxMode" }, taxable: { $sum: "$lines.taxable" }, cgst: { $sum: "$lines.cgst" }, sgst: { $sum: "$lines.sgst" }, igst: { $sum: "$lines.igst" } } },
        ]),
      ]);
      const rows = [
        ...inv.map((r) => ({ doc: "Invoices", supply: r._id.mode === "inter" ? "Inter-state" : r._id.mode === "none" ? "No GST" : "Intra-state", rate: percent(r._id.rate ?? 0), taxable: rupees(r.taxable), cgst: rupees(r.cgst), sgst: rupees(r.sgst), igst: rupees(r.igst), total: rupees(r.cgst + r.sgst + r.igst) })),
        ...cn.map((r) => ({ doc: "Less: credit notes", supply: r._id.mode === "inter" ? "Inter-state" : r._id.mode === "none" ? "No GST" : "Intra-state", rate: percent(r._id.rate ?? 0), taxable: -rupees(r.taxable), cgst: -rupees(r.cgst), sgst: -rupees(r.sgst), igst: -rupees(r.igst), total: -rupees(r.cgst + r.sgst + r.igst) })),
      ];
      const net = (k: "cgst" | "sgst" | "igst" | "taxable") => inv.reduce((a, r) => a + r[k], 0) - cn.reduce((a, r) => a + r[k], 0);
      return {
        title,
        money: ["taxable", "cgst", "sgst", "igst", "total"],
        columns: [
          { key: "doc", label: "Documents", width: 16 },
          { key: "supply", label: "Supply", width: 12 },
          { key: "rate", label: "Rate", width: 7 },
          { key: "taxable", label: "Taxable value", width: 13 },
          { key: "cgst", label: "CGST", width: 11 },
          { key: "sgst", label: "SGST", width: 11 },
          { key: "igst", label: "IGST", width: 11 },
          { key: "total", label: "Total tax", width: 12 },
        ],
        rows,
        summary: [
          { label: "Net taxable value", value: M(net("taxable")) },
          { label: "Net CGST", value: M(net("cgst")) },
          { label: "Net SGST", value: M(net("sgst")) },
          { label: "Net IGST", value: M(net("igst")) },
          { label: "Net GST", value: M(net("cgst") + net("sgst") + net("igst")), strong: true },
        ],
      };
    }
    case "methods": {
      const agg = await BizPayment.aggregate([{ $match: { companyId, status: { $in: ["confirmed", "refunded", "pending"] }, date: range, ...cust } }, { $group: { _id: { m: "$method", s: "$status" }, n: { $sum: 1 }, amount: { $sum: "$amount" }, refunded: { $sum: "$refundedAmount" } } }]);
      const keys = [...new Set(agg.map((a) => a._id.m as string))];
      const label = (k: string) => st.paymentMethods?.find((m) => m.key === k)?.label ?? k;
      const rows = keys.map((k) => {
        const conf = agg.filter((a) => a._id.m === k && a._id.s !== "pending");
        const pend = agg.find((a) => a._id.m === k && a._id.s === "pending");
        return { method: label(k), payments: conf.reduce((a, x) => a + x.n, 0), received: rupees(conf.reduce((a, x) => a + x.amount, 0)), refunded: rupees(conf.reduce((a, x) => a + x.refunded, 0)), pending: rupees(pend?.amount ?? 0) };
      });
      return {
        title,
        money: ["received", "refunded", "pending"],
        columns: [
          { key: "method", label: "Method", width: 16 },
          { key: "payments", label: "Payments", width: 9 },
          { key: "received", label: "Received", width: 13 },
          { key: "refunded", label: "Refunded", width: 12 },
          { key: "pending", label: "Pending (not counted)", width: 15 },
        ],
        rows: rows.sort((a, b) => b.received - a.received),
        summary: [{ label: "Received", value: M(rows.reduce((a, r) => a + Math.round(r.received * 100), 0)), strong: true }],
      };
    }
    case "credit_notes": {
      const rows = await CreditNote.find({ companyId, date: range, ...cust }, { history: 0, lines: 0 }).sort({ date: 1 }).lean();
      return {
        title,
        money: ["taxable", "tax", "amount"],
        columns: [
          { key: "number", label: "Credit note", width: 14 },
          { key: "date", label: "Date", width: 10 },
          { key: "invoice", label: "Invoice", width: 14 },
          { key: "customer", label: "Customer", width: 22 },
          { key: "reason", label: "Reason", width: 26 },
          { key: "taxable", label: "Taxable", width: 11 },
          { key: "tax", label: "Tax", width: 10 },
          { key: "amount", label: "Amount", width: 11 },
        ],
        rows: rows.map((r) => ({ number: r.number, date: fmtDay(r.date, f), invoice: r.invoiceNumber ?? "", customer: r.customer?.name ?? "", reason: r.reason, taxable: rupees(r.taxable), tax: rupees(r.tax), amount: rupees(r.amount) })),
        summary: [{ label: "Credited", value: M(rows.reduce((a, r) => a + r.amount, 0)), strong: true }],
      };
    }
    case "refunds": {
      const rows = await Refund.find({ companyId, date: range, ...cust }, { history: 0 }).sort({ date: 1 }).lean();
      const label = (k: string) => st.paymentMethods?.find((m) => m.key === k)?.label ?? k;
      return {
        title,
        money: ["amount"],
        columns: [
          { key: "number", label: "Refund", width: 12 },
          { key: "date", label: "Date", width: 10 },
          { key: "customer", label: "Customer", width: 22 },
          { key: "payment", label: "From payment", width: 14 },
          { key: "method", label: "Method", width: 12 },
          { key: "reference", label: "Reference", width: 14 },
          { key: "reason", label: "Reason", width: 24 },
          { key: "approvedBy", label: "Approved by", width: 14 },
          { key: "amount", label: "Amount", width: 11 },
        ],
        rows: rows.map((r) => ({ number: r.number, date: fmtDay(r.date, f), customer: r.customerName ?? "", payment: r.paymentNumber ?? "", method: label(r.method), reference: r.reference ?? "", reason: r.reason, approvedBy: r.approvedByName ?? "", amount: rupees(r.amount) })),
        summary: [{ label: "Refunded", value: M(rows.reduce((a, r) => a + r.amount, 0)), strong: true }],
      };
    }
  }
}

/** A report as a branded PDF, printed with the company's report template. */
async function reportPdf(companyId: Types.ObjectId, t: BuiltReport) {
  const st = await bizSettings(companyId);
  const day = await today(companyId);
  const view: DocView = await blankView(companyId, "report", { document_number: t.title, document_date: fmtDay(day, st.dateFormat ?? "dd/MM/yyyy") });
  const cur = st.currency ?? "INR";
  Object.assign(view, {
    title: "REPORT",
    number: "",
    statusLabel: "",
    watermark: "",
    meta: [{ key: "subject", label: "Report", value: t.title }],
    billTo: null,
    serviceLocation: null,
    items: [],
    totals: [],
    words: "",
    taxSummary: [],
    paymentSummary: [],
    bank: [],
    qr: { upi: null, link: null },
    notes: "",
    terms: "",
    paymentTerms: "",
    receipt: undefined,
    statement: undefined,
    report: {
      columns: t.columns.map((c) => ({ ...c, numeric: t.money.includes(c.key) })),
      rows: t.rows.map((r) => Object.fromEntries(t.columns.map((c) => [c.key, t.money.includes(c.key) && typeof r[c.key] === "number" ? formatAmount(Math.round((r[c.key] as number) * 100), cur) : r[c.key] ?? ""]))),
      summary: t.summary,
    },
  });
  const design = await designFor(companyId, "report");
  design.page.orientation = t.columns.length > 8 ? "landscape" : design.page.orientation;
  return renderPdf(design, view);
}

businessReports.get("/reports", requirePermission("finance.reports"), ah(async (_req, res) => res.json({ types: Object.entries(BIZ_REPORTS).map(([key, label]) => ({ key, label })) })));

businessReports.get(
  "/reports/:type",
  requirePermission("finance.reports"),
  validate(reportQuery, "query"),
  ah(async (req, res) => {
    const type = req.params.type as BizReport;
    if (!(type in BIZ_REPORTS)) throw badRequest(`Unknown report. Choose one of: ${Object.keys(BIZ_REPORTS).join(", ")}.`);
    const companyId = cid(req);
    const q = req.query as unknown as RQ;
    const t = await build(type, companyId, q);
    if (q.format === "json") return res.json(t);
    await audit(req, { action: "biz.report.export", entity: "Report", entityId: type, meta: { ...q } });
    const name = safeFilename(`${BIZ_REPORTS[type]} ${q.from ?? ""} ${q.to ?? ""}`.trim());
    if (q.format === "pdf") return sendPdf(res, await reportPdf(companyId, t), name, false);
    const company = await Company.findById(companyId, { name: 1 }).lean();
    await send(res, { title: t.title, columns: t.columns, rows: t.rows }, q.format, name, company?.name ?? "");
  }),
);

/* ---------------- customer statement ---------------- */

businessReports.get(
  "/customers/:id/statement",
  requireAnyPermission("invoices.view", "payments.view"),
  validate(z.object({ from: isoDay.optional(), to: isoDay.optional(), format: z.enum(["json", "pdf", "csv", "xlsx"]).default("json") }), "query"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const c = await Customer.findOne({ _id: req.params.id, companyId }).lean();
    if (!c) throw notFound("Customer");
    const st = await bizSettings(companyId);
    const cur = st.currency ?? "INR";
    const f = st.dateFormat ?? "dd/MM/yyyy";
    const day = await today(companyId);
    const q = req.query as unknown as { from?: string; to?: string; format: string };
    const to = q.to ?? day;
    const from = q.from ?? DateTime.fromISO(to).minus({ months: 3 }).toISODate()!;
    const [inv, pays, cns, refs] = await Promise.all([
      BizInvoice.find({ companyId, customerId: c._id, status: { $nin: ["draft", "cancelled"] }, date: { $lte: to } }, { number: 1, date: 1, "totals.grandTotal": 1, title: 1 }).lean(),
      BizPayment.find({ companyId, customerId: c._id, status: { $in: ["confirmed", "refunded"] }, date: { $lte: to } }, { number: 1, receiptNumber: 1, date: 1, amount: 1, method: 1, reference: 1 }).lean(),
      CreditNote.find({ companyId, customerId: c._id, date: { $lte: to } }, { number: 1, date: 1, amount: 1, invoiceNumber: 1 }).lean(),
      Refund.find({ companyId, customerId: c._id, date: { $lte: to } }, { number: 1, date: 1, amount: 1 }).lean(),
    ]);
    const method = (k: string) => st.paymentMethods?.find((m) => m.key === k)?.label ?? k;
    type E = { date: string; doc: string; text: string; debit: number; credit: number; order: number };
    const all: E[] = [
      ...inv.map((i) => ({ date: i.date, doc: i.number ?? "", text: i.title ? `Invoice: ${i.title}` : "Invoice", debit: i.totals?.grandTotal ?? 0, credit: 0, order: 1 })),
      ...cns.map((x) => ({ date: x.date, doc: x.number, text: `Credit note on ${x.invoiceNumber}`, debit: 0, credit: x.amount, order: 2 })),
      ...pays.map((p) => ({ date: p.date, doc: p.receiptNumber ?? p.number, text: `Payment (${method(p.method)}${p.reference ? `, ${p.reference}` : ""})`, debit: 0, credit: p.amount, order: 3 })),
      ...refs.map((r) => ({ date: r.date, doc: r.number, text: "Refund paid to you", debit: r.amount, credit: 0, order: 4 })),
    ].sort((a, b) => a.date.localeCompare(b.date) || a.order - b.order);
    const opening = all.filter((e) => e.date < from).reduce((a, e) => a + e.debit - e.credit, 0);
    let bal = opening;
    const inRange = all.filter((e) => e.date >= from);
    const rows = inRange.map((e) => {
      bal += e.debit - e.credit;
      return { ...e, balance: bal };
    });
    const totals = { debit: inRange.reduce((a, e) => a + e.debit, 0), credit: inRange.reduce((a, e) => a + e.credit, 0) };
    const balText = (b: number) => `${money(Math.abs(b), cur)} ${b > 0 ? "Dr" : b < 0 ? "Cr" : ""}`.trim();
    if (q.format === "json") return res.json({ customer: { _id: c._id, name: c.name }, from, to, opening, closing: bal, totals, rows });
    const name = safeFilename(`Statement ${c.name} ${from} to ${to}`);
    if (q.format === "pdf") {
      const contact = (c.contactPerson ?? "").replace(/\s*\([^)]*\)/g, "").trim();
      const view = await blankView(companyId, "statement", {
        customer_name: c.name,
        customer_address: addressLines(c.billingAddress).join(", "),
        customer_gstin: c.gstin ?? "",
        customer_phone: c.phone ?? "",
        contact_person: contact,
        greeting: contact ? `Dear ${contact},` : "Dear Sir/Madam,",
        document_number: "Statement",
        document_date: fmtDay(day, f),
        remaining_balance: money(Math.max(bal, 0), cur),
      });
      Object.assign(view, {
        title: "STATEMENT OF ACCOUNT",
        number: "",
        meta: [
          { key: "period", label: "Period", value: `${fmtDay(from, f)} to ${fmtDay(to, f)}` },
          { key: "date", label: "Date", value: fmtDay(day, f) },
          { key: "closing", label: bal >= 0 ? "Amount due" : "Credit with us", value: money(Math.abs(bal), cur) },
        ],
        billTo: { title: "Customer", name: c.name, lines: [c.billingAddress?.line, [c.billingAddress?.city, c.billingAddress?.pin].filter(Boolean).join(" "), c.phone, c.gstin ? `GSTIN: ${c.gstin}` : ""].filter(Boolean) as string[] },
        serviceLocation: null,
        items: [],
        totals: [],
        taxSummary: [],
        paymentSummary: [
          { label: "Opening balance", value: balText(opening) },
          { label: "Invoiced and refunds", value: money(totals.debit, cur) },
          { label: "Payments and credits", value: money(totals.credit, cur) },
          { label: "Closing balance", value: balText(bal), strong: true },
        ],
        words: "",
        statement: {
          rows: [
            { date: fmtDay(from, f), doc: "", text: "Opening balance", debit: "", credit: "", balance: balText(opening), bold: true },
            ...rows.map((r) => ({ date: fmtDay(r.date, f), doc: r.doc, text: r.text, debit: r.debit ? formatAmount(r.debit, cur) : "", credit: r.credit ? formatAmount(r.credit, cur) : "", balance: balText(r.balance) })),
            { date: fmtDay(to, f), doc: "", text: "Closing balance", debit: formatAmount(totals.debit, cur), credit: formatAmount(totals.credit, cur), balance: balText(bal), bold: true },
          ],
        },
        qr: { upi: bal > 0 && st.bank?.upiId ? `upi://pay?pa=${encodeURIComponent(st.bank.upiId)}&pn=${encodeURIComponent(view.company.name)}&am=${(bal / 100).toFixed(2)}&cu=INR` : null, link: null },
        notes: "",
        terms: "",
        paymentTerms: "",
      });
      const design = await designFor(companyId, "statement");
      return sendPdf(res, await renderPdf(design, view), name, false);
    }
    const company = await Company.findById(companyId, { name: 1 }).lean();
    await send(
      res,
      {
        title: `Statement of account: ${c.name}, ${fmtDay(from, f)} to ${fmtDay(to, f)}`,
        columns: [
          { key: "date", label: "Date", width: 11 },
          { key: "doc", label: "Document", width: 15 },
          { key: "text", label: "Details", width: 30 },
          { key: "debit", label: "Debit", width: 12 },
          { key: "credit", label: "Credit", width: 12 },
          { key: "balance", label: "Balance", width: 12 },
        ],
        rows: [
          { date: fmtDay(from, f), doc: "", text: "Opening balance", debit: "", credit: "", balance: rupees(opening) },
          ...rows.map((r) => ({ date: fmtDay(r.date, f), doc: r.doc, text: r.text, debit: r.debit ? rupees(r.debit) : "", credit: r.credit ? rupees(r.credit) : "", balance: rupees(r.balance) })),
          { date: fmtDay(to, f), doc: "", text: "Closing balance", debit: rupees(totals.debit), credit: rupees(totals.credit), balance: rupees(bal) },
        ],
      },
      q.format,
      name,
      company?.name ?? "",
    );
  }),
);
