"use client";

import { useState } from "react";
import Link from "next/link";
import { DateTime } from "luxon";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { FileText, Search } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApiMutation } from "@/lib/queries";
import { inr, invoiceStatus, monthName, type Gateway, type Invoice } from "@/lib/billing";
import type { Paged } from "@/lib/types";
import { useDebounced } from "@/hooks/use-debounce";
import { Card, CardBody, PageHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { TableSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Pagination, Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";

type Row = Invoice & { paidAmount: number };
type Resp = Paged<Row> & { sums: { _id: string; n: number; total: number }[]; gateway: Gateway };

export default function AdminBillingPage() {
  const { fmt } = useAuth();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [period, setPeriod] = useState("");
  const [search, setSearch] = useState("");
  const q2 = useDebounced(search, 300);
  const [gen, setGen] = useState(false);
  const params = new URLSearchParams({ page: String(page), limit: "25" });
  if (status) params.set("status", status);
  if (period) params.set("period", period);
  if (q2) params.set("q", q2);
  const q = useQuery({ queryKey: ["admin", "billing", "list", params.toString()], queryFn: () => api.get<Resp>(`/admin/billing/invoices?${params}`), placeholderData: keepPreviousData });
  const sum = (k: string) => q.data?.sums.find((x) => x._id === k);
  const months = Array.from({ length: 12 }, (_, i) => DateTime.now().minus({ months: i + 1 }).toFormat("yyyy-MM"));

  return (
    <>
      <PageHeader
        title="Billing"
        description="Bills of every company. Made automatically on the 1st of each month for the month before."
        actions={<Button onClick={() => setGen(true)}>Make bills for a month</Button>}
      />
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Sum label="Unpaid" n={sum("unpaid")?.n} total={sum("unpaid")?.total} tone="text-amber-700" />
        <Sum label="Paid" n={sum("paid")?.n} total={sum("paid")?.total} tone="text-emerald-700" />
        <Sum label="Cancelled" n={sum("void")?.n} total={sum("void")?.total} tone="text-muted" />
        <Card className="px-4 py-3">
          <p className="text-xs text-muted">Online payments</p>
          <p className="mt-1">
            {q.data?.gateway.active ? <Badge tone="success">Live</Badge> : <Badge tone="warning">Not switched on (WIP)</Badge>}
          </p>
          <p className="mt-1 text-xs text-muted">Record UPI / bank payments by hand meanwhile.</p>
        </Card>
      </div>
      <Card>
        <div className="flex flex-wrap gap-2 border-b border-line p-4">
          <div className="relative min-w-56 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input aria-label="Search bills" placeholder="Bill number, company or code" className="pl-9" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <Select aria-label="Status" className="w-40" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="">All statuses</option>
            <option value="unpaid">Unpaid</option>
            <option value="paid">Paid</option>
            <option value="void">Cancelled</option>
          </Select>
          <Select aria-label="Month" className="w-44" value={period} onChange={(e) => { setPeriod(e.target.value); setPage(1); }}>
            <option value="">All months</option>
            {months.map((m) => (
              <option key={m} value={m}>
                {monthName(m)}
              </option>
            ))}
          </Select>
        </div>
        {q.isError ? (
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        ) : !q.data ? (
          <TableSkeleton rows={6} cols={7} />
        ) : !q.data.items.length ? (
          <EmptyState icon={<FileText />} title="No bills" description="Bills appear here after a month ends." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <Table>
                <THead>
                  <tr>
                    <TH>Bill</TH>
                    <TH>Company</TH>
                    <TH>Month</TH>
                    <TH className="text-right">Employees</TH>
                    <TH className="text-right">Amount</TH>
                    <TH className="text-right">Received</TH>
                    <TH>Status</TH>
                    <TH>Issued</TH>
                  </tr>
                </THead>
                <TBody>
                  {q.data.items.map((i) => (
                    <TR key={i._id}>
                      <TD>
                        <Link href={`/admin/billing/${i._id}`} className="font-mono text-sm font-medium text-brand-700 hover:underline">
                          {i.number}
                        </Link>
                      </TD>
                      <TD>
                        <span className="block font-medium">{i.billTo?.name}</span>
                        <span className="text-xs text-muted">{i.billTo?.code}</span>
                      </TD>
                      <TD>{monthName(i.period, "LLL yyyy")}</TD>
                      <TD className="text-right tabular-nums">{i.employees}</TD>
                      <TD className="text-right font-medium tabular-nums">{inr(i.total)}</TD>
                      <TD className="text-right tabular-nums text-muted">{inr(i.paidAmount)}</TD>
                      <TD>
                        <Badge tone={invoiceStatus[i.status].tone} dot>
                          {invoiceStatus[i.status].label}
                        </Badge>
                      </TD>
                      <TD className="whitespace-nowrap text-muted">{fmt.date(i.issuedAt)}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </div>
            <Pagination page={page} limit={25} total={q.data.total} onPage={setPage} />
          </>
        )}
      </Card>
      <GenerateDialog open={gen} onOpenChange={setGen} months={months} />
    </>
  );
}

function Sum({ label, n, total, tone }: { label: string; n?: number; total?: number; tone: string }) {
  return (
    <Card className="px-4 py-3">
      <p className="text-xs text-muted">{label}</p>
      <p className={`mt-0.5 text-xl font-semibold tabular-nums ${tone}`}>{inr(total ?? 0)}</p>
      <p className="text-xs text-muted">
        {n ?? 0} bill{n === 1 ? "" : "s"}
      </p>
    </Card>
  );
}

function GenerateDialog({ open, onOpenChange, months }: { open: boolean; onOpenChange: (o: boolean) => void; months: string[] }) {
  const [period, setPeriod] = useState(months[0]);
  const [refresh, setRefresh] = useState(false);
  const [result, setResult] = useState<{ created: number; refreshed: number; skipped: number } | null>(null);
  const run = useApiMutation(() => api.post<{ created: number; refreshed: number; skipped: number }>("/admin/billing/generate", { period, refresh }), {
    invalidate: [["admin"]],
    onSuccess: (r) => setResult(r as { created: number; refreshed: number; skipped: number }),
  });
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) setResult(null);
      }}
      title="Make bills for a month"
      description="Normally this happens by itself on the 1st. Use it to make a missed month, or to redo unpaid bills after a correction."
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button onClick={() => run.mutate(undefined)} loading={run.isPending}>
            Make bills
          </Button>
        </>
      }
    >
      <CardBody className="space-y-4 p-0">
        <Field label="Month" htmlFor="gen-month">
          <Select id="gen-month" value={period} onChange={(e) => setPeriod(e.target.value)}>
            {months.map((m) => (
              <option key={m} value={m}>
                {monthName(m)}
              </option>
            ))}
          </Select>
        </Field>
        <label className="flex items-start gap-3 text-sm">
          <Switch checked={refresh} onCheckedChange={setRefresh} aria-label="Redo unpaid bills" />
          <span>
            <span className="font-medium text-ink">Redo unpaid bills</span>
            <span className="block text-xs text-muted">Recalculates bills of this month that are still unpaid. Paid bills are never changed.</span>
          </span>
        </label>
        {result && (
          <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            {result.created} new · {result.refreshed} redone · {result.skipped} unchanged (already made, or nothing to bill).
          </p>
        )}
      </CardBody>
    </Dialog>
  );
}

