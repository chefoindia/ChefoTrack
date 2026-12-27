"use client";

import { RequireTracking } from "@/components/tracking-off";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Download,
  LogIn,
  LogOut,
  MapPin,
  Maximize2,
  Pause,
  Play,
  Route,
  Search,
  Users,
  WifiOff,
} from "lucide-react";
import { api, downloadFile, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { addDays, km, minutes } from "@/lib/format";
import { attendanceStatus } from "@/lib/labels";
import { useEmployeeOptions } from "@/lib/queries";
import { refName, type Attendance, type Employee, type HistoryResponse, type Ref } from "@/lib/types";
import { cn, initials } from "@/lib/utils";
import { RequirePerm } from "@/components/shell/guard";
import { MapView, type LatLng, type MapMarker, type MapPolyline } from "@/components/map/map-view";
import { dotHtml, esc, personMarkerHtml, pinHtml, stopMarkerHtml } from "@/components/map/markers";
import { Avatar } from "@/components/ui/avatar";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, PageHeader } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { toast } from "@/components/ui/toast";

export default function HistoryPage() {
  return (
    <RequirePerm perm="history.view" what="location history">
      <RequireTracking>
        <Suspense>
          <History />
        </Suspense>
      </RequireTracking>
    </RequirePerm>
  );
}

const ROUTE_COLOR = "#1F5FAF";
const SPEEDS = [1, 4, 16, 60];

/* ---------- small geometry helpers ---------- */
const R = 6371000;
function meters(a: LatLng, b: LatLng) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}
/** Where the line on the map is at time `t`: between the two drawn points around it, so playback
    glides along the roads instead of jumping from one GPS fix to the next. */
function positionOnRoute(h: HistoryResponse, t: number): LatLng | null {
  for (const seg of h.segments) {
    if (!seg.length) continue;
    const first = Date.parse(seg[0][2]);
    const last = Date.parse(seg[seg.length - 1][2]);
    if (t < first || t > last) continue;
    let lo = 0;
    let hi = seg.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (Date.parse(seg[mid][2]) <= t) lo = mid;
      else hi = mid;
    }
    const a = seg[lo];
    const b = seg[hi];
    const ta = Date.parse(a[2]);
    const tb = Date.parse(b[2]);
    const f = tb > ta ? Math.min(1, Math.max(0, (t - ta) / (tb - ta))) : 0;
    return { lat: a[0] + (b[0] - a[0]) * f, lng: a[1] + (b[1] - a[1]) * f };
  }
  return null;
}

/** The spot on the drawn route nearest to a click, with the time they passed it. Every pass
    (they may have gone the same way twice) is returned, nearest first. */
function passesNear(h: HistoryResponse, p: LatLng, within: number): { pos: LatLng; t: number; d: number }[] {
  const kx = Math.cos((p.lat * Math.PI) / 180) * 111320;
  const ky = 110540;
  const hits: { pos: LatLng; t: number; d: number }[] = [];
  for (const seg of h.segments) {
    for (let i = 0; i < seg.length; i++) {
      const a = seg[i];
      const b = seg[Math.min(i + 1, seg.length - 1)];
      const ax = (a[1] - p.lng) * kx;
      const ay = (a[0] - p.lat) * ky;
      const bx = (b[1] - p.lng) * kx;
      const by = (b[0] - p.lat) * ky;
      const dx = bx - ax;
      const dy = by - ay;
      const len = dx * dx + dy * dy;
      const f = len > 0 ? Math.min(1, Math.max(0, -(ax * dx + ay * dy) / len)) : 0;
      const d = Math.hypot(ax + f * dx, ay + f * dy);
      if (d > within) continue;
      const ta = Date.parse(a[2]);
      const tb = Date.parse(b[2]);
      hits.push({ pos: { lat: a[0] + (b[0] - a[0]) * f, lng: a[1] + (b[1] - a[1]) * f }, t: ta + (tb - ta) * f, d });
    }
  }
  hits.sort((x, y) => x.d - y.d);
  // One entry per pass: drop hits within 5 minutes of a nearer one.
  const out: typeof hits = [];
  for (const x of hits) if (!out.some((o) => Math.abs(o.t - x.t) < 5 * 60000)) out.push(x);
  return out;
}

/** The info card that opens where the owner clicked on the route. */
function pickCardHtml(o: { time: string; others: string[]; address: string | null; loading: boolean; place: string | null; facts: string[] }) {
  const addr = o.address ? esc(o.address) : o.loading ? "Finding the address…" : "Address not available";
  return `<div style="position:absolute;left:0;bottom:10px;transform:translateX(-50%);width:260px;background:#fff;border-radius:12px;box-shadow:0 8px 24px rgba(15,27,51,.25);padding:10px 12px;font:12px/1.4 system-ui,sans-serif;color:#0f1b33;cursor:pointer">
    <div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><b style="font-size:14px">${esc(o.time)}</b><span style="color:#64748b;font-size:11px">✕ close</span></div>
    ${o.place ? `<div style="color:#1f5faf;font-weight:600;margin-top:2px">${esc(o.place)}</div>` : ""}
    <div style="margin-top:4px">📍 ${addr}</div>
    ${o.facts.length ? `<div style="margin-top:4px;color:#64748b">${o.facts.map(esc).join(" · ")}</div>` : ""}
    ${o.others.length ? `<div style="margin-top:4px;color:#64748b">Also here at ${o.others.map(esc).join(", ")}</div>` : ""}
    <div style="position:absolute;left:50%;bottom:-6px;width:12px;height:12px;background:#fff;transform:translateX(-50%) rotate(45deg)"></div>
  </div><div style="position:absolute;left:-6px;top:-6px;width:12px;height:12px;border-radius:50%;background:#1f5faf;border:2px solid #fff;box-shadow:0 0 0 2px #1f5faf"></div>`;
}

/** Name of the company place (zone) a spot is inside, if any. */
function placeAt(h: HistoryResponse, p: LatLng): string | null {
  let best: { name: string; d: number } | null = null;
  for (const z of h.zones) {
    const d = meters(p, z.center);
    if (d <= z.radius && (!best || d < best.d)) best = { name: z.name, d };
  }
  return best?.name ?? null;
}

/* ---------- the people list (who to look at, for the chosen day) ---------- */
type Person = {
  id: string;
  name: string;
  code: string;
  photoUrl?: string | null;
  department?: string | null;
  designation?: string | null;
  attendance: Attendance | null;
  status: string | null;
};
type DailyRow = { employee: Employee & { departmentId?: Ref | null }; attendance: Attendance | null; status: string };

function usePeople(date: string) {
  const { can } = useAuth();
  const withAttendance = can("attendance.view");
  const daily = useQuery({
    queryKey: ["attendance", "daily", date, ""],
    queryFn: () => api.get<{ date: string; rows: DailyRow[] }>("/attendance/daily", { date }),
    enabled: withAttendance,
    staleTime: 60_000,
  });
  const emps = useEmployeeOptions(!withAttendance);
  const people: Person[] = useMemo(() => {
    if (withAttendance)
      return (daily.data?.rows ?? []).map((r) => ({
        id: r.employee._id,
        name: r.employee.name,
        code: r.employee.code,
        photoUrl: r.employee.photoUrl,
        department: refName(r.employee.departmentId, "") || null,
        designation: refName(r.employee.designationId, "") || null,
        attendance: r.attendance,
        status: r.status,
      }));
    return (emps.data ?? []).map((e) => ({
      id: e._id,
      name: e.name,
      code: e.code,
      photoUrl: e.photoUrl,
      department: refName(e.departmentId, "") || null,
      designation: refName(e.designationId, "") || null,
      attendance: null,
      status: null,
    }));
  }, [withAttendance, daily.data, emps.data]);
  return { people, loading: withAttendance ? daily.isLoading : emps.isLoading, withAttendance };
}

function PeoplePanel({ date, selectedId, onSelect }: { date: string; selectedId: string; onSelect: (id: string) => void }) {
  const { fmt } = useAuth();
  const { people, loading, withAttendance } = usePeople(date);
  const [q, setQ] = useState("");
  const shown = people
    .filter((p) => !q || `${p.name} ${p.code} ${p.department ?? ""}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => Number(!!b.attendance?.checkIn?.at) - Number(!!a.attendance?.checkIn?.at) || a.name.localeCompare(b.name));
  const worked = shown.filter((p) => p.attendance?.checkIn?.at);
  const rest = shown.filter((p) => !p.attendance?.checkIn?.at);

  const row = (p: Person) => {
    const on = p.id === selectedId;
    const a = p.attendance;
    return (
      <li key={p.id}>
        <button
          type="button"
          onClick={() => onSelect(p.id)}
          aria-current={on ? "true" : undefined}
          className={cn(
            "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
            on ? "bg-brand-500 text-white shadow-sm" : "hover:bg-surface",
          )}
        >
          <Avatar name={p.name} src={p.photoUrl} size={36} className={cn(on && "ring-2 ring-white/70")} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{p.name}</span>
            <span className={cn("block truncate text-xs", on ? "text-white/80" : "text-muted")}>
              {p.code}
              {p.department ? ` · ${p.department}` : ""}
            </span>
          </span>
          {a?.checkIn?.at ? (
            <span className={cn("shrink-0 text-right text-[11px] leading-tight tabular-nums", on ? "text-white/90" : "text-muted")}>
              <span className="block">{fmt.time(a.checkIn.at)}</span>
              <span className="block">{a.checkOut?.at ? fmt.time(a.checkOut.at) : <span className={on ? "text-white" : "text-emerald-600"}>on duty</span>}</span>
            </span>
          ) : null}
        </button>
      </li>
    );
  };

  return (
    <Card className="flex flex-col overflow-hidden lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)]">
      <div className="border-b border-line p-3">
        <Input icon={<Search />} placeholder="Search name, ID or department" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search employee" />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {loading ? (
          <div className="space-y-2 p-1">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : !shown.length ? (
          <p className="p-4 text-center text-sm text-muted">No one matches.</p>
        ) : withAttendance ? (
          <>
            <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-muted">Worked this day · {worked.length}</p>
            {worked.length ? <ul className="space-y-0.5">{worked.map(row)}</ul> : <p className="px-3 pb-2 text-xs text-muted">No check-ins on this day.</p>}
            {rest.length > 0 && (
              <>
                <p className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wide text-muted">No check-in · {rest.length}</p>
                <ul className="space-y-0.5 opacity-75">{rest.map(row)}</ul>
              </>
            )}
          </>
        ) : (
          <ul className="space-y-0.5">{shown.map(row)}</ul>
        )}
      </div>
    </Card>
  );
}

/* ---------- the day's journey: one ordered list the map and the list share ---------- */
type Item = {
  key: string;
  at: string;
  to?: string;
  kind: "in" | "out" | "stop" | "move" | "break" | "gap" | "zone" | "alert";
  title: string;
  sub?: string;
  n?: number;
  pos?: LatLng | null;
  /** Street address where it happened — the part owners read first. */
  address?: string | null;
};

/** Where a check-in/out happened, in words. The fix carries the nearest place even when outside it. */
function fixPlace(f: Attendance["checkIn"]): string {
  if (!f?.zoneName) return "outside your places";
  if (f.insideZone === false) return `outside your places${f.zoneDistance != null ? ` · ${Math.round(f.zoneDistance)} m from ${f.zoneName}` : ""}`;
  return `at ${f.zoneName}`;
}
/** Same minute: check-in first, check-out last. */
const ORDER: Record<Item["kind"], number> = { in: 0, zone: 1, stop: 2, move: 3, break: 4, gap: 5, alert: 6, out: 9 };
const byTime = (a: Item, b: Item) => a.at.slice(0, 16).localeCompare(b.at.slice(0, 16)) || ORDER[a.kind] - ORDER[b.kind] || a.at.localeCompare(b.at);

function buildJourney(h: HistoryResponse, fmt: ReturnType<typeof useAuth>["fmt"]): Item[] {
  const items: Item[] = [];
  const pts = h.points;
  const timeOf = pts.map((p) => Date.parse(p.t));
  const distBetween = (from: number, to: number) => {
    let d = 0;
    for (let i = 1; i < pts.length; i++) if (timeOf[i - 1] >= from && timeOf[i] <= to) d += meters(pts[i - 1], pts[i]);
    return d;
  };

  for (const a of h.attendance) {
    if (a.checkIn?.at)
      items.push({
        key: `in-${a._id}`,
        at: a.checkIn.at,
        kind: "in",
        title: "Checked in",
        sub: `${fixPlace(a.checkIn)}${a.late ? ` · ${a.lateMinutes} min late` : ""}`,
        pos: a.checkIn.lat != null && a.checkIn.lng != null ? { lat: a.checkIn.lat, lng: a.checkIn.lng } : h.start,
        address: h.addresses?.fixes[a._id]?.in ?? a.checkIn.address ?? null,
      });
    if (a.checkOut?.at)
      items.push({
        key: `out-${a._id}`,
        at: a.checkOut.at,
        kind: "out",
        title: "Checked out",
        sub: fixPlace(a.checkOut),
        pos: a.checkOut.lat != null && a.checkOut.lng != null ? { lat: a.checkOut.lat, lng: a.checkOut.lng } : h.end,
        address: h.addresses?.fixes[a._id]?.out ?? a.checkOut.address ?? null,
      });
  }
  h.stops.forEach((s, i) => {
    const place = placeAt(h, s);
    items.push({ key: `stop-${i}`, at: s.from, to: s.to, kind: "stop", n: i + 1, title: place ? `Stopped at ${place}` : "Stopped", sub: `${fmt.time(s.from)} – ${fmt.time(s.to)} · ${minutes(s.minutes)}${place ? "" : " · not at one of your places"}`, pos: s, address: s.address });
  });
  for (const b of h.breaks) items.push({ key: `br-${b._id}`, at: b.startAt, to: b.endAt ?? undefined, kind: "break", title: `${b.type} break`, sub: b.endAt ? `until ${fmt.time(b.endAt)} · ${minutes(b.minutes)}` : "still on break" });
  for (const g of h.gaps)
    items.push({
      key: `gap-${g.from}`,
      at: g.from,
      to: g.to,
      kind: "gap",
      title: `No location for ${minutes(g.minutes)}`,
      sub: `${fmt.time(g.from)} – ${fmt.time(g.to)} · phone off, no GPS or no network`,
      address: g.fromAddress || g.toAddress ? `Last seen at ${g.fromAddress ?? "—"}${g.toAddress && g.toAddress !== g.fromAddress ? ` · back at ${g.toAddress}` : ""}` : null,
    });
  for (const z of h.zoneEvents)
    items.push({ key: `ze-${z._id}`, at: z.at, kind: "zone", title: `${z.type === "enter" ? "Reached" : "Left"} ${refName(z.zoneId)}`, pos: z.lat != null && z.lng != null ? { lat: z.lat, lng: z.lng } : null, address: h.addresses?.zoneEvents[z._id] ?? null });
  for (const it of h.interruptions) items.push({ key: `int-${it.at}`, at: it.at, kind: "alert", title: "Tracking stopped", sub: it.reason ? it.reason.replace(/_/g, " ") : undefined });
  items.sort(byTime);

  // Between two places, say how far they travelled.
  const anchors = items.filter((i) => i.kind === "in" || i.kind === "stop" || i.kind === "out");
  for (let k = 0; k < anchors.length - 1; k++) {
    const from = Date.parse(anchors[k].to ?? anchors[k].at);
    const to = Date.parse(anchors[k + 1].at);
    if (to <= from) continue;
    const d = distBetween(from, to);
    if (d < 150) continue;
    items.push({ key: `mv-${k}`, at: new Date(from + 1).toISOString(), to: anchors[k + 1].at, kind: "move", title: `Travelled ${km(d)}`, sub: `${minutes(Math.round((to - from) / 60000))} on the move` });
  }
  items.sort(byTime);
  return items;
}

const KIND: Record<Item["kind"], { icon: React.ReactNode; cls: string }> = {
  in: { icon: <LogIn className="size-3.5" />, cls: "bg-emerald-500 text-white" },
  out: { icon: <LogOut className="size-3.5" />, cls: "bg-slate-600 text-white" },
  stop: { icon: null, cls: "bg-accent-500 text-ink" },
  move: { icon: <Route className="size-3.5" />, cls: "bg-brand-50 text-brand-600 ring-1 ring-brand-100" },
  break: { icon: <Coffee className="size-3.5" />, cls: "bg-accent-100 text-amber-800" },
  gap: { icon: <WifiOff className="size-3.5" />, cls: "bg-danger-50 text-danger-600 ring-1 ring-danger-100" },
  zone: { icon: <MapPin className="size-3.5" />, cls: "bg-brand-500 text-white" },
  alert: { icon: <AlertTriangle className="size-3.5" />, cls: "bg-danger-500 text-white" },
};

/* ---------- page ---------- */
function History() {
  const { fmt, can } = useAuth();
  const router = useRouter();
  const sp = useSearchParams();
  const employeeId = sp.get("employeeId") ?? "";
  const date = sp.get("date") ?? fmt.today();
  const setParams = (p: { employeeId?: string; date?: string }) => {
    const q = new URLSearchParams({ employeeId: p.employeeId ?? employeeId, date: p.date ?? date });
    if (!q.get("employeeId")) q.delete("employeeId");
    router.replace(`/history?${q}`, { scroll: false });
  };
  const { people } = usePeople(date);
  const person = people.find((p) => p.id === employeeId) ?? null;

  const q = useQuery({
    queryKey: ["history", employeeId, date],
    queryFn: () => api.get<HistoryResponse>("/locations/history", { employeeId, date }),
    enabled: !!employeeId,
  });
  const h = q.data;

  /* ---- playback ---- */
  const times = useMemo(() => (h?.points ?? []).map((p) => Date.parse(p.t)), [h]);
  const [cursor, setCursor] = useState<number | null>(null); // ms timestamp, null = whole day
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(16);
  const [selected, setSelected] = useState<string | null>(null);
  const [focus, setFocus] = useState<{ key: string; position: LatLng; zoom?: number } | null>(null);
  const raf = useRef<number | null>(null);
  /* A chosen window of the day ("from 2:00 PM to 3:30 PM"), like picking a stretch of CCTV footage. */
  const [range, setRange] = useState<{ from: string; to: string } | null>(null);
  /** A spot the owner clicked on the route: the recorded fix nearest to it, and every visit there. */
  const [pick, setPick] = useState<{ pos: LatLng; t: number; others: number[] } | null>(null);
  useEffect(() => {
    setCursor(null);
    setPlaying(false);
    setSelected(null);
    setFocus(null);
    setRange(null);
    setPick(null);
  }, [employeeId, date]);
  const win = useMemo(() => {
    const first = times[0] ?? 0;
    const last = times[times.length - 1] ?? 0;
    if (!range || !times.length) return { lo: first, hi: last, on: false };
    const lo = Date.parse(fmt.instant(date, range.from));
    let hi = Date.parse(fmt.instant(date, range.to));
    if (hi <= lo) hi += 86_400_000; // "10 PM to 2 AM" runs past midnight
    return { lo: Math.max(lo, first), hi: Math.min(hi, last), on: true };
  }, [range, times, date, fmt]);
  useEffect(() => {
    if (!playing || times.length < 2) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      setCursor((c) => {
        const next = (c ?? win.lo) + dt * speed * 60; // speed = minutes of route per real second
        if (next >= win.hi) {
          setPlaying(false);
          return win.hi;
        }
        return next;
      });
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [playing, speed, times, win]);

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

  const journey = useMemo(() => (h ? buildJourney(h, fmt) : []), [h, fmt]);
  // While playing (or scrubbing), the list follows the time on the slider.
  const activeKey = useMemo(() => {
    if (cursor == null) return selected;
    let k: string | null = null;
    for (const i of journey) if (Date.parse(i.at) <= cursor) k = i.key;
    return k;
  }, [cursor, journey, selected]);

  const choose = (item: Item) => {
    setSelected(item.key);
    setPlaying(false);
    const t = Date.parse(item.at);
    if (times.length) setCursor(Math.min(Math.max(t, times[0]), times[times.length - 1]));
    if (item.pos) setFocus({ key: `${item.key}-${Date.now()}`, position: item.pos, zoom: 17 });
  };

  /* ---- map layers ---- */
  const att = h?.attendance[h.attendance.length - 1];
  const { polylines, markers, fitPoints } = useMemo(() => {
    const polylines: MapPolyline[] = [];
    const markers: MapMarker[] = [];
    if (!h) return { polylines, markers, fitPoints: [] as LatLng[] };
    const cut = Math.min(cursor ?? Infinity, win.on ? win.hi : Infinity);
    const from = win.on ? win.lo : -Infinity;
    h.segments.forEach((seg, i) => {
      if (cursor != null || win.on) {
        const full = seg.map(([lat, lng]) => ({ lat, lng }));
        if (full.length > 1) polylines.push({ id: `seg-ghost-${i}`, path: full, color: "#8a94a6", weight: 4, opacity: 0.45 });
      }
      const path = seg.filter((p) => Date.parse(p[2]) >= from && Date.parse(p[2]) <= cut).map(([lat, lng]) => ({ lat, lng }));
      if (path.length > 1) polylines.push({ id: `seg-${i}`, path, color: ROUTE_COLOR, weight: 5, opacity: 0.95 });
    });
    // gaps: a dashed red line from where tracking stopped to where it came back
    for (let i = 0; i < h.segments.length - 1; i++) {
      const a = h.segments[i][h.segments[i].length - 1];
      const b = h.segments[i + 1][0];
      if (a && b) polylines.push({ id: `gap-${i}`, path: [{ lat: a[0], lng: a[1] }, { lat: b[0], lng: b[1] }], color: "#D7263D", weight: 3, opacity: 0.8, dashed: true });
    }

    const stopItems = journey.filter((i) => i.kind === "stop");
    stopItems.forEach((it) => {
      const s = h.stops[(it.n ?? 1) - 1];
      const place = placeAt(h, s);
      const active = activeKey === it.key;
      markers.push({
        id: it.key,
        position: s,
        // When selected, the person's own tag (which stands on this spot) carries the details.
        html: stopMarkerHtml({ n: it.n!, tag: active ? null : minutes(s.minutes), sub: active ? null : place, active }),
        title: `Stop ${it.n}: ${place ?? "not at one of your places"} · ${fmt.time(s.from)}–${fmt.time(s.to)} (${minutes(s.minutes)})`,
        zIndex: active ? 900 : 400 + (it.n ?? 0),
        onClick: () => choose(it),
      });
    });
    h.zoneEvents.forEach((z) => {
      if (z.lat == null || z.lng == null) return;
      markers.push({ id: `ze-${z._id}`, position: { lat: z.lat, lng: z.lng }, html: dotHtml(z.type === "enter" ? "#1F5FAF" : "#84abe2", 11), title: `${z.type === "enter" ? "Reached" : "Left"} ${refName(z.zoneId)} at ${fmt.time(z.at)}`, zIndex: 300 });
    });
    if (h.start) markers.push({ id: "start", position: h.start, html: pinHtml("#16a34a", "IN"), title: `Checked in / first location · ${fmt.time(h.start.t)}`, zIndex: 500 });
    if (h.end && h.points.length > 1 && att?.checkOut?.at && cursor == null)
      markers.push({ id: "end", position: h.end, html: pinHtml("#475569", "OUT"), title: `Checked out · ${fmt.time(att.checkOut.at)}`, zIndex: 500 });

    // The person: a name-tagged pin, at the slider time or (whole day) at their last location.
    const fix = cursorIdx != null ? h.points[cursorIdx] : att?.checkOut?.at ? null : h.end;
    const onRoad = cursor != null ? positionOnRoute(h, cursor) : null;
    const here = fix && onRoad ? { ...fix, lat: onRoad.lat, lng: onRoad.lng } : fix;
    if (here) {
      const name = h.employee.name;
      const status = cursorIdx != null ? fmt.timeSec(cursor != null ? new Date(cursor) : here.t) : `Last seen ${fmt.time(here.t)}`;
      const t = Date.parse(here.t);
      const atStop = h.stops.findIndex((s) => Date.parse(s.from) <= t && t <= Date.parse(s.to));
      const speedKmh = here.speed != null && here.speed > 0.5 ? `${Math.round(here.speed * 3.6)} km/h` : null;
      const detail = atStop >= 0 ? `stop ${atStop + 1} · ${minutes(h.stops[atStop].minutes)}` : speedKmh;
      markers.push({
        id: "person",
        position: here,
        html: personMarkerHtml({ name, initials: initials(name), photoUrl: h.employee.photoUrl, color: ROUTE_COLOR, status, detail, live: false, selected: true }),
        title: `${name} (${h.employee.code}) · ${fmt.timeSec(here.t)}`,
        zIndex: 1000,
      });
    }
    const inWin = win.on ? h.points.filter((p) => Date.parse(p.t) >= win.lo && Date.parse(p.t) <= win.hi) : h.points;
    const fitPoints = (inWin.length ? inWin : h.points).map((p) => ({ lat: p.lat, lng: p.lng }));
    return { polylines, markers, fitPoints };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [h, cursor, cursorIdx, fmt, journey, activeKey, att, win]);

  /* Street address at the slider time (asked for once playback pauses, cached on the server). */
  const herePt = cursorIdx != null && h ? h.points[cursorIdx] : null;
  const hereKey = herePt ? `${herePt.lat.toFixed(4)},${herePt.lng.toFixed(4)}` : null;
  const hereAddr = useQuery({
    queryKey: ["address", hereKey],
    queryFn: () => api.get<{ address: string | null }>("/locations/address", { lat: herePt!.lat, lng: herePt!.lng }),
    enabled: !!hereKey && !playing,
    staleTime: Infinity,
  });
  useEffect(() => {
    if (!playing) return;
    setPick(null);
    // The owner presses play below the map: bring the map fully into view to watch.
    const el = document.getElementById("history-map");
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.top < 64 || r.bottom > window.innerHeight) window.scrollBy({ top: r.top - 72, behavior: "smooth" });
  }, [playing]);

  /* The map follows the person while the slider is in use (playing or scrubbing). */
  const follow = useMemo(() => {
    if (!h || cursor == null || cursorIdx == null) return null;
    return positionOnRoute(h, cursor) ?? { lat: h.points[cursorIdx].lat, lng: h.points[cursorIdx].lng };
  }, [h, cursor, cursorIdx]);

  /* Click anywhere on the route: when were they there, and what is the address. */
  const pickKey = pick ? `${pick.pos.lat.toFixed(4)},${pick.pos.lng.toFixed(4)}` : null;
  const pickAddr = useQuery({
    queryKey: ["address", pickKey],
    queryFn: () => api.get<{ address: string | null }>("/locations/address", { lat: pick!.pos.lat, lng: pick!.pos.lng }),
    enabled: !!pickKey,
    staleTime: Infinity,
  });
  const onMapClick = (p: LatLng) => {
    if (!h?.segments.length) return;
    // Zoomed out, a finger-width on screen covers more ground: allow 2% of the day's extent.
    const lats = h.points.map((q) => q.lat);
    const lngs = h.points.map((q) => q.lng);
    const extent = meters({ lat: Math.min(...lats), lng: Math.min(...lngs) }, { lat: Math.max(...lats), lng: Math.max(...lngs) });
    const passes = passesNear(h, p, Math.max(120, extent * 0.025));
    if (!passes.length) {
      setPick(null);
      return;
    }
    const [first, ...rest] = passes;
    setPlaying(false);
    setPick({ pos: first.pos, t: first.t, others: rest.map((x) => x.t).sort((x, y) => x - y) });
    setCursor(first.t);
    // Bring the spot to the middle (street level) so the card above it is fully on screen.
    setFocus({ key: `pick-${first.t}`, position: first.pos, zoom: 17 });
  };
  const pickMarker: MapMarker | null = (() => {
    if (!pick || !h) return null;
    const t = pick.t;
    // The recorded fix closest in time, for GPS accuracy / battery / late upload.
    let fix: (typeof h.points)[number] | null = null;
    for (const q of h.points) if (!fix || Math.abs(Date.parse(q.t) - t) < Math.abs(Date.parse(fix.t) - t)) fix = q;
    const near = fix && Math.abs(Date.parse(fix.t) - t) <= 3 * 60000 ? fix : null;
    const stopI = h.stops.findIndex((x) => Date.parse(x.from) <= t && t <= Date.parse(x.to));
    const stop = stopI >= 0 ? h.stops[stopI] : null;
    const facts = [
      stop ? `Stop ${stopI + 1}: ${fmt.time(stop.from)} – ${fmt.time(stop.to)} (${minutes(stop.minutes)})` : near?.speed != null && near.speed > 0.5 ? `Moving · ${Math.round(near.speed * 3.6)} km/h` : "On the move",
      near?.accuracy != null ? `GPS ±${Math.round(near.accuracy)} m` : null,
      near?.battery != null ? `Battery ${near.battery}%` : null,
      near?.delayed ? "Sent late (no network)" : null,
    ].filter((x): x is string => !!x);
    return {
      id: "pick",
      position: pick.pos,
      html: pickCardHtml({
        time: fmt.timeSec(new Date(t)),
        place: placeAt(h, pick.pos),
        address: pickAddr.data?.address ?? null,
        loading: pickAddr.isLoading,
        facts,
        others: pick.others.map((x) => fmt.time(new Date(x))),
      }),
      title: "Close",
      zIndex: 2000,
      onClick: () => setPick(null),
    };
  })();

  /* The chosen window in numbers: distance and where it began and ended. */
  const winStats = useMemo(() => {
    if (!h || !win.on) return null;
    const pts = h.points.filter((p) => Date.parse(p.t) >= win.lo && Date.parse(p.t) <= win.hi);
    let d = 0;
    for (let i = 1; i < pts.length; i++) d += meters(pts[i - 1], pts[i]);
    const stopsIn = h.stops.filter((x) => Date.parse(x.to) >= win.lo && Date.parse(x.from) <= win.hi);
    return { points: pts.length, distance: d, stops: stopsIn.length, first: pts[0] ?? null, last: pts[pts.length - 1] ?? null };
  }, [h, win]);
  const winFirstKey = winStats?.first ? `${winStats.first.lat.toFixed(4)},${winStats.first.lng.toFixed(4)}` : null;
  const winLastKey = winStats?.last ? `${winStats.last.lat.toFixed(4)},${winStats.last.lng.toFixed(4)}` : null;
  const winFirstAddr = useQuery({ queryKey: ["address", winFirstKey], queryFn: () => api.get<{ address: string | null }>("/locations/address", { lat: winStats!.first!.lat, lng: winStats!.first!.lng }), enabled: !!winFirstKey, staleTime: Infinity });
  const winLastAddr = useQuery({ queryKey: ["address", winLastKey], queryFn: () => api.get<{ address: string | null }>("/locations/address", { lat: winStats!.last!.lat, lng: winStats!.last!.lng }), enabled: !!winLastKey, staleTime: Infinity });

  const circles = useMemo(() => (h?.zones ?? []).map((z) => ({ id: z._id, center: z.center, radius: z.radius, color: "#1F5FAF", fillOpacity: 0.07, dashed: true, label: z.name })), [h]);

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

  const breakMin = (h?.breaks ?? []).reduce((s, b) => s + (b.minutes ?? 0), 0);
  // An open day has no worked total yet: count from check-in to now, less breaks.
  const workedNow =
    att && !att.checkOut?.at && att.checkIn?.at && !att.workedMinutes
      ? `${minutes(Math.max(0, Math.round((Date.now() - Date.parse(att.checkIn.at)) / 60000) - breakMin))} so far`
      : minutes(att?.workedMinutes);
  const gapMin = (h?.gaps ?? []).reduce((s, g) => s + g.minutes, 0);
  const stopMin = (h?.stops ?? []).reduce((s, x) => s + x.minutes, 0);
  const listRef = useRef<HTMLOListElement>(null);
  useEffect(() => {
    if (!activeKey) return;
    // Scroll only the list itself: scrollIntoView would also scroll the page and push the map
    // (which the owner is watching during playback) off screen.
    const item = listRef.current?.querySelector<HTMLElement>(`[data-key="${CSS.escape(activeKey)}"]`);
    let box: HTMLElement | null = listRef.current;
    while (box && !/(auto|scroll)/.test(getComputedStyle(box).overflowY)) box = box.parentElement;
    if (!item || !box || box === document.scrollingElement || box === document.body) return;
    const top = item.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
    const bottom = top + item.offsetHeight;
    if (top < box.scrollTop) box.scrollTo({ top: top - 8, behavior: "smooth" });
    else if (bottom > box.scrollTop + box.clientHeight) box.scrollTo({ top: bottom - box.clientHeight + 8, behavior: "smooth" });
  }, [activeKey]);

  const dayNav = (
    <div className="flex items-center gap-1">
      <Button variant="outline" size="icon" aria-label="Previous day" onClick={() => setParams({ date: addDays(date, -1) })}>
        <ChevronLeft />
      </Button>
      <Input type="date" value={date} max={fmt.today()} onChange={(e) => e.target.value && setParams({ date: e.target.value })} aria-label="Date" className="w-44" />
      <Button variant="outline" size="icon" aria-label="Next day" disabled={date >= fmt.today()} onClick={() => setParams({ date: addDays(date, 1) })}>
        <ChevronRight />
      </Button>
    </div>
  );

  return (
    <>
      <PageHeader
        title="Location history"
        description="Pick a person and a day to see where they went, where they stopped and for how long. Only check-in to check-out is recorded."
        actions={
          <div className="flex items-center gap-2">
            {dayNav}
            {h && can("reports.export") && (
              <Button variant="outline" onClick={exportCsv} loading={exporting} disabled={!h.points.length}>
                <Download /> CSV
              </Button>
            )}
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[290px_minmax(0,1fr)]">
        <PeoplePanel date={date} selectedId={employeeId} onSelect={(id) => setParams({ employeeId: id })} />

        <div className="min-w-0 space-y-4">
          {!employeeId ? (
            <Card>
              <EmptyState icon={<Users />} title="Choose a person on the left" description={`You'll see ${fmt.day(date, "d LLLL")}'s route on the map, every stop with how long they stayed, and the distance travelled.`} />
            </Card>
          ) : q.isError ? (
            <Card>
              <ErrorState error={q.error} onRetry={() => q.refetch()} />
            </Card>
          ) : q.isLoading || !h ? (
            <>
              <Skeleton className="h-[92px]" />
              <Skeleton className="h-[540px]" />
            </>
          ) : (
            <>
              {/* who, and the day in numbers */}
              <Card>
                <CardBody className="flex flex-col gap-4 xl:flex-row xl:items-center">
                  <div className="flex min-w-0 items-center gap-3 xl:w-72">
                    <Avatar name={h.employee.name} src={h.employee.photoUrl} size={52} className="ring-2 ring-brand-100" />
                    <div className="min-w-0">
                      <p className="truncate text-lg font-semibold text-ink">{h.employee.name}</p>
                      <p className="truncate text-sm text-muted">
                        {h.employee.code}
                        {person?.designation ? ` · ${person.designation}` : ""}
                        {person?.department ? ` · ${person.department}` : ""}
                      </p>
                      <div className="mt-1 flex items-center gap-1.5">
                        <span className="text-xs text-muted">{fmt.day(date, "EEE, d LLL yyyy")}</span>
                        {person?.status && <StatusBadge map={attendanceStatus} value={person.status} />}
                      </div>
                    </div>
                  </div>
                  <div className="grid flex-1 grid-cols-2 gap-x-5 gap-y-3 sm:grid-cols-3 2xl:grid-cols-6">
                    <Stat label="Checked in" value={fmt.time(att?.checkIn?.at)} />
                    <Stat label="Checked out" value={att?.checkOut?.at ? fmt.time(att.checkOut.at) : att ? "On duty" : "—"} tone={att && !att.checkOut?.at ? "good" : undefined} />
                    <Stat label="Worked" value={workedNow} />
                    <Stat label="Travelled" value={km(h.distanceMeters)} big />
                    <Stat label="Stops" value={h.stops.length ? `${h.stops.length} · ${minutes(stopMin)}` : "None"} />
                    <Stat label="No location" value={h.gaps.length ? minutes(gapMin) : "None"} tone={h.gaps.length ? "warn" : undefined} />
                  </div>
                </CardBody>
              </Card>

              <div className="grid gap-4 2xl:grid-cols-[minmax(0,1fr)_360px]">
                <div className="space-y-4">
                  <Card id="history-map" className="relative h-[540px] overflow-hidden">
                    <MapView polylines={polylines} markers={pickMarker ? [...markers, pickMarker] : markers} circles={circles} focus={focus} follow={pick ? null : follow} onMapClick={onMapClick} fit={fitPoints.length ? { key: `${employeeId}-${date}-${h.pointCount}`, points: fitPoints } : null} />
                    {h.points.length > 0 && (
                      <>
                        <div className="pointer-events-none absolute bottom-3 left-3 z-10 flex flex-wrap gap-x-3 gap-y-1 rounded-lg bg-white/95 px-3 py-2 text-[11px] font-medium text-ink shadow">
                          <Legend swatch={<span className="grid size-4 place-items-center rounded-full bg-emerald-600 text-[7px] font-bold text-white">IN</span>} label="Check-in" />
                          <Legend swatch={<span className="grid size-4 place-items-center rounded-full bg-accent-500 text-[9px] font-extrabold">1</span>} label="Stop, in order" />
                          <Legend swatch={<span className="h-1 w-5 rounded bg-brand-500" />} label={h.snapped ? "Route (on the roads)" : "Route"} />
                          {h.gaps.length > 0 && <Legend swatch={<span className="h-0 w-5 border-t-2 border-dashed border-danger-500" />} label="No location" />}
                          {h.zones.length > 0 && <Legend swatch={<span className="size-3.5 rounded-full border border-dashed border-brand-500 bg-brand-50" />} label="Your places" />}
                        </div>
                        {!pick && <div className="pointer-events-none absolute left-3 top-14 z-10 rounded-lg bg-white/95 px-2.5 py-1.5 text-[11px] font-medium text-ink shadow">
                          Click anywhere on the route to see when they were there and the address
                        </div>}
                      </>
                    )}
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
                      <CardBody className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                        <div className="flex items-center gap-2">
                          <Button
                            size="icon"
                            aria-label={playing ? "Pause" : "Play the day"}
                            onClick={() => {
                              if (!playing && (cursor == null || cursor >= win.hi || cursor < win.lo)) setCursor(win.lo);
                              setPlaying(!playing);
                            }}
                          >
                            {playing ? <Pause /> : <Play />}
                          </Button>
                          <Select aria-label="Playback speed" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="w-44">
                            {SPEEDS.map((s) => (
                              <option key={s} value={s}>
                                {s === 1 ? "1 min" : `${s} min`} per second
                              </option>
                            ))}
                          </Select>
                        </div>
                        <div className="flex min-w-[220px] flex-1 items-center gap-2 whitespace-nowrap text-xs tabular-nums text-muted">
                          <span>{fmt.time(new Date(win.lo))}</span>
                          <input
                            type="range"
                            min={win.lo}
                            max={win.hi}
                            step={1000}
                            value={Math.min(Math.max(cursor ?? win.hi, win.lo), win.hi)}
                            onChange={(e) => {
                              setPlaying(false);
                              setCursor(Number(e.target.value));
                            }}
                            className="flex-1 cursor-pointer accent-brand-500"
                            aria-label="Time of day"
                          />
                          <span>{fmt.time(new Date(win.hi))}</span>
                        </div>
                        <div className="flex items-center gap-1 whitespace-nowrap text-sm tabular-nums">
                          <span className="min-w-24 text-right font-semibold text-ink">{cursorIdx != null ? fmt.timeSec(h.points[cursorIdx].t) : win.on ? "Chosen time" : "Whole day"}</span>
                          {(cursor != null || win.on) && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setCursor(null);
                                setPlaying(false);
                                setSelected(null);
                                setFocus(null);
                                setRange(null);
                              }}
                            >
                              <Maximize2 /> Whole day
                            </Button>
                          )}
                        </div>
                      </CardBody>
                      {/* playback of a chosen time window, like CCTV footage */}
                      <div className="flex flex-wrap items-end gap-3 border-t border-line bg-surface/60 px-5 py-3">
                        <div className="mr-1">
                          <p className="text-sm font-semibold text-ink">Watch a time range</p>
                          <p className="text-xs text-muted">Pick from when to when, then press play.</p>
                        </div>
                        <label className="flex flex-col gap-1 text-xs font-medium text-muted">
                          From
                          <Input
                            type="time"
                            className="w-32"
                            value={range?.from ?? fmt.hhmm(h.points[0].t)}
                            onChange={(e) => {
                              const v = e.target.value;
                              if (!v) return;
                              setPlaying(false);
                              setCursor(null);
                              setRange((r) => ({ from: v, to: r?.to ?? fmt.hhmm(h.points[h.points.length - 1].t) }));
                            }}
                            aria-label="From time"
                          />
                        </label>
                        <label className="flex flex-col gap-1 text-xs font-medium text-muted">
                          To
                          <Input
                            type="time"
                            className="w-32"
                            value={range?.to ?? fmt.hhmm(h.points[h.points.length - 1].t)}
                            onChange={(e) => {
                              const v = e.target.value;
                              if (!v) return;
                              setPlaying(false);
                              setCursor(null);
                              setRange((r) => ({ from: r?.from ?? fmt.hhmm(h.points[0].t), to: v }));
                            }}
                            aria-label="To time"
                          />
                        </label>
                        <Button
                          disabled={!win.on || (winStats?.points ?? 0) < 2}
                          onClick={() => {
                            setCursor(win.lo);
                            setPlaying(true);
                          }}
                        >
                          <Play /> Play this time
                        </Button>
                        {win.on && (
                          <Button variant="ghost" onClick={() => { setRange(null); setCursor(null); setPlaying(false); }}>
                            Clear
                          </Button>
                        )}
                        {winStats && (
                          <div className="basis-full text-xs text-muted">
                            {winStats.points < 2 ? (
                              <span className="text-danger-600">No locations were recorded between these times.</span>
                            ) : (
                              <div className="space-y-1">
                                <p>
                                  <b className="text-ink">{km(winStats.distance)}</b> travelled · {winStats.stops} {winStats.stops === 1 ? "stop" : "stops"} · {fmt.time(winStats.first!.t)} – {fmt.time(winStats.last!.t)}
                                </p>
                                <p className="flex items-start gap-1 text-ink/85">
                                  <MapPin className="mt-[2px] size-3.5 shrink-0 text-emerald-600" />
                                  <span>
                                    <span className="text-muted">At {fmt.time(winStats.first!.t)}:</span> {winFirstAddr.data?.address ?? (winFirstAddr.isLoading ? "finding the address…" : "address not available")}
                                  </span>
                                </p>
                                <p className="flex items-start gap-1 text-ink/85">
                                  <MapPin className="mt-[2px] size-3.5 shrink-0 text-slate-600" />
                                  <span>
                                    <span className="text-muted">At {fmt.time(winStats.last!.t)}:</span> {winLastAddr.data?.address ?? (winLastAddr.isLoading ? "finding the address…" : "address not available")}
                                  </span>
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      {cursorIdx != null && h.points[cursorIdx] && (
                        <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-line px-5 py-2 text-xs text-muted">
                          <span className="basis-full">
                            Where at {fmt.time(h.points[cursorIdx].t)}:{" "}
                            <b className="font-medium text-ink">
                              {[placeAt(h, h.points[cursorIdx]), hereAddr.data?.address].filter(Boolean).join(" · ") || (playing ? "playing…" : hereAddr.isLoading ? "finding the address…" : "not at one of your places")}
                            </b>
                          </span>
                          <span>Speed {h.points[cursorIdx].speed != null ? `${(h.points[cursorIdx].speed! * 3.6).toFixed(0)} km/h` : "—"}</span>
                          <span>GPS accuracy {h.points[cursorIdx].accuracy != null ? `±${Math.round(h.points[cursorIdx].accuracy!)} m` : "—"}</span>
                          <span>Battery {h.points[cursorIdx].battery != null ? `${h.points[cursorIdx].battery}%` : "—"}</span>
                          {h.points[cursorIdx].delayed && <Badge tone="warning">Sent late (no network)</Badge>}
                          {h.points[cursorIdx].isMock && <Badge tone="danger">Fake GPS app</Badge>}
                        </div>
                      )}
                    </Card>
                  )}
                </div>

                {/* the day, in order */}
                <Card className="flex flex-col 2xl:h-[640px]">
                  <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
                    <div>
                      <p className="font-semibold text-ink">The day, step by step</p>
                      <p className="text-xs text-muted">Tap a step to see it on the map</p>
                    </div>
                    {h.downsampled && <Badge tone="neutral">thinned</Badge>}
                  </div>
                  {!journey.length ? (
                    <p className="px-5 py-6 text-sm text-muted">Nothing recorded on this day.</p>
                  ) : (
                    <ol ref={listRef} className="min-h-0 flex-1 overflow-y-auto px-3 py-3 max-2xl:max-h-[520px]">
                      {journey.map((it, idx) => {
                        const on = activeKey === it.key;
                        const k = KIND[it.kind];
                        const clickable = !!it.pos || it.kind === "move" || it.kind === "gap" || it.kind === "break";
                        return (
                          <li key={it.key} data-key={it.key} className="relative">
                            {idx < journey.length - 1 && <span aria-hidden className="absolute bottom-[-6px] left-[76px] top-8 w-px bg-line" />}
                            <button
                              type="button"
                              disabled={!clickable}
                              onClick={() => choose(it)}
                              className={cn(
                                "flex w-full items-start gap-3 rounded-xl px-2 py-2 text-left transition-colors",
                                on ? "bg-brand-50 ring-1 ring-brand-200" : clickable && "hover:bg-surface",
                                it.kind === "move" && "py-1.5",
                              )}
                            >
                              <span className="w-[54px] shrink-0 pt-1 text-right text-[11px] tabular-nums text-muted">{it.kind === "move" ? "" : fmt.time(it.at)}</span>
                              <span className={cn("relative z-[1] grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-extrabold", k.cls)}>{it.kind === "stop" ? it.n : k.icon}</span>
                              <span className="min-w-0 flex-1">
                                <span className={cn("block text-sm text-ink first-letter:uppercase", it.kind === "move" ? "text-[13px] font-medium text-brand-700" : "font-semibold")}>{it.title}</span>
                                {it.address && (
                                  <span className="mt-1 flex items-start gap-1 text-[12.5px] leading-snug text-ink/85">
                                    <MapPin className="mt-[2px] size-3.5 shrink-0 text-brand-500" />
                                    <span>{it.address}</span>
                                  </span>
                                )}
                                {it.sub && <span className="mt-0.5 block text-xs text-muted">{it.sub}</span>}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </Card>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}

function Stat({ label, value, tone, big }: { label: string; value: string; tone?: "warn" | "good"; big?: boolean }) {
  return (
    <div className="min-w-0">
      <p className="whitespace-nowrap text-[11px] font-medium uppercase tracking-wide text-muted">{label}</p>
      <p className={cn("truncate font-semibold tabular-nums text-ink", big ? "text-lg leading-6 text-brand-600" : "text-[15px] leading-6", tone === "warn" && "text-amber-700", tone === "good" && "text-emerald-600")}>{value}</p>
    </div>
  );
}

function Legend({ swatch, label }: { swatch: React.ReactNode; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      {swatch}
      {label}
    </span>
  );
}
