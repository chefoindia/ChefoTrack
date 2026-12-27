"use client";

import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ScrollText, Search } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { roleLabel } from "@/lib/labels";
import type { AuditEntry, Paged } from "@/lib/types";
import { useDebounced } from "@/hooks/use-debounce";
import { RequirePerm } from "@/components/shell/guard";
import { AuditDetail } from "@/components/audit-detail";
import { Card, PageHeader } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { TableSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Pagination, Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";

/** value = the record type the server writes (Settings is a group the server expands). */
const ENTITIES: { value: string; label: string }[] = [
  { value: "Attendance", label: "Attendance" },
  { value: "AttendanceCorrection", label: "Attendance corrections" },
  { value: "LeaveRequest", label: "Leave requests" },
  { value: "Employee", label: "Employees" },
  { value: "User", label: "Team members" },
  { value: "Zone", label: "Zones" },
  { value: "Shift", label: "Shifts" },
  { value: "Task", label: "Tasks" },
  { value: "Sop", label: "SOPs" },
  { value: "Report", label: "Reports" },
  { value: "Settings", label: "Settings" },
  { value: "Customer", label: "Customers" },
  { value: "Quotation", label: "Quotations" },
  { value: "WorkOrder", label: "Work orders" },
  { value: "BizInvoice", label: "Invoices" },
  { value: "BizPayment", label: "Payments" },
  { value: "Subscription", label: "ChefoTrack plan" },
];

export default function AuditPage() {
  return (
    <RequirePerm roles={["company_owner", "company_admin"]} what="the audit log">
      <Audit />
    </RequirePerm>
  );
}

function Audit() {
  const { fmt } = useAuth();
  const [action, setAction] = useState("");
  const [entity, setEntity] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<AuditEntry | null>(null);
  const da = useDebounced(action.trim().replace(/[^a-z_.]/gi, ""));
  const params = { action: da, entity, page, limit: 30 };
  const q = useQuery({ queryKey: ["audit", params], queryFn: () => api.get<Paged<AuditEntry>>("/audit", params), placeholderData: keepPreviousData });
  return (
    <>
      <PageHeader title="Audit log" description="Who changed what and when. Manual attendance, history views, exports and settings changes are all recorded." />
      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row">
          <div className="sm:w-72">
            <Input icon={<Search />} placeholder="Action starts with… e.g. attendance" value={action} onChange={(e) => (setAction(e.target.value), setPage(1))} aria-label="Action" />
          </div>
          <Select aria-label="Entity" value={entity} onChange={(e) => (setEntity(e.target.value), setPage(1))} className="sm:w-56">
            <option value="">All records</option>
            {ENTITIES.map((e) => (
              <option key={e.value} value={e.value}>
                {e.label}
              </option>
            ))}
          </Select>
        </div>
        {q.isError ? (
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        ) : q.isLoading ? (
          <TableSkeleton />
        ) : !q.data?.items.length ? (
          <EmptyState icon={<ScrollText />} title="No audit entries" />
        ) : (
          <>
            <Table>
              <THead>
                <tr>
                  <TH>When</TH>
                  <TH>Who</TH>
                  <TH>Action</TH>
                  <TH>Record</TH>
                  <TH>IP</TH>
                </tr>
              </THead>
              <TBody>
                {q.data.items.map((a) => (
                  <TR key={a._id} className="cursor-pointer" onClick={() => setOpen(a)}>
                    <TD className="whitespace-nowrap">{fmt.shortDateTime(a.createdAt)}</TD>
                    <TD>
                      <span className="block text-ink">{a.actorName ?? "System"}</span>
                      {a.actorRole && <span className="block text-xs text-muted">{roleLabel[a.actorRole] ?? a.actorRole}</span>}
                    </TD>
                    <TD className="font-mono text-xs">{a.action}</TD>
                    <TD className="text-muted">{a.entity}</TD>
                    <TD className="text-xs text-muted">{a.ip ?? "—"}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
            <Pagination page={q.data.page} limit={q.data.limit} total={q.data.total} onPage={setPage} />
          </>
        )}
      </Card>
      <AuditDetail entry={open} onClose={() => setOpen(null)} />
    </>
  );
}
