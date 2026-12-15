"use client";

import { useEffect, useState } from "react";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { MapPinned, MoreHorizontal, Pencil, Plus, Trash2, Users } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { zoneTypes } from "@/lib/labels";
import { useApiMutation, useEmployeeOptions, useZones } from "@/lib/queries";
import { refName, type GeofenceEvent, type Paged, type Zone } from "@/lib/types";
import { cn } from "@/lib/utils";
import { RequirePerm } from "@/components/shell/guard";
import { ZoneEditor } from "@/components/zones/zone-editor";
import { MapView } from "@/components/map/map-view";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, PageHeader } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Sheet } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Field, Select } from "@/components/ui/input";
import { MultiSelect } from "@/components/ui/multi-select";
import { Skeleton, TableSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Pagination, Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export default function ZonesPage() {
  return (
    <RequirePerm perm="zones.view" what="zones">
      <Zones />
    </RequirePerm>
  );
}

/** Four points on a zone's edge, so fitting the map shows whole circles. */
const circleBounds = (z: Zone) => {
  const dLat = z.radius / 111_320;
  const dLng = z.radius / (111_320 * Math.cos((z.center.lat * Math.PI) / 180));
  return [
    { lat: z.center.lat + dLat, lng: z.center.lng },
    { lat: z.center.lat - dLat, lng: z.center.lng },
    { lat: z.center.lat, lng: z.center.lng + dLng },
    { lat: z.center.lat, lng: z.center.lng - dLng },
  ];
};

const fmtRadius = (r: number) => (r >= 1000 ? `${(r / 1000).toFixed(r >= 10000 ? 0 : 1)} km` : `${r} m`);

function Zones() {
  const { can } = useAuth();
  const zones = useZones(true);
  const [editing, setEditing] = useState<Zone | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Zone | null>(null);
  const [assigning, setAssigning] = useState<Zone | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [focus, setFocus] = useState<{ key: string; position: { lat: number; lng: number }; zoom?: number } | null>(null);
  const qc = useQueryClient();

  const del = useApiMutation((id: string) => api.delete(`/zones/${id}`), {
    success: "Zone deleted",
    invalidate: [["zones"], ["live"]],
    onSuccess: () => setDeleting(null),
  });

  const list = zones.data ?? [];
  const zoomForRadius = (r: number) => (r > 20000 ? 10 : r > 5000 ? 12 : r > 1000 ? 14 : r > 300 ? 15 : 17);

  return (
    <>
      <PageHeader
        title="Zones"
        description="Offices, sites and customer locations. Check-in and geofence alerts use these circles."
        actions={
          can("zones.manage") && (
            <Button onClick={() => setCreating(true)}>
              <Plus /> New zone
            </Button>
          )
        }
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <Card className="flex max-h-[560px] flex-col">
          <CardHeader title={`${list.length} zone${list.length === 1 ? "" : "s"}`} description="Click a zone to see it on the map" />
          <div className="min-h-0 flex-1 overflow-y-auto">
            {zones.isError ? (
              <ErrorState error={zones.error} onRetry={() => zones.refetch()} />
            ) : zones.isLoading ? (
              <div className="space-y-2 p-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-16" />
                ))}
              </div>
            ) : list.length === 0 ? (
              <EmptyState
                icon={<MapPinned />}
                title="No zones yet"
                description="Create your office or site as a zone so check-ins can be verified."
                action={
                  can("zones.manage") && (
                    <Button onClick={() => setCreating(true)}>
                      <Plus /> New zone
                    </Button>
                  )
                }
              />
            ) : (
              <ul className="divide-y divide-line">
                {list.map((z) => (
                  <li key={z._id} className={cn("flex items-center gap-3 px-4 py-3", selected === z._id && "bg-brand-50/60")}>
                    <button
                      type="button"
                      className="min-w-0 flex-1 text-left"
                      onClick={() => {
                        setSelected(z._id);
                        setFocus({ key: `${z._id}-${Date.now()}`, position: z.center, zoom: zoomForRadius(z.radius) });
                      }}
                    >
                      <span className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium text-ink">{z.name}</span>
                        {!z.active && <Badge>Inactive</Badge>}
                      </span>
                      <span className="mt-0.5 block text-xs text-muted">
                        {zoneTypes[z.type]} · {fmtRadius(z.radius)} · {z.assignedEmployees ?? 0} assigned · {z.insideNow ?? 0} inside now
                      </span>
                      {!!z.supervisorUserIds?.length && <span className="mt-0.5 block truncate text-xs text-muted">Supervisors: {z.supervisorUserIds.map((s) => refName(s)).join(", ")}</span>}
                    </button>
                    {can("zones.manage") && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${z.name}`}>
                            <MoreHorizontal />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                          <DropdownMenuItem onSelect={() => setEditing(z)}>
                            <Pencil /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => setAssigning(z)}>
                            <Users /> Assign employees
                          </DropdownMenuItem>
                          <DropdownMenuItem danger onSelect={() => setDeleting(z)}>
                            <Trash2 /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
        <Card className="h-[420px] overflow-hidden xl:h-[560px]">
          <MapView
            circles={list.map((z) => ({
              id: z._id,
              center: z.center,
              radius: z.radius,
              color: !z.active ? "#8a94a6" : z._id === selected ? "#F2B705" : "#1F5FAF",
              fillOpacity: z._id === selected ? 0.22 : 0.12,
              dashed: !z.active,
              label: `${z.name} · ${fmtRadius(z.radius)}`,
            }))}
            fit={zones.isSuccess && list.length ? { key: `zones-${list.length}`, points: list.flatMap(circleBounds) } : null}
            focus={focus}
          />
        </Card>
      </div>

      <GeofenceEvents zones={list} />

      <ZoneEditor open={creating || !!editing} onOpenChange={(o) => (o ? null : (setCreating(false), setEditing(null)))} zone={editing} />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.name}?`}
        description="The zone is removed from everyone assigned to it. Past check-ins and geofence events keep their history."
        confirmLabel="Delete zone"
        loading={del.isPending}
        onConfirm={() => {
          if (deleting) del.mutate(deleting._id);
        }}
      />
      <AssignSheet
        zone={assigning}
        onClose={() => {
          setAssigning(null);
          qc.invalidateQueries({ queryKey: ["zones"] });
        }}
      />
    </>
  );
}

function AssignSheet({ zone, onClose }: { zone: Zone | null; onClose: () => void }) {
  const { fmt } = useAuth();
  const emps = useEmployeeOptions(!!zone);
  const detail = useQuery({
    queryKey: ["zone", zone?._id],
    queryFn: () =>
      api.get<{ zone: Zone; employees: { _id: string; name: string; code: string }[]; insideNow: { employeeId: { _id: string; name: string; code: string } | null; deviceTime?: string }[] }>(
        `/zones/${zone!._id}`,
      ),
    enabled: !!zone,
  });
  const [value, setValue] = useState<string[]>([]);
  const current = (detail.data?.employees ?? []).map((e) => e._id);
  const currentKey = current.join(",");
  useEffect(() => {
    setValue(currentKey ? currentKey.split(",") : []);
  }, [currentKey, zone?._id]);
  const save = useApiMutation(
    () => api.post(`/zones/${zone!._id}/employees`, { add: value.filter((v) => !current.includes(v)), remove: current.filter((c) => !value.includes(c)) }),
    { success: "Assignments saved", invalidate: [["zones"], ["zone"], ["employees"], ["live"]], onSuccess: onClose },
  );
  return (
    <Sheet
      open={!!zone}
      onOpenChange={(o) => !o && onClose()}
      title={`Assign employees — ${zone?.name ?? ""}`}
      description="People assigned to a zone are checked against it at check-in and alert when they leave it."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => save.mutate(undefined)} loading={save.isPending} disabled={detail.isLoading}>
            Save
          </Button>
        </>
      }
    >
      <div className="space-y-5 p-5">
        {detail.isError && <ErrorState error={detail.error} onRetry={() => detail.refetch()} />}
        <Field label="Assigned employees" htmlFor="assign-emps">
          <MultiSelect
            id="assign-emps"
            value={value}
            onChange={setValue}
            options={(emps.data ?? []).filter((e) => e.status !== "inactive").map((e) => ({ value: e._id, label: e.name, hint: e.code }))}
            placeholder="Nobody assigned"
            emptyText="No employees yet."
            disabled={detail.isLoading}
          />
        </Field>
        <div>
          <p className="mb-2 text-sm font-medium text-ink">Inside now</p>
          {detail.isLoading ? (
            <Skeleton className="h-10" />
          ) : detail.data?.insideNow.length ? (
            <ul className="divide-y divide-line rounded-lg border border-line">
              {detail.data.insideNow.map((i, k) => (
                <li key={k} className="flex justify-between px-3 py-2 text-sm">
                  <span>{i.employeeId?.name ?? "—"}</span>
                  <span className="text-xs text-muted">last fix {fmt.ago(i.deviceTime)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">Nobody is inside this zone right now (as far as the server knows).</p>
          )}
        </div>
      </div>
    </Sheet>
  );
}

function GeofenceEvents({ zones }: { zones: Zone[] }) {
  const { fmt } = useAuth();
  const [zoneId, setZoneId] = useState("");
  const [type, setType] = useState("");
  const [page, setPage] = useState(1);
  const params = { zoneId, type, page, limit: 20 };
  const q = useQuery({
    queryKey: ["geofence", "events", params],
    queryFn: () => api.get<Paged<GeofenceEvent>>("/geofence/events", params),
    placeholderData: keepPreviousData,
  });
  const sourceLabel: Record<string, string> = { server: "Server", check_in: "Check-in", check_out: "Check-out", device: "Phone" };
  return (
    <Card className="mt-6">
      <CardHeader
        title="Geofence events"
        description="Zone entries and exits, decided by the server from the location stream"
        actions={
          <>
            <Select aria-label="Zone" value={zoneId} onChange={(e) => (setZoneId(e.target.value), setPage(1))} className="w-44">
              <option value="">All zones</option>
              {zones.map((z) => (
                <option key={z._id} value={z._id}>
                  {z.name}
                </option>
              ))}
            </Select>
            <Select aria-label="Type" value={type} onChange={(e) => (setType(e.target.value), setPage(1))} className="w-32">
              <option value="">Enter & exit</option>
              <option value="enter">Enter</option>
              <option value="exit">Exit</option>
            </Select>
          </>
        }
      />
      {q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : q.isLoading ? (
        <TableSkeleton rows={4} />
      ) : !q.data?.items.length ? (
        <EmptyState title="No zone events yet" description="Entries and exits appear here once employees are tracked during working time." />
      ) : (
        <>
          <Table>
            <THead>
              <tr>
                <TH>Time</TH>
                <TH>Employee</TH>
                <TH>Zone</TH>
                <TH>Event</TH>
                <TH>Time inside</TH>
                <TH>Source</TH>
              </tr>
            </THead>
            <TBody>
              {q.data.items.map((g) => (
                <TR key={g._id}>
                  <TD className="whitespace-nowrap">{fmt.shortDateTime(g.at)}</TD>
                  <TD>{refName(g.employeeId)}</TD>
                  <TD>{refName(g.zoneId)}</TD>
                  <TD>
                    <Badge tone={g.type === "enter" ? "brand" : "accent"}>{g.type === "enter" ? "Entered" : "Left"}</Badge>
                  </TD>
                  <TD>{g.durationMinutes != null ? `${g.durationMinutes} min` : "—"}</TD>
                  <TD className="text-muted">{sourceLabel[g.source] ?? g.source}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
          <Pagination page={q.data.page} limit={q.data.limit} total={q.data.total} onPage={setPage} />
        </>
      )}
    </Card>
  );
}
