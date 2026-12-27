"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { FileText, Plus, Search } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useDebounced } from "@/hooks/use-debounce";
import { API, inr, inrShort, invoiceStatus, useBillingOn, type Invoice, type Paged } from "@/lib/business";
import { BizPage } from "@/components/business/bits";
import { StatCard } from "@/components/stat-card";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { TableSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Pagination, Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Segmented } from "@/components/ui/tabs";

export default function InvoicesPage() {
  return (
    <BizPage perm="invoices.view" what="invoices" section="invoices">
      <Suspense>
        <List />
      </Suspense>
    </BizPage>
  );
}

const FILTERS = ["", "draft", "unpaid", "overdue", "paid", "cancelled,credited"] as const;
type F = (typeof FILTERS)[number];
interface Summary {
  invoiced: number;
  outstanding: number;
  overdue: number;
  overdueCount: number;
}

function List() {
  const router = useRouter();
  const sp = useSearchParams();
  const { can, fmt } = useAuth();
  const on = useBillingOn("invoices");
  const init = sp.get("status") ?? "";
  const [status, setStatus] = useState<F>(((FILTERS as readonly string[]).includes(init) ? init : "") as F);
  const [search, setSearch] = useState("");
  const q = useDebounced(search.trim(), 300);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const params = { status: status || undefined, q: q || undefined, from: from || undefined, to: to || undefined, page, limit: 25 };
  const list = useQuery({ queryKey: ["biz", "invoices", params], queryFn: () => api.get<Paged<Invoice> & { summary: Summary }>(`${API}/invoices`, params), placeholderData: keepPreviousData });
  const s = list.data?.summary;
  const pick = (f: F) => (setStatus(f), setPage(1));
  return (
    <>
      <PageHeader
        title="Invoices"
        description="Bills for completed work. A draft has no number; issuing gives it the next number and it never changes after that."
        actions={
          on &&
          can("invoices.manage") && (
            <Button asChild>
              <Link href="/business/invoices/new">
                <Plus /> New invoice
              </Link>
            </Button>
          )
        }
      />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard label="Invoiced (all time)" value={inrShort(s?.invoiced)} tone="brand" loading={!s} />
        <button type="button" className="text-left" onClick={() => pick("unpaid")}>
          <StatCard label="Outstanding" value={inrShort(s?.outstanding)} tone="warning" loading={!s} hint="Issued, not fully paid" />
        </button>
        <button type="button" className="text-left" onClick={() => pick("overdue")}>
          <StatCard label="Overdue" value={inrShort(s?.overdue)} tone={s?.overdueCount ? "danger" : "neutral"} loading={!s} hint={`${s?.overdueCount ?? 0} invoice(s) past due`} />
        </button>
      </div>
      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 xl:flex-row xl:items-center">
          <Segmented
            value={status}
            onChange={pick}
            options={[
              { value: "" as F, label: "All" },
              { value: "draft" as F, label: "Drafts" },
              { value: "unpaid" as F, label: "Unpaid" },
              { value: "overdue" as F, label: "Overdue", count: s?.overdueCount },
              { value: "paid" as F, label: "Paid" },
              { value: "cancelled,credited" as F, label: "Cancelled / credited" },
            ]}
          />
          <div className="flex flex-col gap-2 sm:flex-row xl:ml-auto">
            <Input type="date" value={from} onChange={(e) => (setFrom(e.target.value), setPage(1))} aria-label="From date" className="sm:w-40" />
            <Input type="date" value={to} onChange={(e) => (setTo(e.target.value), setPage(1))} aria-label="To date" className="sm:w-40" />
            <Input icon={<Search />} placeholder="Number, customer, title" value={search} onChange={(e) => (setSearch(e.target.value), setPage(1))} className="sm:w-60" aria-label="Search invoices" />
          </div>
        </div>
        {list.isError ? (
          <ErrorState error={list.error} onRetry={() => list.refetch()} />
        ) : !list.data ? (
          <TableSkeleton rows={6} />
        ) : !list.data.items.length ? (
          <EmptyState icon={<FileText />} title={status || q ? "No invoice matches" : "No invoices yet"} description={status || q ? "Try another filter." : "Make an invoice from a completed work order, or a new one directly."} />
        ) : (
          <>
            <Table>
              <THead>
                <tr>
                  <TH>Invoice</TH>
                  <TH>Customer</TH>
                  <TH>Date</TH>
                  <TH>Due</TH>
                  <TH>Status</TH>
                  <TH className="text-right">Total</TH>
                  <TH className="text-right">Balance</TH>
                </tr>
              </THead>
              <TBody>
                {list.data.items.map((i) => (
                  <TR key={i._id} className="cursor-pointer" onClick={() => router.push(`/business/invoices/${i._id}`)}>
                    <TD>
                      <p className="font-medium text-ink">{i.number ?? <span className="text-muted">Draft</span>}</p>
                      {i.title && <p className="max-w-xs truncate text-xs text-muted">{i.title}</p>}
                    </TD>
                    <TD>{i.customer?.name}</TD>
                    <TD className="whitespace-nowrap">{fmt.day(i.date, "d LLL yyyy")}</TD>
                    <TD className="whitespace-nowrap">{fmt.day(i.dueDate, "d LLL yyyy")}</TD>
                    <TD>
                      <StatusBadge map={invoiceStatus} value={i.displayStatus ?? i.status} dot />
                    </TD>
                    <TD className="text-right tabular-nums">{inr(i.totals?.grandTotal)}</TD>
                    <TD className="text-right font-medium tabular-nums">{["draft", "cancelled"].includes(i.status) ? "—" : inr(i.balance)}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
            <Pagination page={list.data.page} limit={list.data.limit} total={list.data.total} onPage={setPage} />
          </>
        )}
      </Card>
    </>
  );
}
