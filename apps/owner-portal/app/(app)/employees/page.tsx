"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Plus, Search, Users } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ShareAppButton } from "@/components/share-app-dialog";
import { employmentStatus } from "@/lib/labels";
import { useSettings, useZones, useZonesOn } from "@/lib/queries";
import { refName, type Employee, type Invitation, type Paged } from "@/lib/types";
import { useDebounced } from "@/hooks/use-debounce";
import { RequirePerm } from "@/components/shell/guard";
import { EmployeeFormDialog } from "@/components/employees/employee-form";
import { InvitationDialog } from "@/components/invitation-dialog";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { TableSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Pagination, Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Segmented } from "@/components/ui/tabs";

const LIMIT = 25;

export default function EmployeesPage() {
  return (
    <RequirePerm perm="employees.view" what="employees">
      <Employees />
    </RequirePerm>
  );
}

function Employees() {
  const { can } = useAuth();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<string>("");
  const [dept, setDept] = useState("");
  const [zone, setZone] = useState("");
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [invite, setInvite] = useState<{ invitation: Invitation; name: string } | null>(null);
  const dq = useDebounced(q);
  const settings = useSettings();
  const zonesOn = useZonesOn();
  const zones = useZones(true, zonesOn);

  const params = { q: dq, status, departmentId: dept, zoneId: zone, page, limit: LIMIT };
  const list = useQuery({
    queryKey: ["employees", "list", params],
    queryFn: () => api.get<Paged<Employee>>("/employees", params),
    placeholderData: keepPreviousData,
  });
  const reset = (fn: () => void) => {
    fn();
    setPage(1);
  };

  return (
    <>
      <PageHeader
        title="Employees"
        description="Everyone who uses ChefoTrack Field to check in."
        actions={
          can("employees.manage") && (
            <div className="flex flex-wrap gap-2">
              <ShareAppButton />
              <Button onClick={() => setCreating(true)}>
                <Plus /> Add employee
              </Button>
            </div>
          )
        }
      />
      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 xl:flex-row xl:items-center">
          <div className="xl:w-64">
            <Input icon={<Search />} placeholder="Search name, ID, e-mail, phone" value={q} onChange={(e) => reset(() => setQ(e.target.value))} aria-label="Search employees" />
          </div>
          <Segmented
            value={status}
            onChange={(v) => reset(() => setStatus(v))}
            options={[
              { value: "", label: "All" },
              { value: "active", label: "Active" },
              { value: "invited", label: "Invited" },
              { value: "suspended", label: "Suspended" },
              { value: "inactive", label: "Inactive" },
            ]}
          />
          <div className="grid grid-cols-2 gap-2 xl:ml-auto xl:w-96">
            <Select aria-label="Department" value={dept} onChange={(e) => reset(() => setDept(e.target.value))}>
              <option value="">All departments</option>
              {settings.data?.departments.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name}
                </option>
              ))}
            </Select>
            {zonesOn && (
            <Select aria-label="Zone" value={zone} onChange={(e) => reset(() => setZone(e.target.value))}>
              <option value="">All zones</option>
              {zones.data?.map((z) => (
                <option key={z._id} value={z._id}>
                  {z.name}
                </option>
              ))}
            </Select>
            )}
          </div>
        </div>
        {list.isError ? (
          <ErrorState error={list.error} onRetry={() => list.refetch()} />
        ) : list.isLoading ? (
          <TableSkeleton />
        ) : list.data && list.data.items.length === 0 ? (
          <EmptyState
            icon={<Users />}
            title={dq || status || dept || zone ? "No employees match" : "No employees yet"}
            description={dq || status || dept || zone ? "Try a different search or filter." : "Add your first employee and share the invitation link with them."}
            action={
              can("employees.manage") &&
              !(dq || status || dept || zone) && (
                <Button onClick={() => setCreating(true)}>
                  <Plus /> Add employee
                </Button>
              )
            }
          />
        ) : (
          <>
            <Table>
              <THead>
                <tr>
                  <TH>Employee</TH>
                  <TH>Department</TH>
                  <TH>Contact</TH>
                  <TH>Supervisor</TH>
                  {zonesOn && <TH>Zones</TH>}
                  <TH>Status</TH>
                </tr>
              </THead>
              <TBody>
                {list.data?.items.map((e) => (
                  <TR key={e._id} className="cursor-pointer" onClick={() => router.push(`/employees/${e._id}`)}>
                    <TD>
                      <a
                        href={`/employees/${e._id}`}
                        onClick={(ev) => {
                          ev.preventDefault();
                          router.push(`/employees/${e._id}`);
                        }}
                        className="flex items-center gap-3 focus-visible:outline-none"
                      >
                        <Avatar name={e.name} src={e.photoUrl} size={34} />
                        <span>
                          <span className="block font-medium text-ink">{e.name}</span>
                          <span className="block font-mono text-xs text-muted">{e.code}</span>
                        </span>
                      </a>
                    </TD>
                    <TD>
                      <span className="block">{refName(e.departmentId)}</span>
                      <span className="block text-xs text-muted">{refName(e.designationId, "")}</span>
                    </TD>
                    <TD>
                      <span className="block">{e.email ?? "—"}</span>
                      <span className="block text-xs text-muted">{e.phone ?? ""}</span>
                    </TD>
                    <TD>{refName(e.supervisorUserId)}</TD>
                    {zonesOn && <TD className="text-muted">{e.zoneIds?.length ? `${e.zoneIds.length} zone${e.zoneIds.length > 1 ? "s" : ""}` : "—"}</TD>}
                    <TD>
                      <StatusBadge map={employmentStatus} value={e.status} dot />
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
            {list.data && <Pagination page={list.data.page} limit={list.data.limit} total={list.data.total} onPage={setPage} />}
          </>
        )}
      </Card>
      <EmployeeFormDialog
        open={creating}
        onOpenChange={setCreating}
        onCreated={(r) => {
          if (r.invitation) setInvite({ invitation: r.invitation, name: r.employee.name });
        }}
      />
      <InvitationDialog open={!!invite} onOpenChange={(o) => !o && setInvite(null)} invitation={invite?.invitation ?? null} name={invite?.name ?? ""} kind="employee" title="Employee added — share the invitation" />
    </>
  );
}
