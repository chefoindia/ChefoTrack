import { Types } from "mongoose";
import { env } from "../../config/env";
import { Invoice, Payment } from "../../models";
import { AppError, badRequest, conflict, notFound } from "../../utils/errors";

/* Online payment gateway — WORK IN PROGRESS, NOT ACTIVE.

   The owner portal already shows the full "Pay now" screen (UPI, cards, net
   banking). Until PAYMENT_GATEWAY is set and a provider is wired in, starting a
   payment answers 503 PAYMENT_GATEWAY_INACTIVE and the screen explains how to
   pay offline instead. Nothing about an unpaid invoice ever blocks a company.

   To switch on Razorpay later:
     1. set PAYMENT_GATEWAY=razorpay, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET;
     2. implement createOrder() below (Razorpay Orders API, amount in paise,
        receipt = invoice number) and return { orderId, keyId, amount };
     3. add a webhook route that verifies the signature and calls
        recordPayment({ provider: "razorpay", reference: payment_id, ... }). */

export const PAYMENT_METHODS = [
  { key: "upi", label: "UPI", hint: "Google Pay, PhonePe, Paytm, BHIM" },
  { key: "card", label: "Debit / credit card", hint: "Visa, Mastercard, RuPay" },
  { key: "netbanking", label: "Net banking", hint: "All major Indian banks" },
] as const;

export function gatewayStatus() {
  const configured = env.PAYMENT_GATEWAY === "razorpay" && !!env.RAZORPAY_KEY_ID && !!env.RAZORPAY_KEY_SECRET;
  return {
    provider: env.PAYMENT_GATEWAY === "none" ? null : env.PAYMENT_GATEWAY,
    // Even when configured, stays off until createOrder() is implemented.
    active: false,
    configured,
    methods: PAYMENT_METHODS,
    message: "Online payment is coming soon. For now, pay by UPI or bank transfer and we will mark the bill as paid.",
  };
}

/** Start an online payment for an invoice. Not active yet. */
export async function createOrder(companyId: Types.ObjectId, invoiceId: string, method: string) {
  const inv = await Invoice.findOne({ _id: invoiceId, companyId }).lean();
  if (!inv) throw notFound("Invoice");
  if (inv.status === "paid") throw conflict("This bill is already paid.", "ALREADY_PAID");
  if (inv.status === "void") throw badRequest("This bill was cancelled.");
  if (!PAYMENT_METHODS.some((m) => m.key === method)) throw badRequest("Choose UPI, card or net banking.");
  throw new AppError(503, "PAYMENT_GATEWAY_INACTIVE", gatewayStatus().message);
}

/** Record money received (manual today, the gateway webhook later) and settle the invoice when fully paid. */
export async function recordPayment(input: {
  invoiceId: string;
  amount?: number;
  method: string;
  reference?: string;
  note?: string;
  paidAt?: Date;
  provider?: string;
  recordedBy: string;
}) {
  const inv = await Invoice.findById(input.invoiceId).lean();
  if (!inv) throw notFound("Invoice");
  if (inv.status === "void") throw badRequest("This bill was cancelled.");
  const already = await paidSoFar(inv._id);
  const due = Math.round((inv.total - already) * 100) / 100;
  if (due <= 0) throw conflict("This bill is already fully paid.", "ALREADY_PAID");
  const amount = Math.round((input.amount ?? due) * 100) / 100;
  if (amount <= 0) throw badRequest("Enter the amount received.");
  if (amount > due + 0.009) throw badRequest(`Only ₹${due.toFixed(2)} is still due on this bill.`);
  const paidAt = input.paidAt ?? new Date();
  const p = await Payment.create({
    companyId: inv.companyId,
    invoiceId: inv._id,
    amount,
    method: input.method,
    status: "succeeded",
    provider: input.provider ?? "manual",
    reference: input.reference ?? "",
    note: input.note ?? "",
    paidAt,
    recordedBy: input.recordedBy,
  });
  const settled = Math.abs(already + amount - inv.total) < 0.01;
  const updated = await Invoice.findByIdAndUpdate(
    inv._id,
    { $set: settled ? { status: "paid", paidAt, paymentNote: [input.method, input.reference].filter(Boolean).join(" · ") } : {} },
    { new: true },
  ).lean();
  return { payment: p.toObject(), invoice: updated };
}

export async function paidSoFar(invoiceId: Types.ObjectId) {
  const r = await Payment.aggregate([{ $match: { invoiceId, status: "succeeded" } }, { $group: { _id: null, n: { $sum: "$amount" } } }]);
  return Math.round((r[0]?.n ?? 0) * 100) / 100;
}
