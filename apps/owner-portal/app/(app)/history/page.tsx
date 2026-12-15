"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Download, Pause, Play, Route } from "lucide-react";
import { api, downloadFile, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { addDays, km, minutes } from "@/lib/format";
import { useEmployeeOptions } from "@/lib/queries";
import { refName, type HistoryResponse } from "@/lib/types";
import { cn, initials } from "@/lib/utils";
import { RequirePerm } from "@/components/shell/guard";
import { MapView, type MapMarker, type MapPolyline } from "@/components/map/map-view";
import { dotHtml, employeeMarkerHtml, pinHtml } from "@/components/map/markers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { toast } from "@/components/ui/toast";

export default function HistoryPage() {
  return (
    <RequirePerm perm="history.view" what="location history">
      <Suspense>
        <History />
      </Suspense>
    </RequirePerm>
  );
}

const SEG_COLORS = ["#1F5FAF", "#7c3aed", "#0891b2", "#c2410c", "#15803d"];
const SPEEDS = [1, 4, 16, 60];

function History() {
  const { fmt, can } = useAuth();
  const router = useRouter();
  const sp = useSearchParams();
  const employeeId = sp.get("employeeId") ?? "";
  const date = sp.get("date") ?? fmt.today();
  const emps = useEmployeeOptions();
  const setParams = (p: { employeeId?: string; date?: string }) => {
    const q = new URLSearchParams({ employeeId: p.employeeId ?? employeeId, date: p.date ?? date });
    if (!q.get("employeeId")) q.delete("employeeId");
    router.replace(`/history?${q}`, { scroll: false });
  };

  const q = useQuery({
    queryKey: ["history", employeeId, date],
    queryFn: () => api.get<HistoryResponse>("/locations/history", { employeeId, date }),
    enabled: !!employeeId,
  });
  const h = q.data;

  /* ---- playback ---- */
  const times = useMemo(() => (h?.points ?? []).map((p) => Date.parse(p.t)), [h]);
  const [cursor, setCursor] = useState<number | null>(null); // ms timestamp, null = show whole day
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(16);
  const raf = useRef<number | null>(null);
  useEffect(() => {
    setCursor(null);
    setPlaying(false);
  }, [employeeId, date]);
  useEffect(() => {
    if (!playing || times.length < 2) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      setCursor((c) => {
        const next = (c ?? times[0]) + dt * speed * 60; // speed = minutes of route per real second
        if (next >= times[times.length - 1]) {
          setPlaying(false);
          return times[times.length - 1];
        }
        return next;
      });
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [playing, speed, times]);

  const cursorIdx = useMemo(() => {
    if (cursor == null || !times.length) return null;
    let lo = 0;
    let hi = times.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (times[mid] <= cursor) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  }, [cursor, times]);

  /* ---- map layers ---- */
  const { polylines, markers, fitPoints } = useMemo(() => {
    const polylines: MapPolyline[] = [];
    const markers: MapMarker[] = [];
    if (!h) return { polylines, markers, fitPoints: [] };
    const cut = cursor ?? Infinity;
    h.segments.forEach((seg, i) => {
      const path = seg.filter((p) => Date.parse(p[2]) <= cut).map(([lat, lng]) => ({ lat, lng }));
      if (path.length > 1) polylines.push({ id: `seg-${i}`, path, color: SEG_COLORS[i % SEG_COLORS.length], weight: 4, opacity: 0.9 });
      if (cursor != null) {
        const full = seg.map(([lat, lng]) => ({ lat, lng }));
        if (full.length > 1) polylines.push({ id: `seg-ghost-${i}`, path: full, color: "#8a94a6", weight: 3, opacity: 0.35, dashed: true });
      }
    });
    h.stops.forEach((s, i) =>
      markers.push({ id: `stop-${i}`, position: s, html: pinHtml("#F2B705", "S"), title: `Stopped ${s.minutes} min · ${fmt.time(s.from)}–${fmt.time(s.to)}`, zIndex: 400 }),
    );
    h.zoneEvents.forEach((z) => {
      if (z.lat == null || z.lng == null) return;
      markers.push({ id: `ze-${z._id}`, position: { lat: z.lat, lng: z.lng }, html: dotHtml(z.type === "enter" ? "#1F5FAF" : "#F2B705", 12), title: `${z.type === "enter" ? "Entered" : "Left"} ${refName(z.zoneId)} at ${fmt.time(z.at)}`, zIndex: 300 });
    });
    if (h.start) markers.push({ id: "start", position: h.start, html: pinHtml("#16a34a", "A"), title: `Start ${fmt.time(h.start.t)}`, zIndex: 500 });
    if (h.end && h.points.length > 1) markers.push({ id: "end", position: h.end, html: pinHtml("#D7263D", "B"), title: `Last point ${fmt.time(h.end.t)}`, zIndex: 500 });
    if (cursorIdx != null && h.points[cursorIdx]) {
      const p = h.points[cursorIdx];
      markers.push({ id: "cursor", position: p, html: employeeMarkerHtml({ initials: initials(h.employee.name), color: "#1F5FAF", label: fmt.timeSec(p.t) }), zIndex: 1000 });
    }
    const fitPoints = h.points.length ? h.points.map((p) => ({ lat: p.lat, lng: p.lng })) : [];
    return { polylines, markers, fitPoints };
  }, [h, cursor, cursorIdx, fmt]);

  const circles = useMemo(() => (h?.zones ?? []).map((z) => ({ id: z._id, center: z.center, radius: z.radius, color: "#1F5FAF", fillOpacity: 0.06, dashed: true, label: z.name })), [h]);

  const [exporting, setExporting] = useState(false);
  const exportCsv = async () => {
    if (!h) return;
    setExporting(true);
    try {
      await downloadFile("/locations/history/export", { employeeId, date }, `route-${h.employee.code}-${date}.csv`);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setExporting(false);
    }
  };

  const att = h?.attendance[0];
  const breakMin = (h?.breaks ?? []).reduce((s, b) => s + (b.minutes ?? 0), 0);
  const gapMin = (h?.gaps ?? []).reduce((s, g) => s + g.minutes, 0);

  return (
    <>
      <PageHeader
        title="Location history"
        description="Routes are recorded only between check-in and check-out. Gaps are shown as breaks in the line, never filled in."
        actions={
          h &&
          can("reports.export") && (
            <Button variant="outline" onClick={exportCsv} loading={exporting} disabled={!h.points.length}>
              <Download /> Export CSV
            </Button>
          )
        }
      />
      <Card className="mb-4">
        <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Select aria-label="Employee" value={employeeId} onChange={(e) => setParams({ employeeId: e.target.value })} className="sm:w-72">
            <option value="">Choose an employee…</option>
            {(emps.data ?? []).map((e) => (
              <option key={e._id} value={e._id}>
                {e.name} ({e.code})
              </option>
            ))}
          </Select>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" aria-label="Previous day" onClick={() => setParams({ date: addDays(date, -1) })}>
              <ChevronLeft />
            </Button>
            <Input type="date" value={date} max={fmt.today()} onChange={(e) => e.target.value && setParams({ date: e.target.value })} aria-label="Date" className="w-44" />
            <Button variant="outline" size="icon" aria-label="Next day" disabled={date >= fmt.today()} onClick={() => setParams({ date: addDays(date, 1) })}>
              <ChevronRight />
            </Button>
          </div>
          {h && <span className="text-sm text-muted sm:ml-auto">{fmt.day(date, "EEEE, d LLLL yyyy")}</span>}
        </CardBody>
      </Card>

      {!employeeId ? (
        <Card>
          <EmptyState icon={<Route />} title="Pick an employee and a day" description="You'll see their route, stops, zone visits and any gaps in tracking." />
        </Card>
      ) : q.isError ? (
        <Card>
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        </Card>
      ) : q.isLoading || !h ? (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
          <Skeleton className="h-[520px]" />
          <Skeleton className="h-[520px]" />
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-4">
            <Card className="relative h-[460px] overflow-hidden">
              <MapView polylines={polylines} markers={markers} circles={circles} fit={fitPoints.length ? { key: `${employeeId}-${date}-${h.pointCount}`, points: fitPoints } : null} />
              {!h.points.length && (
                <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
                  <div className="rounded-xl bg-white/95 px-4 py-3 text-center text-sm shadow">
                    <p className="font-medium text-ink">No locations recorded this day</p>
                    <p className="text-xs text-muted">Either they didn&apos;t check in, or tracking was off.</p>
                  </div>
                </div>
              )}
            </Card>
            {h.points.length > 1 && (
              <Card>
                <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-2">
                    <Button
                      size="icon"
                      aria-label={playing ? "Pause" : "Play"}
                      onClick={() => {
                        if (!playing && (cursor == null || cursor >= times[times.length - 1])) setCursor(times[0]);
                        setPlaying(!playing);
                      }}
                    >
                      {playing ? <Pause /> : <Play />}
                    </Button>
                    <Select aria-label="Playback speed" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="w-32">
                      {SPEEDS.map((s) => (
                        <option key={s} value={s}>
                          {s} min/s
                        </option>
                      ))}
                    </Select>
                  </div>
                  <input
                    type="range"
                    min={times[0]}
                    max={times[times.length - 1]}
                    step={1000}
                    value={cursor ?? times[times.length - 1]}
                    onChange={(e) => {
                      setPlaying(false);
                      setCursor(Number(e.target.value));
                    }}
                    className="flex-1 cursor-pointer accent-brand-500"
                    aria-label="Route time"
                  />
                  <div className="flex items-center gap-2 text-sm tabular-nums">
                    <span className="w-20 text-right text-ink">{cursorIdx != null ? fmt.timeSec(h.points[cursorIdx].t) : "Whole day"}</span>
                    {cursor != null && (
                      <Button variant="ghost" size="sm" onClick={() => (setCursor(null), setPlaying(false))}>
                        Reset
                      </Button>
                    )}
                  </div>
                </CardBody>
                {cursorIdx != null && h.points[cursorIdx] && (
                  <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-line px-5 py-2 text-xs text-muted">
                    <span>Accuracy {h.points[cursorIdx].accuracy != null ? `±${Math.round(h.points[cursorIdx].accuracy!)} m` : "—"}</span>
                    <span>Speed {h.points[cursorIdx].speed != null ? `${(h.points[cursorIdx].speed! * 3.6).toFixed(1)} km/h` : "—"}</span>
                    <span>Battery {h.points[cursorIdx].battery != null ? `${h.points[cursorIdx].battery}%` : "—"}</span>
                    {h.points[cursorIdx].delayed && <Badge tone="warning">Uploaded late</Badge>}
                    {h.points[cursorIdx].isMock && <Badge tone="danger">Mock location</Badge>}
                  </div>
                )}
              </Card>
            )}
          </div>
          <div className="space-y-4">
            <Card>
              <CardHeader title={h.employee.name} description={h.employee.code} />
              <CardBody className="grid grid-cols-2 gap-4 text-sm">
                <Stat label="Check-in" value={fmt.time(att?.checkIn?.at)} />
                <Stat label="Check-out" value={att?.checkOut?.at ? fmt.time(att.checkOut.at) : att ? "Still in" : "—"} />
                <Stat label="Distance" value={km(h.distanceMeters)} />
                <Stat label="Worked" value={minutes(att?.workedMinutes)} />
                <Stat label="Points" value={`${h.pointCount}${h.downsampled ? " (thinned)" : ""}`} />
                <Stat label="Stops" value={String(h.stops.length)} />
                <Stat label="Breaks" value={minutes(breakMin)} />
                <Stat label="Tracking gaps" value={h.gaps.length ? `${h.gaps.length} · ${minutes(gapMin)}` : "None"} tone={h.gaps.length ? "warn" : undefined} />
              </CardBody>
            </Card>
            <Card className="max-h-[420px] overflow-y-auto">
              <CardHeader title="Timeline" />
              <Timeline h={h} />
            </Card>
          </div>
        </div>
      )}
    </>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "warn" }) {
  return (
    <div>
      <p className="text-xs text-muted">{label}</p>
      <p className={cn("font-medium tabular-nums text-ink", tone === "warn" && "text-amber-700")}>{value}</p>
    </div>
  );
}

function Timeline({ h }: { h: HistoryResponse }) {
  const { fmt } = useAuth();
  type Item = { at: string; text: string; color: string; sub?: string };
  const items: Item[] = [];
  for (const a of h.attendance) {
    if (a.checkIn?.at) items.push({ at: a.checkIn.at, text: "Checked in", color: "bg-emerald-500", sub: a.checkIn.zoneName ?? undefined });
    if (a.checkOut?.at) items.push({ at: a.checkOut.at, text: "Checked out", color: "bg-slate-500", sub: a.checkOut.zoneName ?? undefined });
  }
  for (const b of h.breaks) items.push({ at: b.startAt, text: `${b.type} break`, color: "bg-accent-500", sub: b.endAt ? `until ${fmt.time(b.endAt)} · ${b.minutes} min` : "ongoing" });
  for (const s of h.stops) items.push({ at: s.from, text: `Stopped ${s.minutes} min`, color: "bg-amber-400", sub: `until ${fmt.time(s.to)}` });
  for (const g of h.gaps) items.push({ at: g.from, text: `No data for ${minutes(g.minutes)}`, color: "bg-danger-500", sub: `until ${fmt.time(g.to)}` });
  for (const z of h.zoneEvents) items.push({ at: z.at, text: `${z.type === "enter" ? "Entered" : "Left"} ${refName(z.zoneId)}`, color: z.type === "enter" ? "bg-brand-500" : "bg-brand-300" });
  for (const i of h.interruptions) items.push({ at: i.at, text: "Tracking interrupted", color: "bg-danger-500", sub: i.reason?.replace(/_/g, " ") });
  items.sort((a, b) => a.at.localeCompare(b.at));
  if (!items.length) return <p className="px-5 pb-5 text-sm text-muted">Nothing recorded.</p>;
  return (
    <ol className="space-y-3 px-5 pb-5">
      {items.map((i, k) => (
        <li key={k} className="flex gap-3 text-sm">
          <span className="w-16 shrink-0 whitespace-nowrap pt-0.5 text-xs tabular-nums text-muted">{fmt.time(i.at)}</span>
          <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", i.color)} />
          <span className="min-w-0">
            <span className="block capitalize text-ink">{i.text}</span>
            {i.sub && <span className="block text-xs text-muted">{i.sub}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}
