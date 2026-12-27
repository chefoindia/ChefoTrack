"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { HandCoins, Plus, Search } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useDebounced } from "@/hooks/use-debounce";
import { API, inr, inrShort, methodLabel, paymentKind, paymentStatus, useBillingOn, useBizMeta, type Paged, type Payment } from "@/lib/business";
import { BizPage } from "@/components/business/bits";
import { PaymentFormDialog } from "@/components/business/payment-form";
import { StatCard } from "@/components/stat-card";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { TableSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Pagination, Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Segmented } from "@/components/ui/tabs";

export default function PaymentsPage() {
  return (
    <BizPage perm="payments.view" what="payments" section="payments">
      <Suspense>
        <List />
      </Suspense>
    </BizPage>
  );
}

type Summary = Record<string, { n: number; amount: number; refunded: number }>;
const FILTERS = ["", "pending", "confirmed", "failed,reversed", "refunded"] as const;
type F = (typeof FILTERS)[number];

function List() {
  const router = useRouter();
  const sp = useSearchParams();
  const { can, fmt } = useAuth();
  const on = useBillingOn();
  const meta = useBizMeta();
  const init = sp.get("status") ?? "";
  const [status, setStatus] = useState<F>(((FILTERS as readonly string[]).includes(init) ? init : "") as F);
  const [method, setMethod] = useState("");
  const [search, setSearch] = useState("");
  const q = useDebounced(search.trim(), 300);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(sp.get("new") === "1");
  const num = (k: string) => (sp.get(k) ? Number(sp.get(k)) : undefined);
  const preset = { customerId: sp.get("customerId") ?? undefined, quotationId: sp.get("quotationId") ?? undefined, workOrderId: sp.get("workOrderId") ?? undefined, invoiceId: sp.get("invoiceId") ?? undefined, amount: num("amount") };
  const params = { status: status || undefined, method: method || undefined, q: q || undefined, from: from || undefined, to: to || undefined, page, limit: 25 };
  const list = useQuery({ queryKey: ["biz", "payments", params], queryFn: () => api.get<Paged<Payment> & { summary: Summary }>(`${API}/payments`, params), placeholderData: keepPreviousData });
  const s = list.data?.summary ?? {};
  const pick = (f: F) => (setStatus(f), setPage(1));
  const received = (s.confirmed?.amount ?? 0) + (s.refunded?.amount ?? 0) - (s.confirmed?.refunded ?? 0) - (s.refunded?.refunded ?? 0);

  return (
    <>
      <PageHeader
        title="Payments"
        description="Money received. A payment counts only once it is confirmed: then it gets a receipt number and reduces the invoice balance."
        actions={
          on &&
          can("payments.record") && (
            <Button onClick={() => setForm(true)}>
              <Plus /> Record payment
            </Button>
          )
        }
      />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard label="Received (confirmed, after refunds)" value={inrShort(received)} tone="success" loading={!list.data} />
        <button type="button" className="text-left" onClick={() => pick("pending")}>
          <StatCard label="Waiting to be confirmed" value={inrShort(s.pending?.amount ?? 0)} hint={`${s.pending?.n ?? 0} payment(s), not counted yet`} tone={s.pending?.n ? "warning" : "neutral"} loading={!list.data} />
        </button>
        <button type="button" className="text-left" onClick={() => pick("failed,reversed")}>
          <StatCard label="Failed or reversed" value={(s.failed?.n ?? 0) + (s.reversed?.n ?? 0)} tone="neutral" loading={!list.data} />
        </button>
      </div>
      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 xl:flex-row xl:items-center">
          <Segmented
            value={status}
            onChange={pick}
            options={[
              { value: "" as F, label: "All" },
              { value: "pending" as F, label: "Pending", count: s.pending?.n },
              { value: "confirmed" as F, label: "Confirmed" },
              { value: "failed,reversed" as F, label: "Failed / reversed" },
              { value: "refunded" as F, label: "Refunded" },
            ]}
          />
          <div className="flex flex-col gap-2 sm:flex-row xl:ml-auto">
            <Select value={method} onChange={(e) => (setMethod(e.target.value), setPage(1))} className="sm:w-40" aria-label="Method">
              <option value="">All methods</option>
              {(meta.data?.paymentMethods ?? []).map((m) => (
                <option key={m.key} value={m.key}>
                  {m.label}
                </option>
              ))}
            </Select>
            <Input type="date" value={from} onChange={(e) => (setFrom(e.target.value), setPage(1))} aria-label="From date" className="sm:w-40" />
            <Input type="date" value={to} onChange={(e) => (setTo(e.target.value), setPage(1))} aria-label="To date" className="sm:w-40" />
            <Input icon={<Search />} placeholder="Number, customer, reference" value={search} onChange={(e) => (setSearch(e.target.value), setPage(1))} className="sm:w-56" aria-label="Search payments" />
          </div>
        </div>
        {list.isError ? (
          <ErrorState error={list.error} onRetry={() => list.refetch()} />
        ) : !list.data ? (
          <TableSkeleton rows={6} />
        ) : !list.data.items.length ? (
          <EmptyState icon={<HandCoins />} title="No payments here" description="Record money as it comes in: advances against a quotation, or payments against invoices." />
        ) : (
          <>
            <Table>
              <THead>
                <tr>
                  <TH>Payment</TH>
                  <TH>Customer</TH>
                  <TH>Date</TH>
                  <TH>Method</TH>
                  <TH>Status</TH>
                  <TH className="text-right">Amount</TH>
                </tr>
              </THead>
              <TBody>
                {list.data.items.map((p) => (
                  <TR key={p._id} className="cursor-pointer" onClick={() => router.push(`/business/payments/${p._id}`)}>
                    <TD>
                      <p className="font-medium text-ink">{p.number}</p>
                      <p className="text-xs text-muted">{[p.receiptNumber && `Receipt ${p.receiptNumber}`, paymentKind[p.kind], p.allocations.map((a) => a.invoiceNumber).filter(Boolean).join(", ")].filter(Boolean).join(" · ")}</p>
                    </TD>
                    <TD>{p.customerName}</TD>
                    <TD className="whitespace-nowrap">{fmt.day(p.date, "d LLL yyyy")}</TD>
                    <TD>
                      {methodLabel(p.method, meta.data)}
                      {p.reference && <span className="block max-w-40 truncate text-xs text-muted">{p.reference}</span>}
                    </TD>
                    <TD>
                      <StatusBadge map={paymentStatus} value={p.status} dot />
                    </TD>
                    <TD className="text-right tabular-nums">
                      <span className="font-medium">{inr(p.amount)}</span>
                      {p.refundedAmount > 0 && <span className="block text-xs text-muted">{inr(p.refundedAmount)} refunded</span>}
                      {p.status === "confirmed" && (p.unallocated ?? 0) > 0 && <span className="block text-xs text-sky-700">{inr(p.unallocated)} not applied</span>}
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
            <Pagination page={list.data.page} limit={list.data.limit} total={list.data.total} onPage={setPage} />
          </>
        )}
      </Card>
      <PaymentFormDialog
        open={form}
        onOpenChange={(o) => {
          setForm(o);
          if (!o && sp.get("new")) router.replace("/business/payments", { scroll: false });
        }}
        preset={form && sp.get("new") ? preset : undefined}
        onSaved={(p) => router.push(`/business/payments/${p._id}`)}
      />
    </>
  );
}
