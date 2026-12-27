"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { DateTime } from "luxon";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, CalendarClock, CheckCircle2, FileText, Gift, IndianRupee, ReceiptText, TrendingUp, Users } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApiMutation } from "@/lib/queries";
import {
  inr,
  inrShort,
  invoiceStatus,
  monthName,
  paymentMethod,
  type BillingProfile,
  type BillingSummary,
  type DailyUsage,
  type MonthUsage,
  type Party,
  type PaymentRow,
} from "@/lib/billing";
import { RequirePerm } from "@/components/shell/guard";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { StatCard } from "@/components/stat-card";
import { TableSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { DailyChart, UsageTable } from "@/components/billing/usage";
import { PayDialog } from "@/components/billing/pay-dialog";

export default function BillingPage() {
  return (
    <RequirePerm roles={["company_owner", "company_admin"]} what="billing">
      <Billing />
    </RequirePerm>
  );
}

function Billing() {
  const { fmt } = useAuth();
  const q = useQuery({ queryKey: ["billing", "summary"], queryFn: () => api.get<BillingSummary>("/billing/summary") });
  const s = q.data;
  const [pay, setPay] = useState<string | null>(null);

  if (q.isError)
    return (
      <>
        <PageHeader title="Billing" />
        <Card>
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        </Card>
      </>
    );

  const price = s?.pricing.pricePerEmployee ?? 99;
  const month = s?.month;
  const oldestUnpaid = s?.invoices.filter((i) => i.status === "unpaid").at(-1);
  const trialOn = !!s?.trialEndsOn && s.trialEndsOn >= s.today;
  const payInvoice = s?.invoices.find((i) => i._id === pay);

  return (
    <>
      <PageHeader
        title="Billing"
        description={`Two modules: Employee tracking is ${inrShort(price)} per active employee a month, Quotation & Billing ${inrShort(s?.pricing.addons?.billing?.price ?? 299)} a month. You pay only for the ones switched on.`}
      />

      <div className="space-y-6">
        {month && (month as { workforceOn?: boolean }).workforceOn === false && (
          <div className="flex items-start gap-3 rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink">
            <Gift className="mt-0.5 size-5 shrink-0 text-muted" />
            <p>
              <b>Employee tracking is switched off,</b> so employees are not charged from the day after it was switched off. Switch it on again under Settings → Modules & features.
            </p>
          </div>
        )}
        {trialOn && (
          <div className="flex items-start gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900">
            <Gift className="mt-0.5 size-5 shrink-0 text-sky-600" />
            <p>
              <b>Free trial until {fmt.day(s!.trialEndsOn, "d LLLL yyyy")}.</b> Days in the trial are counted below but not charged.
            </p>
          </div>
        )}

        {s && s.due.amount > 0 && oldestUnpaid && (
          <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 sm:flex-row sm:items-center">
            <AlertCircle className="size-5 shrink-0 text-amber-600" />
            <p className="flex-1 text-sm text-amber-900">
              <b>{inr(s.due.amount)} to pay</b>
              {s.due.count === 1 ? ` — bill for ${monthName(oldestUnpaid.period)}` : ` across ${s.due.count} bills`}
              {oldestUnpaid.dueOn && <>, due by {fmt.day(oldestUnpaid.dueOn, "d LLL")}</>}. Your account keeps working meanwhile.
            </p>
            <div className="flex gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href={`/billing/invoices/${oldestUnpaid._id}`}>View bill</Link>
              </Button>
              <Button size="sm" onClick={() => setPay(oldestUnpaid._id)}>
                Pay now
              </Button>
            </div>
          </div>
        )}

        <section aria-label="Billing at a glance" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            label="Amount due"
            value={s ? inr(s.due.amount) : "—"}
            icon={<IndianRupee />}
            tone={s && s.due.amount > 0 ? "warning" : "success"}
            hint={s ? (s.due.amount > 0 ? `${s.due.count} unpaid bill${s.due.count === 1 ? "" : "s"}` : "All bills paid") : undefined}
            loading={q.isLoading}
          />
          <StatCard
            label={month ? `${monthName(month.period, "LLLL")} so far` : "This month so far"}
            value={month ? inr(month.total) : "—"}
            icon={<ReceiptText />}
            hint={month ? `${month.employeeDays} employee-days up to ${fmt.day(month.countedUpTo, "d LLL")}` : undefined}
            loading={q.isLoading}
          />
          <StatCard
            label={month ? `Estimate for ${monthName(month.period, "LLLL")}` : "Estimate for this month"}
            value={month ? inr(month.projectedTotal) : "—"}
            icon={<TrendingUp />}
            tone="info"
            hint={month ? `${month.activeNow ?? 0} active now × ${inrShort(price)}, by day${month.addons?.some((a) => a.on) ? " + Quotation & Billing" : ""}` : undefined}
            loading={q.isLoading}
          />
          <StatCard
            label="Next bill"
            value={s ? fmt.day(s.nextInvoiceOn, "d LLL") : "—"}
            icon={<CalendarClock />}
            tone="neutral"
            hint={month ? `For ${monthName(month.period)}` : undefined}
            loading={q.isLoading}
          />
        </section>

        {s && <UsageSection summary={s} />}

        <Card>
          <CardHeader title="Bills" description="One bill each month, made on the 1st for the month before." />
          {q.isLoading ? (
            <TableSkeleton rows={3} cols={6} />
          ) : !s?.invoices.length ? (
            <EmptyState
              icon={<FileText />}
              title="No bills yet"
              description={`Your first bill will be made on ${fmt.day(s?.nextInvoiceOn, "d LLLL")} for ${month ? monthName(month.period) : "this month"}.`}
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <THead>
                  <tr>
                    <TH>Bill</TH>
                    <TH>Month</TH>
                    <TH className="text-right">Employees</TH>
                    <TH className="text-right">Amount</TH>
                    <TH>Status</TH>
                    <TH>Due / paid</TH>
                    <TH className="text-right">
                      <span className="sr-only">Actions</span>
                    </TH>
                  </tr>
                </THead>
                <TBody>
                  {s.invoices.map((i) => (
                    <TR key={i._id}>
                      <TD>
                        <Link href={`/billing/invoices/${i._id}`} className="font-medium text-brand-700 hover:underline">
                          {i.number}
                        </Link>
                      </TD>
                      <TD>{monthName(i.period)}</TD>
                      <TD className="text-right tabular-nums">{i.employees}</TD>
                      <TD className="text-right font-medium tabular-nums">{inr(i.total)}</TD>
                      <TD>
                        <Badge tone={invoiceStatus[i.status].tone} dot>
                          {invoiceStatus[i.status].label}
                        </Badge>
                      </TD>
                      <TD className="whitespace-nowrap text-muted">
                        {i.status === "paid" ? `Paid ${fmt.date(i.paidAt)}` : i.dueOn ? `Due ${fmt.day(i.dueOn, "d LLL yyyy")}` : "—"}
                      </TD>
                      <TD className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button asChild variant="outline" size="sm">
                            <Link href={`/billing/invoices/${i._id}`}>View</Link>
                          </Button>
                          {i.status === "unpaid" && (
                            <Button size="sm" onClick={() => setPay(i._id)}>
                              Pay
                            </Button>
                          )}
                        </div>
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </div>
          )}
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          <Payments />
          <HowPricing price={price} trialDays={s?.pricing.freeTrialDays} addonPrice={s?.pricing.addons?.billing?.price} />
        </div>

        <BillingDetails />
      </div>

      {s && payInvoice && (
        <PayDialog
          open={!!pay}
          onOpenChange={(o) => !o && setPay(null)}
          invoice={payInvoice}
          balance={Math.max(0, payInvoice.total - (payInvoice.paidAmount ?? 0))}
          gateway={s.gateway}
          seller={s.seller as Party}
        />
      )}
    </>
  );
}

/* ---------- usage of a month: chart + employee-wise breakdown ---------- */
function UsageSection({ summary }: { summary: BillingSummary }) {
  const current = summary.month.period;
  const months = useMemo(() => {
    const out: string[] = [];
    const first = summary.customerSince ? summary.customerSince.slice(0, 7) : current;
    for (let d = DateTime.fromISO(`${current}-01`); out.length < 24 && d.toFormat("yyyy-MM") >= first; d = d.minus({ months: 1 })) out.push(d.toFormat("yyyy-MM"));
    return out;
  }, [current, summary.customerSince]);
  const [period, setPeriod] = useState(current);
  useEffect(() => setPeriod(current), [current]);
  const other = useQuery({
    queryKey: ["billing", "usage", period],
    queryFn: () => api.get<{ month: MonthUsage; daily: DailyUsage[] }>(`/billing/usage?period=${period}`),
    enabled: period !== current,
  });
  const data = period === current ? { month: summary.month, daily: summary.daily } : other.data;
  const m = data?.month;
  const invoice = summary.invoices.find((i) => i.period === period);

  return (
    <Card>
      <CardHeader
        title="Usage"
        description={m ? (m.running ? `Counted up to today, ${DateTime.fromISO(m.countedUpTo).toFormat("d LLL")}. The bill is made after the month ends.` : `Final figures for ${monthName(m.period)}.`) : "Employees active each day"}
        actions={
          <div className="flex items-center gap-2">
            {invoice && (
              <Button asChild variant="outline" size="sm">
                <Link href={`/billing/invoices/${invoice._id}`}>View bill</Link>
              </Button>
            )}
            <Select aria-label="Month" value={period} onChange={(e) => setPeriod(e.target.value)} className="w-52">
              {months.map((p) => (
                <option key={p} value={p}>
                  {monthName(p)}
                  {p === current ? " (now)" : ""}
                </option>
              ))}
            </Select>
          </div>
        }
      />
      <CardBody className="space-y-6">
        {other.isError && period !== current ? (
          <ErrorState error={other.error} onRetry={() => other.refetch()} />
        ) : !m ? (
          <TableSkeleton rows={4} cols={5} />
        ) : (
          <>
            <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
              <DailyChart month={m} daily={data!.daily} />
              <dl className="grid grid-cols-2 gap-3 self-start rounded-xl border border-line bg-surface/50 p-4 text-sm lg:grid-cols-1">
                <Fact label="Employees billed" value={m.employees} icon={<Users className="size-4" />} />
                <Fact label="Employee-days charged" value={m.employeeDays} />
                {m.freeEmployeeDays > 0 && <Fact label="Free trial days" value={m.freeEmployeeDays} />}
                <Fact label={m.running ? "Amount so far" : "Amount"} value={inr(m.total)} strong />
                {m.running && <Fact label="Estimate for the month" value={inr(m.projectedTotal)} />}
              </dl>
            </div>
            <UsageTable month={m} />
          </>
        )}
      </CardBody>
    </Card>
  );
}

function Fact({ label, value, strong, icon }: { label: string; value: React.ReactNode; strong?: boolean; icon?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="flex items-center gap-1.5 text-muted">
        {icon}
        {label}
      </dt>
      <dd className={strong ? "text-base font-semibold text-ink tabular-nums" : "font-medium text-ink tabular-nums"}>{value}</dd>
    </div>
  );
}

/* ---------- payments received ---------- */
function Payments() {
  const { fmt } = useAuth();
  const q = useQuery({ queryKey: ["billing", "payments"], queryFn: () => api.get<{ items: PaymentRow[] }>("/billing/payments") });
  return (
    <Card>
      <CardHeader title="Payments" description="Money received against your bills." />
      {q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : q.isLoading ? (
        <TableSkeleton rows={2} cols={3} />
      ) : !q.data?.items.length ? (
        <EmptyState icon={<CheckCircle2 />} title="No payments yet" description="Payments you make appear here with their reference." />
      ) : (
        <ul className="divide-y divide-line">
          {q.data.items.map((p) => (
            <li key={p._id} className="flex items-center gap-3 px-5 py-3">
              <span className="flex size-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="size-[18px]" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-ink">
                  {inr(p.amount)} · {paymentMethod[p.method] ?? p.method}
                </p>
                <p className="truncate text-xs text-muted">
                  {fmt.date(p.paidAt)}
                  {p.invoice && <> · {p.invoice.number} ({monthName(p.invoice.period, "LLL yyyy")})</>}
                  {p.reference && <> · {p.reference}</>}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/* ---------- plain-words explainer ---------- */
function HowPricing({ price, trialDays, addonPrice = 299 }: { price: number; trialDays?: number; addonPrice?: number }) {
  const points = [
    <>
      <b>{inrShort(price)} per employee per month.</b> Every tracking feature is included — live map, attendance, zones, tasks, reports, SOPs and the staff app.
    </>,
    <>
      <b>Quotation & Billing is optional: {inrShort(addonPrice)} a month</b> for the whole company, charged by the day only while it is switched on. It shows as its own line on your bill.
    </>,
    <>
      <b>Pay only for active days.</b> Someone who joins on the 20th or leaves on the 10th is charged only for the days they were active.
    </>,
    <>
      <b>Not charged:</b> employees still invited (not signed in yet), suspended, deactivated or removed. Owners, admins and supervisors are free.
    </>,
    <>
      <b>No limits.</b> Add as many employees, zones and supervisors as you need.
    </>,
    <>
      <b>Nothing is switched off</b> if a bill is late. We will simply call you.
    </>,
    ...(trialDays ? [<>New companies get <b>{trialDays} days free</b>.</>] : []),
  ];
  return (
    <Card>
      <CardHeader title="How your bill is worked out" />
      <CardBody>
        <ul className="space-y-2.5 text-sm text-ink">
          {points.map((p, i) => (
            <li key={i} className="flex gap-2.5">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
              <span className="text-muted [&_b]:text-ink">{p}</span>
            </li>
          ))}
        </ul>
      </CardBody>
    </Card>
  );
}

/* ---------- name and address printed on bills ---------- */
function BillingDetails() {
  const { isRole } = useAuth();
  const canEdit = isRole("company_owner");
  const q = useQuery({ queryKey: ["billing", "profile"], queryFn: () => api.get<{ profile: BillingProfile; effective: Party }>("/billing/profile") });
  const [v, setV] = useState<BillingProfile>({ legalName: "", address: "", gstin: "", email: "", phone: "" });
  useEffect(() => {
    if (q.data) setV(q.data.profile);
  }, [q.data]);
  const save = useApiMutation((body: BillingProfile) => api.put("/billing/profile", body), {
    success: "Billing details saved",
    invalidate: [["billing"]],
  });
  const eff = q.data?.effective;
  const dirty = q.data ? (["legalName", "address", "gstin", "email", "phone"] as const).some((k) => (v[k] ?? "") !== (q.data!.profile[k] ?? "")) : false;
  return (
    <Card>
      <CardHeader title="Billing details" description="Printed in the “Bill to” part of your bills. Leave a box empty to use your company profile." />
      <CardBody>
        {q.isError ? (
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate(v);
            }}
          >
            <fieldset disabled={!canEdit || q.isLoading} className="grid gap-4 sm:grid-cols-2">
              <Field label="Name on bill" htmlFor="bill-name" hint={eff && !v.legalName ? `Now: ${eff.name}` : undefined}>
                <Input id="bill-name" maxLength={160} value={v.legalName} onChange={(e) => setV({ ...v, legalName: e.target.value })} />
              </Field>
              <Field label="Billing e-mail" htmlFor="bill-email" hint={eff && !v.email ? `Now: ${eff.email}` : undefined}>
                <Input id="bill-email" type="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} />
              </Field>
              <Field label="Address" htmlFor="bill-addr" className="sm:col-span-2" hint={eff && !v.address ? `Now: ${eff.address || "not set"}` : undefined}>
                <Input id="bill-addr" maxLength={400} value={v.address} onChange={(e) => setV({ ...v, address: e.target.value })} />
              </Field>
              <Field label="Phone" htmlFor="bill-phone" hint={eff && !v.phone ? `Now: ${eff.phone}` : undefined}>
                <Input id="bill-phone" type="tel" maxLength={20} value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} />
              </Field>
              <Field label="GSTIN (optional)" htmlFor="bill-gstin" hint="If your company is registered for GST, it is printed under your name on ChefoTrack bills.">
                <Input id="bill-gstin" maxLength={15} autoCapitalize="characters" placeholder="21AAACB1234C1Z5" value={v.gstin ?? ""} onChange={(e) => setV({ ...v, gstin: e.target.value.toUpperCase().replace(/\s/g, "") })} />
              </Field>
            </fieldset>
            {canEdit ? (
              <div className="mt-4 flex justify-end gap-2">
                <Button type="button" variant="outline" disabled={!dirty} onClick={() => q.data && setV({ ...v, ...q.data.profile })}>
                  Reset
                </Button>
                <Button type="submit" loading={save.isPending} disabled={!dirty}>
                  Save
                </Button>
              </div>
            ) : (
              <p className="mt-3 text-xs text-muted">Only the company owner can change billing details.</p>
            )}
          </form>
        )}
      </CardBody>
    </Card>
  );
}
