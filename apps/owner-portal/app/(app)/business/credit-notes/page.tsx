"use client";

import { useState } from "react";
import Link from "next/link";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Search, Undo2 } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useDebounced } from "@/hooks/use-debounce";
import { API, inr, methodLabel, useBizMeta, type CreditNote, type Paged, type Refund } from "@/lib/business";
import { BizPage, PdfButtons } from "@/components/business/bits";
import { Card, PageHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { TableSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Pagination, Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Segmented } from "@/components/ui/tabs";

export default function CreditNotesPage() {
  return (
    <BizPage perm="invoices.view" what="credit notes" section="creditNotes">
      <Page />
    </BizPage>
  );
}

function Page() {
  const { can } = useAuth();
  const [tab, setTab] = useState<"credit" | "refund">("credit");
  return (
    <>
      <PageHeader title="Credit notes and refunds" description="Corrections after an invoice is issued, and money paid back. Both are permanent records: nothing here is ever deleted." />
      <Segmented
        className="mb-4"
        value={tab}
        onChange={setTab}
        options={[
          { value: "credit" as const, label: "Credit notes" },
          ...(can("payments.view") ? [{ value: "refund" as const, label: "Refunds" }] : []),
        ]}
      />
      {tab === "credit" ? <Credits /> : <Refunds />}
    </>
  );
}

function Credits() {
  const { fmt } = useAuth();
  const [search, setSearch] = useState("");
  const q = useDebounced(search.trim(), 300);
  const [page, setPage] = useState(1);
  const params = { q: q || undefined, page, limit: 25 };
  const list = useQuery({ queryKey: ["biz", "credit-notes", params], queryFn: () => api.get<Paged<CreditNote>>(`${API}/credit-notes`, params), placeholderData: keepPreviousData });
  return (
    <Card>
      <div className="border-b border-line p-4">
        <Input icon={<Search />} placeholder="Number, invoice, customer" value={search} onChange={(e) => (setSearch(e.target.value), setPage(1))} className="sm:max-w-sm" aria-label="Search credit notes" />
      </div>
      {list.isError ? (
        <ErrorState error={list.error} onRetry={() => list.refetch()} />
      ) : !list.data ? (
        <TableSkeleton rows={5} />
      ) : !list.data.items.length ? (
        <EmptyState icon={<Undo2 />} title="No credit notes" description="Issue one from an invoice when part of it should no longer be charged." />
      ) : (
        <>
          <Table>
            <THead>
              <tr>
                <TH>Credit note</TH>
                <TH>Invoice</TH>
                <TH>Customer</TH>
                <TH>Date</TH>
                <TH>Reason</TH>
                <TH className="text-right">Amount</TH>
                <TH />
              </tr>
            </THead>
            <TBody>
              {list.data.items.map((c) => (
                <TR key={c._id}>
                  <TD className="font-medium">{c.number}</TD>
                  <TD>
                    <Link className="text-brand-700 hover:underline" href={`/business/invoices/${c.invoiceId}`}>
                      {c.invoiceNumber}
                    </Link>
                  </TD>
                  <TD>{c.customer?.name}</TD>
                  <TD className="whitespace-nowrap">{fmt.day(c.date, "d LLL yyyy")}</TD>
                  <TD className="max-w-xs truncate text-muted">{c.reason}</TD>
                  <TD className="text-right tabular-nums">{inr(c.amount)}</TD>
                  <TD className="text-right">
                    <span className="inline-flex gap-1">
                      <PdfButtons size="sm" path={`${API}/credit-notes/${c._id}/pdf`} filename={`Credit note ${c.number}`} />
                    </span>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
          <Pagination page={list.data.page} limit={list.data.limit} total={list.data.total} onPage={setPage} />
        </>
      )}
    </Card>
  );
}

function Refunds() {
  const { fmt } = useAuth();
  const meta = useBizMeta();
  const [page, setPage] = useState(1);
  const params = { page, limit: 25 };
  const list = useQuery({ queryKey: ["biz", "refunds", params], queryFn: () => api.get<Paged<Refund>>(`${API}/refunds`, params), placeholderData: keepPreviousData });
  return (
    <Card>
      {list.isError ? (
        <ErrorState error={list.error} onRetry={() => list.refetch()} />
      ) : !list.data ? (
        <TableSkeleton rows={5} />
      ) : !list.data.items.length ? (
        <EmptyState icon={<Undo2 />} title="No refunds" description="Refund from a confirmed payment, for money not applied to any invoice." />
      ) : (
        <>
          <Table>
            <THead>
              <tr>
                <TH>Refund</TH>
                <TH>From payment</TH>
                <TH>Customer</TH>
                <TH>Date</TH>
                <TH>Method</TH>
                <TH>Reason</TH>
                <TH className="text-right">Amount</TH>
              </tr>
            </THead>
            <TBody>
              {list.data.items.map((r) => (
                <TR key={r._id}>
                  <TD className="font-medium">{r.number}</TD>
                  <TD>
                    <Link className="text-brand-700 hover:underline" href={`/business/payments/${r.paymentId}`}>
                      {r.paymentNumber}
                    </Link>
                  </TD>
                  <TD>{r.customerName}</TD>
                  <TD className="whitespace-nowrap">{fmt.day(r.date, "d LLL yyyy")}</TD>
                  <TD>{methodLabel(r.method, meta.data)}</TD>
                  <TD className="max-w-xs truncate text-muted">{r.reason}</TD>
                  <TD className="text-right tabular-nums">{inr(r.amount)}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
          <Pagination page={list.data.page} limit={list.data.limit} total={list.data.total} onPage={setPage} />
        </>
      )}
    </Card>
  );
}
