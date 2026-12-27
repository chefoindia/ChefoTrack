"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { DateTime } from "luxon";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip as ChartTooltip, XAxis, YAxis } from "recharts";
import { AlarmClock, CheckCircle2, Circle, FilePlus2, FileSignature, Hammer, HandCoins, Hourglass, Plus, TrendingUp, Wallet } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { API, inr, inrShort, invoiceStatus, methodLabel, paymentStatus, quotationStatus, useBillingOn, useBizMeta } from "@/lib/business";
import { BizPage } from "@/components/business/bits";
import { StatCard } from "@/components/stat-card";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/states";

type NV = { n: number; value: number };
interface Overview {
  day: string;
  quotations: { draft: NV; open: NV; approved: NV; rejected: NV; expired: NV; conversionRate: number | null; expiringSoon: { _id: string; number: string; customer: { name: string }; validUntil: string; totals: { grandTotal: number } }[] } | null;
  workOrders: { byStatus: Record<string, number>; waitingApproval: number } | null;
  invoices: {
    thisMonth: NV;
    outstanding: number;
    overdue: number;
    overdueCount: number;
    aging: { notDue: number; d0_30: number; d31_60: number; d61_90: number; d90: number };
    overdueList: { _id: string; number: string; customer: { name: string }; dueDate: string; balance: number; daysLate: number }[];
    topCustomers: { customerId: string; name: string; outstanding: number; overdue: number }[];
  } | null;
  payments: { receivedThisMonth: number; receivedCount: number; pending: { n: number; amount: number; list: { _id: string; number: string; customerName: string; amount: number; method: string; date: string }[] } } | null;
  monthly: { month: string; invoiced: number; received: number }[];
  recent: {
    quotations: { _id: string; number: string; customer: { name: string }; status: string; totals: { grandTotal: number } }[];
    invoices: { _id: string; number: string | null; customer: { name: string }; status: string; displayStatus: string; totals: { grandTotal: number }; balance: number }[];
    payments: { _id: string; number: string; customerName: string; status: string; amount: number; method: string }[];
  };
}

export default function BusinessHome() {
  return (
    <BizPage perm={["invoices.view", "quotations.view", "payments.view", "workorders.view"]} what="Quotation & Billing">
      <Home />
    </BizPage>
  );
}

function Home() {
  const { can, me } = useAuth();
  const on = useBillingOn();
  const quotationsOn = useBillingOn("quotations");
  const invoicesOn = useBillingOn("invoices");
  const workOrdersOn = useBillingOn("workOrders");
  const meta = useBizMeta();
  const q = useQuery({ queryKey: ["biz", "overview"], queryFn: () => api.get<Overview>(`${API}/overview`), refetchInterval: 120_000 });
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const d = q.data;
  const wo = d?.workOrders?.byStatus ?? {};
  const openWo = (wo.pending ?? 0) + (wo.scheduled ?? 0) + (wo.in_progress ?? 0) + (wo.on_hold ?? 0);

  return (
    <>
      <PageHeader
        title="Quotation & Billing"
        description={`Hello ${me?.user.name?.split(" ")[0] ?? ""}. Quotes, jobs, invoices and money in one place.`}
        actions={
          on && (
            <>
              {quotationsOn && can("quotations.manage") && (
                <Button variant="outline" asChild>
                  <Link href="/business/quotations/new">
                    <FileSignature /> Quotation
                  </Link>
                </Button>
              )}
              {invoicesOn && can("invoices.manage") && (
                <Button variant="outline" asChild>
                  <Link href="/business/invoices/new">
                    <FilePlus2 /> Invoice
                  </Link>
                </Button>
              )}
              {can("payments.record") && (
                <Button asChild>
                  <Link href="/business/payments?new=1">
                    <Plus /> Record payment
                  </Link>
                </Button>
              )}
            </>
          )
        }
      />

      <Checklist />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {d?.payments !== null && <StatCard label="Received this month" value={inrShort(d?.payments?.receivedThisMonth)} hint={`${d?.payments?.receivedCount ?? 0} confirmed payment(s)`} icon={<Wallet />} tone="success" loading={!d} href="/business/payments?status=confirmed" />}
        {d?.invoices !== null && invoicesOn && <StatCard label="Outstanding" value={inrShort(d?.invoices?.outstanding)} hint={`Invoiced this month ${inrShort(d?.invoices?.thisMonth.value)}`} icon={<TrendingUp />} tone="brand" loading={!d} href="/business/invoices?status=unpaid" />}
        {d?.invoices !== null && invoicesOn && <StatCard label="Overdue" value={inrShort(d?.invoices?.overdue)} hint={`${d?.invoices?.overdueCount ?? 0} invoice(s)`} icon={<AlarmClock />} tone={d?.invoices?.overdueCount ? "danger" : "neutral"} loading={!d} href="/business/invoices?status=overdue" />}
        {d?.payments !== null && <StatCard label="Waiting to be confirmed" value={inrShort(d?.payments?.pending.amount)} hint={`${d?.payments?.pending.n ?? 0} payment(s), not counted yet`} icon={<Hourglass />} tone={d?.payments?.pending.n ? "warning" : "neutral"} loading={!d} href="/business/payments?status=pending" />}
        {d?.quotations !== null && quotationsOn && <StatCard label="Quotes waiting for customers" value={d?.quotations?.open.n ?? 0} hint={inrShort(d?.quotations?.open.value)} icon={<FileSignature />} tone="info" loading={!d} href="/business/quotations?status=sent,viewed" />}
        {d?.quotations !== null && quotationsOn && <StatCard label="Quote conversion" value={d?.quotations?.conversionRate == null ? "—" : `${d.quotations.conversionRate}%`} hint={`${d?.quotations?.approved.n ?? 0} approved`} icon={<CheckCircle2 />} tone="success" loading={!d} />}
        {d?.workOrders !== null && workOrdersOn && <StatCard label="Open work orders" value={openWo} hint={d?.workOrders?.waitingApproval ? `${d.workOrders.waitingApproval} with extra work to approve` : `${wo.in_progress ?? 0} in progress`} icon={<Hammer />} tone="accent" loading={!d} href="/business/work-orders" />}
        {d?.workOrders !== null && workOrdersOn && <StatCard label="Completed, to invoice" value={wo.completed ?? 0} hint="All completed work orders" icon={<HandCoins />} tone="neutral" loading={!d} href="/business/work-orders?status=completed" />}
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Invoiced and received" description="Last six months. Received means confirmed payments, after refunds." />
          <CardBody className="h-72">
            {!d ? (
              <Skeleton className="h-full" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={d.monthly.map((m) => ({ label: DateTime.fromISO(`${m.month}-01`).toFormat("LLL"), Invoiced: m.invoiced / 100, Received: m.received / 100 }))} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E3E8F1" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#6B778C" }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "#6B778C" }} tickLine={false} axisLine={false} tickFormatter={(v: number) => inrShort(v * 100)} width={70} />
                  <ChartTooltip formatter={(v) => inr(Number(v) * 100)} cursor={{ fill: "rgba(31,95,175,0.06)" }} contentStyle={{ borderRadius: 12, border: "1px solid #E3E8F1", fontSize: 12 }} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="Invoiced" fill="#4F84CC" radius={[4, 4, 0, 0]} maxBarSize={26} />
                  <Bar dataKey="Received" fill="#10B981" radius={[4, 4, 0, 0]} maxBarSize={26} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardBody>
        </Card>

        {d?.invoices && (
          <Card>
            <CardHeader title="Who owes what" description="Outstanding by how late it is." />
            <CardBody className="space-y-3">
              {(
                [
                  ["Not due yet", d.invoices.aging.notDue, "bg-brand-400"],
                  ["1–30 days late", d.invoices.aging.d0_30, "bg-amber-400"],
                  ["31–60 days", d.invoices.aging.d31_60, "bg-orange-500"],
                  ["61–90 days", d.invoices.aging.d61_90, "bg-danger-400"],
                  ["Over 90 days", d.invoices.aging.d90, "bg-danger-600"],
                ] as const
              ).map(([label, v, color]) => (
                <div key={label}>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted">{label}</span>
                    <span className="tabular-nums">{inr(v)}</span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-slate-100">
                    <div className={`h-1.5 rounded-full ${color}`} style={{ width: `${d.invoices!.outstanding ? Math.max(2, (v / d.invoices!.outstanding) * 100) : 0}%` }} />
                  </div>
                </div>
              ))}
              {d.invoices.topCustomers.length > 0 && (
                <div className="border-t border-line pt-3">
                  <p className="mb-2 text-xs font-medium text-muted">Largest balances</p>
                  {d.invoices.topCustomers.map((c) => (
                    <Link key={c.customerId} href={`/business/customers/${c.customerId}`} className="flex justify-between rounded p-1 text-sm hover:bg-surface">
                      <span className="truncate">{c.name}</span>
                      <span className={`tabular-nums ${c.overdue ? "text-danger-600" : ""}`}>{inr(c.outstanding)}</span>
                    </Link>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        )}

        {d?.invoices && d.invoices.overdueList.length > 0 && (
          <Card>
            <CardHeader title="Overdue invoices" actions={<Link className="text-sm text-brand-700 hover:underline" href="/business/invoices?status=overdue">All</Link>} />
            <ul className="divide-y divide-line text-sm">
              {d.invoices.overdueList.map((i) => (
                <li key={i._id}>
                  <Link href={`/business/invoices/${i._id}`} className="flex justify-between gap-2 px-4 py-2.5 hover:bg-surface/60">
                    <span className="min-w-0">
                      <span className="font-medium">{i.number}</span> · <span className="truncate">{i.customer?.name}</span>
                      <span className="block text-xs text-danger-600">{i.daysLate} day(s) late</span>
                    </span>
                    <span className="tabular-nums">{inr(i.balance)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        )}

        {d?.payments && d.payments.pending.list.length > 0 && (
          <Card>
            <CardHeader title="Payments to confirm" description="Recorded, not yet counted." />
            <ul className="divide-y divide-line text-sm">
              {d.payments.pending.list.map((p) => (
                <li key={p._id}>
                  <Link href={`/business/payments/${p._id}`} className="flex justify-between gap-2 px-4 py-2.5 hover:bg-surface/60">
                    <span>
                      {p.customerName}
                      <span className="block text-xs text-muted">
                        {p.number} · {methodLabel(p.method, meta.data)} · {p.date}
                      </span>
                    </span>
                    <span className="tabular-nums">{inr(p.amount)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        )}

        {d?.quotations && d.quotations.expiringSoon.length > 0 && (
          <Card>
            <CardHeader title="Quotations expiring soon" description="Follow up before the prices lapse." />
            <ul className="divide-y divide-line text-sm">
              {d.quotations.expiringSoon.map((x) => (
                <li key={x._id}>
                  <Link href={`/business/quotations/${x._id}`} className="flex justify-between gap-2 px-4 py-2.5 hover:bg-surface/60">
                    <span>
                      {x.number} · {x.customer?.name}
                      <span className="block text-xs text-amber-700">valid until {x.validUntil}</span>
                    </span>
                    <span className="tabular-nums">{inr(x.totals?.grandTotal)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        )}

        {d && (
          <Card className="xl:col-span-3">
            <CardHeader title="Recent activity" />
            <div className="grid divide-y divide-line md:grid-cols-3 md:divide-x md:divide-y-0">
              {(
                [
                  ["Quotations", d.recent.quotations.map((x) => ({ id: x._id, href: `/business/quotations/${x._id}`, a: x.number, b: x.customer?.name, v: x.totals?.grandTotal, badge: <StatusBadge map={quotationStatus} value={x.status} /> }))],
                  ["Invoices", d.recent.invoices.map((x) => ({ id: x._id, href: `/business/invoices/${x._id}`, a: x.number ?? "Draft", b: x.customer?.name, v: x.totals?.grandTotal, badge: <StatusBadge map={invoiceStatus} value={x.displayStatus} /> }))],
                  ["Payments", d.recent.payments.map((x) => ({ id: x._id, href: `/business/payments/${x._id}`, a: x.number, b: x.customerName, v: x.amount, badge: <StatusBadge map={paymentStatus} value={x.status} /> }))],
                ] as const
              ).map(([title, rows]) => (
                <div key={title} className="p-4">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{title}</p>
                  {!rows.length && <p className="text-sm text-muted">None yet.</p>}
                  {rows.map((r) => (
                    <Link key={r.id} href={r.href} className="flex items-center justify-between gap-2 rounded-lg p-1.5 text-sm hover:bg-surface">
                      <span className="min-w-0">
                        <span className="font-medium">{r.a}</span>
                        <span className="block truncate text-xs text-muted">{r.b}</span>
                      </span>
                      <span className="flex flex-col items-end gap-0.5">
                        <span className="tabular-nums">{inr(r.v)}</span>
                        {r.badge}
                      </span>
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </>
  );
}

/** First steps, until they are done. */
function Checklist() {
  const { can, me } = useAuth();
  const meta = useBizMeta();
  const quotationsOn = useBillingOn("quotations");
  const customers = useQuery({ queryKey: ["biz", "customers", "count"], queryFn: () => api.get<{ total: number }>(`${API}/customers`, { limit: 1, status: "all" }), enabled: can("customers.view") });
  const quotes = useQuery({ queryKey: ["biz", "quotations", "count"], queryFn: () => api.get<{ total: number }>(`${API}/quotations`, { limit: 1, all: "true" }), enabled: can("quotations.view") });
  if (!meta.data || !can("finance.settings")) return null;
  const steps = [
    { done: !!meta.data.company.legalName || !!meta.data.company.gstin || !meta.data.company.registered, label: "Add your business details and GSTIN", href: "/business/settings" },
    { done: !!me?.company?.logoUrl, label: "Upload your logo for quotations and invoices", href: "/business/settings?tab=bank" },
    { done: meta.data.hasBank, label: "Add bank or UPI details for invoices", href: "/business/settings?tab=bank" },
    { done: (customers.data?.total ?? 0) > 0, label: "Add your first customer", href: "/business/customers?new=1" },
    { done: (quotes.data?.total ?? 0) > 0 || !quotationsOn, label: "Make your first quotation", href: "/business/quotations/new" },
  ].filter((s) => quotationsOn || s.href !== "/business/quotations/new");
  if (steps.every((s) => s.done) || !customers.data || !quotes.data) return null;
  return (
    <Card className="mb-6 border-brand-200 bg-brand-50/40">
      <CardHeader title="Get started" description={`${steps.filter((s) => s.done).length} of ${steps.length} done`} />
      <CardBody className="grid gap-2 sm:grid-cols-2">
        {steps.map((s) => (
          <Link key={s.label} href={s.href} className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm shadow-xs hover:bg-surface">
            {s.done ? <CheckCircle2 className="size-4 text-emerald-600" /> : <Circle className="size-4 text-muted" />}
            <span className={s.done ? "text-muted line-through" : "text-ink"}>{s.label}</span>
          </Link>
        ))}
      </CardBody>
    </Card>
  );
}
