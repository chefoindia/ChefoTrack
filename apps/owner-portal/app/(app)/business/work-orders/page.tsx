"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Hammer, Plus, Search } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useDebounced } from "@/hooks/use-debounce";
import { API, inr, useBillingOn, workOrderStatus, type Paged, type WorkOrder } from "@/lib/business";
import { BizPage } from "@/components/business/bits";
import { Avatar } from "@/components/ui/avatar";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { TableSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Pagination, Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Segmented } from "@/components/ui/tabs";

export default function WorkOrdersPage() {
  return (
    <BizPage perm="workorders.view" what="work orders" section="workOrders">
      <Suspense>
        <List />
      </Suspense>
    </BizPage>
  );
}

const FILTERS = ["pending,scheduled,in_progress,on_hold", "pending", "scheduled", "in_progress", "on_hold", "completed", "cancelled", ""] as const;
type F = (typeof FILTERS)[number];

function List() {
  const router = useRouter();
  const sp = useSearchParams();
  const { can, fmt } = useAuth();
  const on = useBillingOn("workOrders");
  const init = sp.get("status");
  const [status, setStatus] = useState<F>(init === "all" ? "" : ((FILTERS as readonly string[]).includes(init ?? "") ? init : FILTERS[0]) as F);
  const [search, setSearch] = useState("");
  const q = useDebounced(search.trim(), 300);
  const [page, setPage] = useState(1);
  const params = { status: status || undefined, q: q || undefined, page, limit: 25 };
  const list = useQuery({ queryKey: ["biz", "work-orders", params], queryFn: () => api.get<Paged<WorkOrder> & { counts: Record<string, number> }>(`${API}/work-orders`, params), placeholderData: keepPreviousData });
  const c = list.data?.counts ?? {};
  const pick = (s: F) => (setStatus(s), setPage(1));
  return (
    <>
      <PageHeader
        title="Work orders"
        description="The jobs to do: from an approved quotation, or made directly. Record what was actually done; extra work waits for the customer's approval."
        actions={
          on &&
          can("workorders.manage") && (
            <Button asChild>
              <Link href="/business/work-orders/new">
                <Plus /> New work order
              </Link>
            </Button>
          )
        }
      />
      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 xl:flex-row xl:items-center">
          <Segmented
            value={status}
            onChange={pick}
            options={[
              { value: FILTERS[0], label: "Open", count: (c.pending ?? 0) + (c.scheduled ?? 0) + (c.in_progress ?? 0) + (c.on_hold ?? 0) },
              { value: "scheduled" as F, label: "Scheduled", count: c.scheduled },
              { value: "in_progress" as F, label: "In progress", count: c.in_progress },
              { value: "on_hold" as F, label: "On hold", count: c.on_hold },
              { value: "completed" as F, label: "Completed", count: c.completed },
              { value: "cancelled" as F, label: "Cancelled" },
              { value: "" as F, label: "All" },
            ]}
          />
          <Input icon={<Search />} placeholder="Number, customer, title" value={search} onChange={(e) => (setSearch(e.target.value), setPage(1))} className="xl:ml-auto xl:w-64" aria-label="Search work orders" />
        </div>
        {list.isError ? (
          <ErrorState error={list.error} onRetry={() => list.refetch()} />
        ) : !list.data ? (
          <TableSkeleton rows={6} />
        ) : !list.data.items.length ? (
          <EmptyState icon={<Hammer />} title="No work orders here" description="An approved quotation becomes a work order with one click. You can also make one directly." />
        ) : (
          <>
            <Table>
              <THead>
                <tr>
                  <TH>Work order</TH>
                  <TH>Customer</TH>
                  <TH>Scheduled</TH>
                  <TH>Team</TH>
                  <TH>Status</TH>
                  <TH className="text-right">Value</TH>
                </tr>
              </THead>
              <TBody>
                {list.data.items.map((w) => (
                  <TR key={w._id} className="cursor-pointer" onClick={() => router.push(`/business/work-orders/${w._id}`)}>
                    <TD>
                      <p className="font-medium text-ink">{w.number}</p>
                      <p className="max-w-xs truncate text-xs text-muted">{[w.title, w.quotationNumber && `from ${w.quotationNumber}`].filter(Boolean).join(" · ")}</p>
                    </TD>
                    <TD>{w.customer?.name}</TD>
                    <TD className="whitespace-nowrap">{w.scheduledDate ? fmt.day(w.scheduledDate, "EEE, d LLL") : "—"}</TD>
                    <TD>
                      <span className="flex -space-x-2">
                        {w.assignedEmployeeIds.slice(0, 4).map((e) => (
                          <Avatar key={e._id} name={e.name} src={e.photoUrl} size={26} className="ring-2 ring-white" />
                        ))}
                        {!w.assignedEmployeeIds.length && <span className="text-xs text-muted">—</span>}
                      </span>
                    </TD>
                    <TD>
                      <span className="flex flex-col items-start gap-1">
                        <StatusBadge map={workOrderStatus} value={w.status} dot />
                        {!!w.pendingApprovals && <Badge tone="warning">{w.pendingApprovals} extra waiting approval</Badge>}
                        {w.invoiceId && <Badge tone="success">Invoiced</Badge>}
                      </span>
                    </TD>
                    <TD className="text-right tabular-nums">{inr(w.totals?.grandTotal)}</TD>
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
