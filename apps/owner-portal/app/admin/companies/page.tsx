"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Building2, Search } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { companyStatus, subscriptionStatus } from "@/lib/labels";
import type { Company, Paged } from "@/lib/types";
import { titleCase } from "@/lib/utils";
import { useDebounced } from "@/hooks/use-debounce";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Card, PageHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { TableSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Pagination, Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Segmented } from "@/components/ui/tabs";

type Row = Company & { employees: number; subscription: { planKey: string; status: string } | null; owner: { name: string; email?: string; phone?: string } | null };

export default function CompaniesPage() {
  const { fmt } = useAuth();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"" | "active" | "suspended" | "deactivated">("");
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  const params = { q: dq, status, page, limit: 25 };
  const list = useQuery({ queryKey: ["admin", "companies", params], queryFn: () => api.get<Paged<Row>>("/admin/companies", params), placeholderData: keepPreviousData });
  return (
    <>
      <PageHeader title="Companies" description="Search by name, e-mail or company code." />
      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center">
          <div className="sm:w-80">
            <Input icon={<Search />} placeholder="Search companies" value={q} onChange={(e) => (setQ(e.target.value), setPage(1))} aria-label="Search companies" />
          </div>
          <Segmented
            value={status}
            onChange={(v) => (setStatus(v), setPage(1))}
            options={[
              { value: "", label: "All" },
              { value: "active", label: "Active" },
              { value: "suspended", label: "Suspended" },
              { value: "deactivated", label: "Deactivated" },
            ]}
          />
        </div>
        {list.isError ? (
          <ErrorState error={list.error} onRetry={() => list.refetch()} />
        ) : list.isLoading ? (
          <TableSkeleton />
        ) : !list.data?.items.length ? (
          <EmptyState icon={<Building2 />} title="No companies found" />
        ) : (
          <>
            <Table>
              <THead>
                <tr>
                  <TH>Company</TH>
                  <TH>Owner</TH>
                  <TH>Employees</TH>
                  <TH>Plan</TH>
                  <TH>Status</TH>
                  <TH>Joined</TH>
                </tr>
              </THead>
              <TBody>
                {list.data.items.map((c) => (
                  <TR key={c._id} className="cursor-pointer" onClick={() => router.push(`/admin/companies/${c._id}`)}>
                    <TD>
                      <span className="block font-medium text-ink">{c.name}</span>
                      <span className="block text-xs text-muted">
                        <span className="font-mono">{c.code}</span> · {c.email}
                      </span>
                    </TD>
                    <TD>
                      <span className="block">{c.owner?.name ?? "—"}</span>
                      <span className="block text-xs text-muted">{c.owner?.phone ?? c.owner?.email ?? ""}</span>
                    </TD>
                    <TD className="tabular-nums">{c.employees}</TD>
                    <TD>
                      {c.subscription ? (
                        <span className="flex items-center gap-1.5">
                          {titleCase(c.subscription.planKey)}
                          <Badge tone={subscriptionStatus[c.subscription.status]?.tone ?? "neutral"}>{subscriptionStatus[c.subscription.status]?.label ?? c.subscription.status}</Badge>
                        </span>
                      ) : (
                        "—"
                      )}
                    </TD>
                    <TD>
                      <StatusBadge map={companyStatus} value={c.status} dot />
                    </TD>
                    <TD className="whitespace-nowrap text-muted">{fmt.date(c.createdAt)}</TD>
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
