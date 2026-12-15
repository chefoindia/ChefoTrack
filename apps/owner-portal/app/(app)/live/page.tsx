"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowLeft,
  BatteryMedium,
  Crosshair,
  Gauge,
  History,
  MapPin,
  MapPinOff,
  Navigation,
  RefreshCw,
  Search,
  UserRound,
  Wifi,
} from "lucide-react";
import type { Freshness, LiveEmployee } from "@chefotrack/shared-types";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { BAD_TRACKING, freshness as freshnessMeta, liveAttendanceState, trackingState as trackingMeta } from "@/lib/labels";
import { ageLabel, DEFAULT_FRESHNESS, effectiveFreshness, useNow } from "@/lib/live";
import { useSettings, useZones } from "@/lib/queries";
import type { LiveResponse } from "@/lib/types";
import { cn, initials } from "@/lib/utils";
import { RequirePerm } from "@/components/shell/guard";
import { MapView, type MapCircle, type MapMarker } from "@/components/map/map-view";
import { employeeMarkerHtml } from "@/components/map/markers";
import { Avatar } from "@/components/ui/avatar";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip } from "@/components/ui/tooltip";

type Row = LiveEmployee & { eff: Freshness };

export default function LiveMapPage() {
  return (
    <RequirePerm perm="tracking.view" what="the live map">
      <Suspense>
        <LiveMap />
      </Suspense>
    </RequirePerm>
  );
}

function LiveMap() {
  const { fmt, can } = useAuth();
  const now = useNow(15_000);
  const live = useQuery({ queryKey: ["live"], queryFn: () => api.get<LiveResponse>("/tracking/live"), refetchInterval: 60_000 });
  const settings = useSettings();
  const zones = useZones(false);
  const cfg = settings.data?.settings.tracking ?? DEFAULT_FRESHNESS;

  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [dept, setDept] = useState("");
  const [zone, setZone] = useState("");
  const [fresh, setFresh] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focus, setFocus] = useState<{ key: string; position: { lat: number; lng: number }; zoom?: number } | null>(null);

  const rows: Row[] = useMemo(
    () => (live.data?.items ?? []).map((r) => ({ ...r, eff: effectiveFreshness(r, now, cfg) })),
    [live.data, now, cfg],
  );
  const departments = useMemo(() => [...new Set(rows.map((r) => r.department).filter(Boolean) as string[])].sort(), [rows]);
  const filtered = rows.filter((r) => {
    if (q && !`${r.name} ${r.code}`.toLowerCase().includes(q.toLowerCase())) return false;
    if (status === "problem") {
      if (!(r.trackingState && BAD_TRACKING.includes(r.trackingState)) && !r.outsideAssignedZones) return false;
    } else if (status && r.attendanceState !== status) return false;
    if (dept && r.department !== dept) return false;
    if (zone === "__outside" ? !r.outsideAssignedZones : zone && r.zone?.id !== zone) return false;
    if (fresh && r.eff !== fresh) return false;
    return true;
  });
  const selected = rows.find((r) => r.employeeId === selectedId) ?? null;

  const counts = useMemo(() => {
    const c = { live: 0, delayed: 0, last_known: 0, none: 0, problem: 0 };
    rows.forEach((r) => {
      c[r.eff]++;
      if (r.trackingState && BAD_TRACKING.includes(r.trackingState)) c.problem++;
    });
    return c;
  }, [rows]);

  const markers: MapMarker[] = filtered
    .filter((r) => r.location && r.eff !== "none")
    .map((r) => {
      const bad = !!r.trackingState && BAD_TRACKING.includes(r.trackingState);
      return {
        id: r.employeeId,
        position: { lat: r.location!.lat, lng: r.location!.lng },
        title: `${r.name} · ${freshnessMeta[r.eff].label}${r.eff !== "live" ? ` · ${ageLabel(r.location!.deviceTime, now)}` : ""}`,
        zIndex: r.employeeId === selectedId ? 1000 : r.eff === "live" ? 500 : r.eff === "delayed" ? 300 : 100,
        html: employeeMarkerHtml({
          initials: initials(r.name),
          color: freshnessMeta[r.eff].color,
          pulse: r.eff === "live",
          ring: bad,
          selected: r.employeeId === selectedId,
          faded: r.eff === "last_known",
          label: r.eff === "live" ? (r.employeeId === selectedId ? r.name : null) : ageLabel(r.location!.deviceTime, now),
        }),
        onClick: () => select(r),
      };
    });
  const circles: MapCircle[] = (zones.data ?? []).map((z) => ({ id: z._id, center: z.center, radius: z.radius, color: "#1F5FAF", label: z.name, fillOpacity: 0.08 }));

  const fitPoints = useMemo(
    () => [
      ...(live.data?.items ?? []).filter((r) => r.location).map((r) => ({ lat: r.location!.lat, lng: r.location!.lng })),
      ...(zones.data ?? []).map((z) => z.center),
    ],
    [live.data, zones.data],
  );
  // ?employee=<id> (from a notification or a profile) selects and centres that person once.
  const wanted = useSearchParams().get("employee");
  const consumed = useRef(false);
  useEffect(() => {
    if (!wanted || consumed.current || !live.isSuccess) return;
    consumed.current = true;
    const r = rows.find((x) => x.employeeId === wanted);
    if (r) select(r);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted, live.isSuccess, rows]);
  const fitKey = live.isSuccess && (zones.isSuccess || !can("zones.view")) ? "initial" : "";

  function select(r: Row) {
    setSelectedId(r.employeeId);
    if (r.location && r.eff !== "none") setFocus({ key: `${r.employeeId}-${Date.now()}`, position: { lat: r.location.lat, lng: r.location.lng }, zoom: 16 });
  }

  return (
    <div className="-mx-4 -my-6 flex flex-col sm:-mx-6 lg:-my-8 lg:h-[calc(100dvh-4rem)] lg:flex-row">
      {/* side list / details */}
      <aside className="order-2 flex min-h-0 flex-col border-line bg-white lg:order-1 lg:w-[380px] lg:shrink-0 lg:border-r">
        {selected ? (
          <Details row={selected} now={now} onBack={() => setSelectedId(null)} onFocus={() => select(selected)} />
        ) : (
          <>
            <div className="space-y-3 border-b border-line p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h1 className="text-base font-semibold text-ink">Live map</h1>
                  <p className="text-xs text-muted">
                    {live.data ? `Updated ${fmt.time(live.data.serverTime)} · stale after ${live.data.staleAfterMinutes} min` : "Loading…"}
                  </p>
                </div>
                <Tooltip content="Refresh now">
                  <Button variant="outline" size="icon-sm" onClick={() => live.refetch()} aria-label="Refresh" disabled={live.isFetching}>
                    <RefreshCw className={cn(live.isFetching && "animate-spin")} />
                  </Button>
                </Tooltip>
              </div>
              <div className="flex flex-wrap gap-1.5 text-xs">
                <FreshChip f="live" n={counts.live} active={fresh === "live"} onClick={() => setFresh(fresh === "live" ? "" : "live")} />
                <FreshChip f="delayed" n={counts.delayed} active={fresh === "delayed"} onClick={() => setFresh(fresh === "delayed" ? "" : "delayed")} />
                <FreshChip f="last_known" n={counts.last_known} active={fresh === "last_known"} onClick={() => setFresh(fresh === "last_known" ? "" : "last_known")} />
                <FreshChip f="none" n={counts.none} active={fresh === "none"} onClick={() => setFresh(fresh === "none" ? "" : "none")} />
                {counts.problem > 0 && (
                  <button
                    type="button"
                    onClick={() => setStatus(status === "problem" ? "" : "problem")}
                    className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-medium", status === "problem" ? "border-danger-500 bg-danger-50 text-danger-600" : "border-danger-100 text-danger-600")}
                  >
                    <AlertTriangle className="size-3" /> {counts.problem} need attention
                  </button>
                )}
              </div>
              <Input icon={<Search />} placeholder="Search name or ID" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search employees" />
              <div className="grid grid-cols-3 gap-2">
                <Select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className="text-xs">
                  <option value="">All statuses</option>
                  <option value="checked_in">Checked in</option>
                  <option value="on_break">On break</option>
                  <option value="checked_out">Checked out</option>
                  <option value="not_checked_in">Not checked in</option>
                  <option value="problem">Needs attention</option>
                </Select>
                <Select aria-label="Department" value={dept} onChange={(e) => setDept(e.target.value)} className="text-xs">
                  <option value="">All depts</option>
                  {departments.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </Select>
                <Select aria-label="Zone" value={zone} onChange={(e) => setZone(e.target.value)} className="text-xs">
                  <option value="">All zones</option>
                  <option value="__outside">Outside assigned</option>
                  {(zones.data ?? []).map((z) => (
                    <option key={z._id} value={z._id}>
                      {z.name}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto lg:max-h-none">
              {live.isError ? (
                <ErrorState error={live.error} onRetry={() => live.refetch()} />
              ) : live.isLoading ? (
                <div className="space-y-2 p-4">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <Skeleton key={i} className="h-14" />
                  ))}
                </div>
              ) : filtered.length === 0 ? (
                <EmptyState
                  icon={<UserRound />}
                  title={rows.length ? "No one matches these filters" : "No active employees yet"}
                  description={rows.length ? "Clear a filter to see more people." : "Add employees and they will appear here once they check in."}
                />
              ) : (
                <ul className="divide-y divide-line">
                  {filtered.map((r) => (
                    <li key={r.employeeId}>
                      <button type="button" onClick={() => select(r)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-surface focus-visible:bg-surface">
                        <span className="relative">
                          <Avatar name={r.name} src={r.photoUrl} size={36} />
                          <span
                            className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-white"
                            style={{ background: freshnessMeta[r.eff].color }}
                            aria-hidden
                          />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-medium text-ink">{r.name}</span>
                            <span className="shrink-0 text-xs text-muted">{r.code}</span>
                          </span>
                          <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                            <StatusBadge map={liveAttendanceState} value={r.attendanceState} />
                            {r.trackingState && BAD_TRACKING.includes(r.trackingState) && <Badge tone="danger">{trackingMeta[r.trackingState].label}</Badge>}
                            {r.eff !== "none" && r.location && <span>{r.eff === "live" ? "Live" : ageLabel(r.location.deviceTime, now)}</span>}
                            {r.zone?.inside && <span className="truncate">· {r.zone.name}</span>}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </aside>

      {/* map */}
      <div className="relative order-1 h-[55dvh] min-h-80 lg:order-2 lg:h-auto lg:flex-1">
        <MapView
          markers={markers}
          circles={circles}
          fit={fitKey ? { key: fitKey, points: fitPoints } : null}
          focus={focus}
        />
        <div className="pointer-events-none absolute bottom-3 left-3 z-10 rounded-xl border border-line bg-white/95 px-3 py-2 text-[11px] shadow-sm">
          <p className="mb-1 font-semibold text-ink">Legend</p>
          <ul className="space-y-0.5 text-muted">
            {(["live", "delayed", "last_known"] as const).map((f) => (
              <li key={f} className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full" style={{ background: freshnessMeta[f].color }} /> {freshnessMeta[f].label}
              </li>
            ))}
            <li className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full border-2 border-danger-500" /> Tracking problem
            </li>
          </ul>
        </div>
        {live.data && markers.length === 0 && rows.length > 0 && (
          <div className="pointer-events-none absolute inset-x-0 top-4 z-10 mx-auto w-fit rounded-full bg-white/95 px-4 py-2 text-xs text-muted shadow">
            No locations to show for this selection.
          </div>
        )}
      </div>
    </div>
  );
}

function FreshChip({ f, n, active, onClick }: { f: Freshness; n: number; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn("inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-medium", active ? "border-brand-500 bg-brand-50 text-brand-700" : "border-line text-muted hover:text-ink")}
    >
      <span className="size-2 rounded-full" style={{ background: freshnessMeta[f].color }} aria-hidden />
      {freshnessMeta[f].label} {n}
    </button>
  );
}

function Details({ row: r, now, onBack, onFocus }: { row: Row; now: number; onBack: () => void; onFocus: () => void }) {
  const { fmt, can } = useAuth();
  const bad = !!r.trackingState && BAD_TRACKING.includes(r.trackingState);
  const loc = r.location;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-2 border-b border-line px-3 py-3">
        <Button variant="ghost" size="icon-sm" onClick={onBack} aria-label="Back to list">
          <ArrowLeft />
        </Button>
        <Avatar name={r.name} src={r.photoUrl} size={36} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink">{r.name}</p>
          <p className="truncate text-xs text-muted">
            {r.code}
            {r.department ? ` · ${r.department}` : ""}
          </p>
        </div>
        {loc && r.eff !== "none" && (
          <Tooltip content="Centre on map">
            <Button variant="outline" size="icon-sm" onClick={onFocus} aria-label="Centre on map">
              <Crosshair />
            </Button>
          </Tooltip>
        )}
      </div>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        <div className="flex flex-wrap gap-1.5">
          <StatusBadge map={liveAttendanceState} value={r.attendanceState} />
          <Badge tone={freshnessMeta[r.eff].tone} dot>
            {freshnessMeta[r.eff].label}
          </Badge>
          {r.trackingState && <Badge tone={trackingMeta[r.trackingState].tone}>{trackingMeta[r.trackingState].label}</Badge>}
        </div>

        {r.eff !== "live" && loc && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            {r.eff === "delayed" ? "This is not a live position. " : "Last known position — not live. "}
            Recorded {ageLabel(loc.deviceTime, now)} ({fmt.shortDateTime(loc.deviceTime)}).
          </div>
        )}
        {!loc && <div className="rounded-lg border border-line bg-surface px-3 py-2 text-xs text-muted">No location has been received for this person yet.</div>}
        {bad && r.trackingState && (
          <div className="flex gap-2 rounded-lg border border-danger-100 bg-danger-50 px-3 py-2 text-xs text-danger-600">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <span>
              <b>{trackingMeta[r.trackingState].label}.</b> {trackingMeta[r.trackingState].reason}
            </span>
          </div>
        )}
        {r.outsideAssignedZones && (
          <div className="flex gap-2 rounded-lg border border-accent-100 bg-accent-50 px-3 py-2 text-xs text-amber-900">
            <MapPinOff className="mt-0.5 size-4 shrink-0" /> Outside all assigned zones.
          </div>
        )}

        {loc && (
          <dl className="grid grid-cols-2 gap-3">
            <Info icon={<Navigation />} label="Last update" value={ageLabel(loc.deviceTime, now)} sub={fmt.timeSec(loc.deviceTime)} />
            <Info icon={<Gauge />} label="Accuracy" value={loc.accuracy != null ? `± ${Math.round(loc.accuracy)} m` : "—"} />
            <Info icon={<BatteryMedium />} label="Battery" value={loc.battery != null ? `${Math.round(loc.battery)}%` : "—"} />
            <Info icon={<Wifi />} label="Network" value={loc.network ?? "—"} />
            <Info icon={<Navigation />} label="Speed" value={loc.speed != null ? `${(loc.speed * 3.6).toFixed(1)} km/h` : "—"} />
            <Info icon={<MapPin />} label="Zone" value={r.zone ? (r.zone.inside ? r.zone.name : `Outside ${r.zone.name}`) : "—"} />
          </dl>
        )}
        {loc?.address && <p className="text-xs text-muted">{loc.address}</p>}
        {loc && (
          <p className="text-[11px] text-muted">
            Received by server {fmt.timeSec(loc.receivedAt)} · {loc.lat.toFixed(5)}, {loc.lng.toFixed(5)}
          </p>
        )}

        <div className="flex flex-col gap-2 pt-2">
          {can("history.view") && (
            <Button asChild variant="outline">
              <Link href={`/history?employeeId=${r.employeeId}&date=${fmt.today()}`}>
                <History /> Today&apos;s route
              </Link>
            </Button>
          )}
          {can("employees.view") && (
            <Button asChild variant="ghost">
              <Link href={`/employees/${r.employeeId}`}>
                <UserRound /> Open profile
              </Link>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function Info({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div className="rounded-lg border border-line p-2.5">
      <dt className="flex items-center gap-1.5 text-[11px] font-medium text-muted [&_svg]:size-3.5">
        {icon}
        {label}
      </dt>
      <dd className="mt-1 truncate text-sm font-medium text-ink">{value}</dd>
      {sub && <dd className="text-[11px] text-muted">{sub}</dd>}
    </div>
  );
}
