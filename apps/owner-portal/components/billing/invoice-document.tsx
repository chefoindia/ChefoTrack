"use client";

import { DateTime } from "luxon";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { dayRange, inr, inrShort, invoiceStatus, monthName, paymentMethod, type Invoice, type PaymentRow } from "@/lib/billing";
import { Logo } from "@/components/brand";
import { Badge } from "@/components/ui/badge";

/** The bill as a document: the same on screen and on paper. */
export function InvoiceDocument({ data }: { data: { invoice: Invoice; payments: PaymentRow[]; paidAmount: number; balance: number } }) {
  const { fmt } = useAuth();
  const { invoice: i, payments, paidAmount, balance } = data;
  const st = invoiceStatus[i.status];
  const lines = i.lines ?? [];
  const showFree = lines.some((l) => l.freeDays > 0);
  const addons = i.addons ?? [];
  const employeeAmount = lines.reduce((s, l) => s + l.amount, 0);
  const seller = i.seller ?? {};
  const to = i.billTo ?? {};

  return (
    <article className="invoice-print relative mx-auto max-w-4xl overflow-hidden rounded-2xl border border-line bg-white shadow-sm print:max-w-none print:rounded-none print:border-0 print:shadow-none">
      {i.status === "paid" && (
        <div className="pointer-events-none absolute right-8 top-28 rotate-[-12deg] rounded-lg border-4 border-emerald-500/70 px-4 py-1 text-3xl font-black tracking-widest text-emerald-600/70">PAID</div>
      )}
      {/* header */}
      <header className="flex flex-col gap-6 border-b border-line bg-surface/50 px-8 py-7 sm:flex-row sm:items-start sm:justify-between print:bg-white">
        <div>
          <Logo href="/" />
          <div className="mt-3 text-sm text-muted">
            <p className="font-semibold text-ink">{seller.name}</p>
            {seller.address && <p>{seller.address}</p>}
            <p>
              {[seller.phone, seller.email].filter(Boolean).join(" · ")}
            </p>
            {seller.gstin && <p>GSTIN {seller.gstin}</p>}
          </div>
        </div>
        <div className="sm:text-right">
          <p className="text-2xl font-bold tracking-tight text-ink">Invoice</p>
          <p className="mt-1 font-mono text-sm text-ink">{i.number}</p>
          <div className="mt-2">
            <Badge tone={st.tone} dot>
              {st.label}
            </Badge>
          </div>
        </div>
      </header>

      {/* parties and dates */}
      <section className="grid gap-6 px-8 py-6 sm:grid-cols-3">
        <div className="sm:col-span-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Bill to</p>
          <p className="mt-1.5 font-semibold text-ink">{to.name}</p>
          {to.address && <p className="text-sm text-muted">{to.address}</p>}
          <p className="text-sm text-muted">{[to.phone, to.email].filter(Boolean).join(" · ")}</p>
          {to.gstin && <p className="text-sm text-muted">GSTIN {to.gstin}</p>}
          {to.code && <p className="text-sm text-muted">Company code {to.code}</p>}
        </div>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:col-span-2 sm:grid-cols-4">
          <Meta label="Billing month" value={monthName(i.period)} />
          <Meta label="Period" value={`${DateTime.fromISO(i.periodStart).toFormat("d LLL")} – ${DateTime.fromISO(i.periodEnd).toFormat("d LLL yyyy")}`} />
          <Meta label="Issued on" value={fmt.date(i.issuedAt)} />
          <Meta label={i.status === "paid" ? "Paid on" : "Due by"} value={i.status === "paid" ? fmt.date(i.paidAt) : fmt.day(i.dueOn, "d LLL yyyy")} />
        </dl>
      </section>

      {/* summary */}
      <section className="mx-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-4">
        <Box label="Employees billed" value={String(i.employees)} />
        <Box label="Employee-days" value={String(i.employeeDays)} />
        {addons.length ? (
          <Box label="Paid modules" value={addons.map((a) => a.name).join(", ")} small />
        ) : (
          <Box label="Price" value={`${inrShort(i.pricePerEmployee)} / employee / month`} small />
        )}
        <Box label="Total" value={inr(i.total)} strong />
      </section>

      {/* lines */}
      <section className="px-8 py-6">
        <h2 className="text-sm font-semibold text-ink">Employee-wise breakdown</h2>
        <p className="mt-0.5 text-xs text-muted">
          Each line: {inrShort(i.pricePerEmployee)} × days active ÷ {i.daysInMonth} days in {monthName(i.period, "LLLL")}.
        </p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
                <th className="py-2 pr-3 font-semibold">#</th>
                <th className="py-2 pr-3 font-semibold">Employee</th>
                <th className="py-2 pr-3 font-semibold">Active dates</th>
                <th className="py-2 pr-3 text-right font-semibold">Days charged</th>
                {showFree && <th className="py-2 pr-3 text-right font-semibold">Free days</th>}
                <th className="py-2 pr-3 text-right font-semibold">Rate</th>
                <th className="py-2 text-right font-semibold">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {lines.map((l, n) => (
                <tr key={l.employeeId} className="break-inside-avoid">
                  <td className="py-2 pr-3 tabular-nums text-muted">{n + 1}</td>
                  <td className="py-2 pr-3">
                    <span className="font-medium text-ink">{l.name}</span>
                    {l.code && <span className="ml-2 text-xs text-muted">{l.code}</span>}
                  </td>
                  <td className="whitespace-nowrap py-2 pr-3 text-muted">{dayRange(l.firstDay, l.lastDay)}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">
                    {l.days} / {i.daysInMonth}
                  </td>
                  {showFree && <td className="py-2 pr-3 text-right tabular-nums text-sky-700">{l.freeDays || "—"}</td>}
                  <td className="py-2 pr-3 text-right tabular-nums text-muted">{inrShort(i.pricePerEmployee)}</td>
                  <td className="py-2 text-right font-medium tabular-nums text-ink">{inr(l.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {addons.length > 0 && (
          <p className="mt-2 text-right text-sm text-muted">
            Employees total <span className="ml-3 font-medium tabular-nums text-ink">{inr(employeeAmount)}</span>
          </p>
        )}
      </section>

      {/* paid modules */}
      {addons.length > 0 && (
        <section className="border-t border-line px-8 py-6">
          <h2 className="text-sm font-semibold text-ink">Paid modules</h2>
          <p className="mt-0.5 text-xs text-muted">
            A flat monthly price per company, charged for the days the module was switched on: price × days on ÷ {i.daysInMonth} days in {monthName(i.period, "LLLL")}.
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
                  <th className="py-2 pr-3 font-semibold">Module</th>
                  <th className="py-2 pr-3 font-semibold">Switched on</th>
                  <th className="py-2 pr-3 text-right font-semibold">Days charged</th>
                  {addons.some((a) => a.freeDays > 0) && <th className="py-2 pr-3 text-right font-semibold">Free days</th>}
                  <th className="py-2 pr-3 text-right font-semibold">Price</th>
                  <th className="py-2 text-right font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {addons.map((a) => (
                  <tr key={a.key} className="break-inside-avoid">
                    <td className="py-2 pr-3 font-medium text-ink">{a.name}</td>
                    <td className="whitespace-nowrap py-2 pr-3 text-muted">{dayRange(a.firstDay, a.lastDay)}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">
                      {a.days} / {i.daysInMonth}
                    </td>
                    {addons.some((x) => x.freeDays > 0) && <td className="py-2 pr-3 text-right tabular-nums text-sky-700">{a.freeDays || "—"}</td>}
                    <td className="whitespace-nowrap py-2 pr-3 text-right tabular-nums text-muted">{inrShort(a.price)} / month</td>
                    <td className="py-2 text-right font-medium tabular-nums text-ink">{inr(a.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* totals */}
      <section className="flex flex-col gap-6 border-t border-line px-8 py-6 sm:flex-row sm:justify-between">
        <div className="max-w-sm text-xs text-muted">
          {i.freeEmployeeDays > 0 && (
            <p className="mb-2">
              Free trial{i.trialEndsOn ? ` until ${fmt.day(i.trialEndsOn, "d LLL yyyy")}` : ""}: {i.freeEmployeeDays} employee-days were not charged.
            </p>
          )}
          <p>Only active employees are charged. Invited, suspended, deactivated and removed employees, and owner/admin/supervisor logins, are free.</p>
        </div>
        <dl className="w-full space-y-1.5 text-sm sm:w-72">
          {i.gstPercent > 0 ? (
            <>
              <Row label={addons.length ? "Subtotal (employees + modules)" : `Subtotal (${i.employeeDays} employee-days)`} value={inr(i.subtotal)} />
              <Row label={`GST ${i.gstPercent}%`} value={inr(i.gstAmount)} />
              <Row label="Total" value={inr(i.total)} strong />
            </>
          ) : (
            <>
              {addons.length > 0 && <Row label={`Employees (${i.employeeDays} employee-days)`} value={inr(employeeAmount)} />}
              {addons.map((a) => (
                <Row key={a.key} label={a.name} value={inr(a.amount)} />
              ))}
              <Row label={addons.length ? "Total" : `Total (${i.employeeDays} employee-days)`} value={inr(i.total)} strong />
            </>
          )}
          {paidAmount > 0 && <Row label="Paid" value={`− ${inr(paidAmount)}`} />}
          <Row label={balance > 0 ? "Balance due" : "Balance"} value={inr(balance)} strong={balance > 0} accent={balance > 0} />
        </dl>
      </section>

      {/* payments */}
      {payments.length > 0 && (
        <section className="border-t border-line px-8 py-5">
          <h2 className="text-sm font-semibold text-ink">Payments received</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {payments.map((p) => (
              <li key={p._id} className="flex flex-wrap justify-between gap-2 text-muted">
                <span>
                  {fmt.date(p.paidAt)} · {paymentMethod[p.method] ?? p.method}
                  {p.reference && ` · ${p.reference}`}
                </span>
                <span className="font-medium tabular-nums text-ink">{inr(p.amount)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <footer className={cn("border-t border-line bg-surface/50 px-8 py-5 text-xs text-muted print:bg-white")}>
        {i.status !== "paid" && (
          <p className="mb-1">
            <b className="text-ink">How to pay:</b>{" "}
            {seller.upi ? `Send it to UPI ID ${seller.upi}, or call / WhatsApp ${seller.phone} for bank details.` : `Call or WhatsApp ${seller.phone} for our UPI or bank details.`} Write {i.number} in the payment note.
          </p>
        )}
        <p>This is a computer-generated bill from ChefoTrack and needs no signature. Questions about this bill? Call {seller.phone}.</p>
      </footer>
    </article>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="font-medium text-ink">{value}</dd>
    </div>
  );
}

function Box({ label, value, strong, small }: { label: string; value: string; strong?: boolean; small?: boolean }) {
  return (
    <div className="bg-white px-4 py-3">
      <p className="text-xs text-muted">{label}</p>
      <p className={cn("mt-0.5 tabular-nums text-ink", strong ? "text-lg font-bold" : small ? "text-sm font-medium" : "text-lg font-semibold")}>{value}</p>
    </div>
  );
}

function Row({ label, value, strong, accent }: { label: string; value: string; strong?: boolean; accent?: boolean }) {
  return (
    <div className={cn("flex justify-between gap-4", strong && "border-t border-line pt-1.5 text-base font-semibold text-ink", accent && "text-amber-700")}>
      <dt className={strong ? "" : "text-muted"}>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}
