"use client";

import { useState } from "react";
import Link from "next/link";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ScrollText, Search } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { roleLabel } from "@/lib/labels";
import type { AuditEntry, Paged } from "@/lib/types";
import { useDebounced } from "@/hooks/use-debounce";
import { AuditDetail } from "@/components/audit-detail";
import { Card, PageHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { TableSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Pagination, Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";

type Entry = Omit<AuditEntry, "companyId"> & { companyId?: { _id: string; name: string; code: string } | string | null };

export default function PlatformAudit() {
  const { fmt } = useAuth();
  const [action, setAction] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<Entry | null>(null);
  const da = useDebounced(action.trim().replace(/[^a-z_.]/gi, ""));
  const cid = /^[a-f\d]{24}$/i.test(companyId.trim()) ? companyId.trim() : "";
  const params = { action: da, companyId: cid, page, limit: 30 };
  const q = useQuery({ queryKey: ["admin", "audit", params], queryFn: () => api.get<Paged<Entry>>("/admin/audit", params), placeholderData: keepPreviousData });
  return (
    <>
      <PageHeader title="Platform audit" description="Every audited action across all companies, including super-admin access." />
      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row">
          <div className="sm:w-72">
            <Input icon={<Search />} placeholder="Action starts with… e.g. admin" value={action} onChange={(e) => (setAction(e.target.value), setPage(1))} aria-label="Action" />
          </div>
          <div className="sm:w-80">
            <Input placeholder="Company id (optional)" className="font-mono" value={companyId} onChange={(e) => (setCompanyId(e.target.value), setPage(1))} aria-label="Company id" />
          </div>
        </div>
        {q.isError ? (
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        ) : q.isLoading ? (
          <TableSkeleton />
        ) : !q.data?.items.length ? (
          <EmptyState icon={<ScrollText />} title="No entries" />
        ) : (
          <>
            <Table>
              <THead>
                <tr>
                  <TH>When</TH>
                  <TH>Company</TH>
                  <TH>Who</TH>
                  <TH>Action</TH>
                  <TH>Record</TH>
                </tr>
              </THead>
              <TBody>
                {q.data.items.map((a) => {
                  const co = a.companyId && typeof a.companyId === "object" ? a.companyId : null;
                  const coId = co?._id ?? (typeof a.companyId === "string" ? a.companyId : null);
                  return (
                    <TR key={a._id} className="cursor-pointer" onClick={() => setOpen(a)}>
                      <TD className="whitespace-nowrap">{fmt.shortDateTime(a.createdAt)}</TD>
                      <TD onClick={(e) => e.stopPropagation()}>
                        {coId ? (
                          <Link className="text-brand-600 hover:underline" href={`/admin/companies/${coId}`}>
                            {co?.name ?? "Company"}
                          </Link>
                        ) : (
                          <span className="text-muted">Platform</span>
                        )}
                      </TD>
                      <TD>
                        <span className="block">{a.actorName ?? "System"}</span>
                        {a.actorRole && <span className="block text-xs text-muted">{roleLabel[a.actorRole] ?? a.actorRole}</span>}
                      </TD>
                      <TD className="font-mono text-xs">{a.action}</TD>
                      <TD className="text-muted">{a.entity}</TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
            <Pagination page={q.data.page} limit={q.data.limit} total={q.data.total} onPage={setPage} />
          </>
        )}
      </Card>
      <AuditDetail entry={open as AuditEntry | null} onClose={() => setOpen(null)} />
    </>
  );
}
