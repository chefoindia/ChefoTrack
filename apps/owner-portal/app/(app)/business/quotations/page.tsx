"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { FileSignature, Plus, Search } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useDebounced } from "@/hooks/use-debounce";
import { API, inr, inrShort, quotationStatus, useBillingOn, type Paged, type Quotation } from "@/lib/business";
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

export default function QuotationsPage() {
  return (
    <BizPage perm="quotations.view" what="quotations" section="quotations">
      <Suspense>
        <List />
      </Suspense>
    </BizPage>
  );
}

type Counts = Record<string, { n: number; value: number }>;
const FILTERS = ["", "draft", "sent,viewed", "approved", "rejected", "expired", "cancelled"] as const;

function List() {
  const router = useRouter();
  const sp = useSearchParams();
  const { can, fmt } = useAuth();
  const on = useBillingOn("quotations");
  const [status, setStatus] = useState<(typeof FILTERS)[number]>(((FILTERS as readonly string[]).includes(sp.get("status") ?? "") ? sp.get("status") : "") as (typeof FILTERS)[number]);
  const [search, setSearch] = useState("");
  const q = useDebounced(search.trim(), 300);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const params = { status: status || undefined, q: q || undefined, from: from || undefined, to: to || undefined, page, limit: 25 };
  const list = useQuery({ queryKey: ["biz", "quotations", params], queryFn: () => api.get<Paged<Quotation> & { counts: Counts }>(`${API}/quotations`, params), placeholderData: keepPreviousData });
  const c = list.data?.counts ?? {};
  const n = (k: string) => k.split(",").reduce((a, s) => a + (c[s]?.n ?? 0), 0);
  const v = (k: string) => k.split(",").reduce((a, s) => a + (c[s]?.value ?? 0), 0);
  const pick = (s: (typeof FILTERS)[number]) => (setStatus(s), setPage(1));

  return (
    <>
      <PageHeader
        title="Quotations"
        description="Price the work, send it, and record how the customer agreed. Sent quotations are never changed: a change is a new revision."
        actions={
          on &&
          can("quotations.manage") && (
            <Button asChild>
              <Link href="/business/quotations/new">
                <Plus /> New quotation
              </Link>
            </Button>
          )
        }
      />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <button type="button" className="text-left" onClick={() => pick("sent,viewed")}>
          <StatCard label="Waiting for the customer" value={n("sent,viewed")} hint={inrShort(v("sent,viewed"))} tone="info" loading={!list.data} />
        </button>
        <button type="button" className="text-left" onClick={() => pick("approved")}>
          <StatCard label="Approved" value={n("approved")} hint={inrShort(v("approved"))} tone="success" loading={!list.data} />
        </button>
        <button type="button" className="text-left" onClick={() => pick("draft")}>
          <StatCard label="Drafts" value={n("draft")} hint="Not sent yet" tone="neutral" loading={!list.data} />
        </button>
        <button type="button" className="text-left" onClick={() => pick("expired")}>
          <StatCard label="Expired" value={n("expired")} hint="Past the validity date" tone={n("expired") ? "warning" : "neutral"} loading={!list.data} />
        </button>
      </div>
      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 xl:flex-row xl:items-center">
          <Segmented
            value={status}
            onChange={pick}
            options={[
              { value: "" as const, label: "All" },
              { value: "draft" as const, label: "Draft", count: n("draft") },
              { value: "sent,viewed" as const, label: "Sent", count: n("sent,viewed") },
              { value: "approved" as const, label: "Approved", count: n("approved") },
              { value: "rejected" as const, label: "Rejected" },
              { value: "expired" as const, label: "Expired" },
              { value: "cancelled" as const, label: "Cancelled" },
            ]}
          />
          <div className="flex flex-col gap-2 sm:flex-row xl:ml-auto">
            <Input type="date" value={from} onChange={(e) => (setFrom(e.target.value), setPage(1))} aria-label="From date" className="sm:w-40" />
            <Input type="date" value={to} onChange={(e) => (setTo(e.target.value), setPage(1))} aria-label="To date" className="sm:w-40" />
            <Input icon={<Search />} placeholder="Number, customer, title" value={search} onChange={(e) => (setSearch(e.target.value), setPage(1))} className="sm:w-60" aria-label="Search quotations" />
          </div>
        </div>
        {list.isError ? (
          <ErrorState error={list.error} onRetry={() => list.refetch()} />
        ) : !list.data ? (
          <TableSkeleton rows={6} />
        ) : !list.data.items.length ? (
          <EmptyState
            icon={<FileSignature />}
            title={status || q ? "No quotation matches" : "No quotations yet"}
            description={status || q ? "Try another filter." : "Make your first quotation: pick a customer, add services, and send it for approval."}
            action={
              !status && !q && on && can("quotations.manage") ? (
                <Button asChild>
                  <Link href="/business/quotations/new">
                    <Plus /> New quotation
                  </Link>
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <Table>
              <THead>
                <tr>
                  <TH>Quotation</TH>
                  <TH>Customer</TH>
                  <TH>Date</TH>
                  <TH>Valid until</TH>
                  <TH>Status</TH>
                  <TH className="text-right">Total</TH>
                </tr>
              </THead>
              <TBody>
                {list.data.items.map((x) => (
                  <TR key={x._id} className="cursor-pointer" onClick={() => router.push(`/business/quotations/${x._id}`)}>
                    <TD>
                      <p className="font-medium text-ink">{x.number}</p>
                      {x.title && <p className="max-w-xs truncate text-xs text-muted">{x.title}</p>}
                    </TD>
                    <TD>{x.customer?.name}</TD>
                    <TD className="whitespace-nowrap">{fmt.day(x.date, "d LLL yyyy")}</TD>
                    <TD className="whitespace-nowrap">{fmt.day(x.validUntil, "d LLL yyyy")}</TD>
                    <TD>
                      <StatusBadge map={quotationStatus} value={x.status} dot />
                    </TD>
                    <TD className="text-right font-medium tabular-nums">{inr(x.totals?.grandTotal)}</TD>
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
