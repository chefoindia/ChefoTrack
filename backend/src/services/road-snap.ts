import { createHash } from "node:crypto";
import { env } from "../config/env";
import { logger } from "../config/logger";
import { GeoCache } from "../models";
import { haversine } from "../utils/geo";

/* Make a recorded route follow the roads.

   GPS points are 30 s to several minutes apart, so joining them with straight
   lines cuts across buildings. Here:
   - points close together (≤ JUMP m apart) go to Google Roads "snapToRoads" with
     interpolate=true, which returns the road geometry between them;
   - a longer jump between two points (the phone slept, or a fix was too poor to
     keep) is filled with the two-wheeler route Google Routes gives between them.

   Every result is cached in `geocache` by the exact points it was made from, so
   a route that is viewed again (or a live day that grows by a few points) only
   pays for the new piece. Anything that fails, or looks implausible, falls back
   to the straight line: snapping can make a route prettier, never wrong. */

export interface TimedPoint {
  lat: number;
  lng: number;
  t: number; // ms
}

const JUMP = 300; // m — snapToRoads needs points closer than this to infer the road
const CHUNK = 100;
const MAX_SPEED = 22; // m/s (~80 km/h): faster than this along the road route means it wasn't the way taken // snapToRoads maximum
const MAX_CALLS = 60; // per route view, so one very long day can't run up a bill
const enabled = () => !!env.GOOGLE_MAPS_API_KEY && env.ROAD_SNAP !== "off";

const sha = (s: string) => createHash("sha1").update(s).digest("hex");
const coordsKey = (pts: TimedPoint[]) => pts.map((p) => `${p.lat.toFixed(5)},${p.lng.toFixed(5)}`).join(";");

async function cached(key: string): Promise<number[][] | null> {
  const hit = await GeoCache.findOne({ key }, { path: 1 }).lean().catch(() => null);
  const p = hit?.path as number[][] | undefined;
  return Array.isArray(p) && p.length ? p : null;
}
function remember(key: string, path: number[][]) {
  void GeoCache.updateOne({ key }, { $set: { kind: "snap", path, createdAt: new Date() } }, { upsert: true }).catch(() => undefined);
}

function pathLength(path: { lat: number; lng: number }[]) {
  let d = 0;
  for (let i = 1; i < path.length; i++) d += haversine(path[i - 1].lat, path[i - 1].lng, path[i].lat, path[i].lng);
  return d;
}

/** Spread times over a path in proportion to distance, between two known instants. */
function timeAlong(path: { lat: number; lng: number }[], t0: number, t1: number): TimedPoint[] {
  const total = pathLength(path);
  let run = 0;
  return path.map((p, i) => {
    if (i > 0) run += haversine(path[i - 1].lat, path[i - 1].lng, p.lat, p.lng);
    return { lat: p.lat, lng: p.lng, t: total > 0 ? t0 + ((t1 - t0) * run) / total : t0 };
  });
}

/* ---------- Google calls ---------- */

async function getJson(url: string, init: RequestInit = {}) {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}: ${(await r.text()).slice(0, 160)}`);
  return r.json() as Promise<any>; // eslint-disable-line @typescript-eslint/no-explicit-any
}

/** [[lat, lng, originalIndex | -1], …] */
async function snapChunk(pts: TimedPoint[]): Promise<number[][]> {
  const path = pts.map((p) => `${p.lat.toFixed(6)},${p.lng.toFixed(6)}`).join("|");
  const j = await getJson(`https://roads.googleapis.com/v1/snapToRoads?interpolate=true&path=${path}&key=${env.GOOGLE_MAPS_API_KEY}`);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (j.snappedPoints ?? []).map((s: any) => [s.location.latitude, s.location.longitude, s.originalIndex ?? -1]);
}

/** [[lat, lng], …] — the two-wheeler route between two points. */
async function routeBetween(a: TimedPoint, b: TimedPoint): Promise<number[][]> {
  const j = await getJson("https://routes.googleapis.com/directions/v2:computeRoutes", {
    method: "POST",
    headers: { "content-type": "application/json", "X-Goog-Api-Key": env.GOOGLE_MAPS_API_KEY, "X-Goog-FieldMask": "routes.polyline.encodedPolyline,routes.distanceMeters" },
    body: JSON.stringify({
      origin: { location: { latLng: { latitude: a.lat, longitude: a.lng } } },
      destination: { location: { latLng: { latitude: b.lat, longitude: b.lng } } },
      travelMode: "TWO_WHEELER",
    }),
  });
  const enc = j.routes?.[0]?.polyline?.encodedPolyline as string | undefined;
  return enc ? decodePolyline(enc) : [];
}

export function decodePolyline(s: string): number[][] {
  const out: number[][] = [];
  let i = 0;
  let lat = 0;
  let lng = 0;
  while (i < s.length) {
    for (const which of [0, 1]) {
      let shift = 0;
      let result = 0;
      let b: number;
      do {
        b = s.charCodeAt(i++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20 && i < s.length);
      const d = result & 1 ? ~(result >> 1) : result >> 1;
      if (which === 0) lat += d;
      else lng += d;
    }
    out.push([lat / 1e5, lng / 1e5]);
  }
  return out;
}

/* ---------- pieces ---------- */

type Budget = { calls: number };

/** A run of close points, snapped to the roads; times carried over from the original points. */
async function snapRun(run: TimedPoint[], budget: Budget): Promise<TimedPoint[]> {
  const out: TimedPoint[] = [];
  for (let start = 0; start < run.length - 1; start += CHUNK - 1) {
    const chunk = run.slice(start, start + CHUNK);
    const key = `snap:${sha(coordsKey(chunk))}`;
    let snapped = await cached(key);
    if (!snapped) {
      if (budget.calls <= 0) snapped = null;
      else {
        budget.calls--;
        snapped = await snapChunk(chunk).catch((e) => {
          logger.warn(`snapToRoads failed: ${(e as Error).message}`);
          return null;
        });
        if (snapped?.length) remember(key, snapped);
      }
    }
    const piece = snapped?.length ? timeSnapped(chunk, snapped) : null;
    // Implausible (much longer than the raw line) → keep the raw points.
    const raw = pathLength(chunk);
    const usable = piece && piece.length > 1 && pathLength(piece) <= raw * 2.2 + 150 ? piece : chunk;
    out.push(...(out.length ? usable.slice(1) : usable));
  }
  return out.length ? out : run;
}

/** Give snapped points times: originals keep theirs, interpolated ones are spread by distance. */
function timeSnapped(chunk: TimedPoint[], snapped: number[][]): TimedPoint[] {
  const pts = snapped.map(([lat, lng, idx]) => ({ lat, lng, idx: idx ?? -1 }));
  const anchors = pts.map((p, i) => (p.idx >= 0 && p.idx < chunk.length ? i : -1)).filter((i) => i >= 0);
  if (!anchors.length) return timeAlong(pts, chunk[0].t, chunk[chunk.length - 1].t);
  const out: TimedPoint[] = pts.map((p) => ({ lat: p.lat, lng: p.lng, t: chunk[0].t }));
  for (let i = 0; i <= anchors[0]; i++) out[i].t = chunk[pts[anchors[0]].idx].t;
  for (let k = 0; k < anchors.length - 1; k++) {
    const a = anchors[k];
    const b = anchors[k + 1];
    const timed = timeAlong(pts.slice(a, b + 1), chunk[pts[a].idx].t, chunk[pts[b].idx].t);
    for (let i = a; i <= b; i++) out[i].t = timed[i - a].t;
  }
  const last = anchors[anchors.length - 1];
  for (let i = last; i < out.length; i++) out[i].t = chunk[pts[last].idx].t;
  return out;
}

/** A long jump between two points, filled with the road route (or left straight). */
async function bridge(a: TimedPoint, b: TimedPoint, budget: Budget): Promise<TimedPoint[]> {
  const straight = haversine(a.lat, a.lng, b.lat, b.lng);
  const key = `route:${sha(coordsKey([a, b]))}`;
  let path = await cached(key);
  if (!path && budget.calls > 0) {
    budget.calls--;
    path = await routeBetween(a, b).catch((e) => {
      logger.warn(`Routes API failed: ${(e as Error).message}`);
      return null;
    });
    if (path?.length) remember(key, path);
  }
  if (!path || path.length < 2) return [a, b];
  const road = path.map(([lat, lng]) => ({ lat, lng }));
  // Divided roads and one-ways often make the real way round much longer than the straight gap
  // (e.g. round a circle to reach the other side). Accept the road route when it could actually be
  // ridden in the time between the two fixes (≤ 80 km/h); refuse wild detours outright.
  const seconds = Math.max(0, (b.t - a.t) / 1000);
  const ridable = Math.min(seconds * MAX_SPEED, straight * 6 + 1500);
  if (pathLength(road) > Math.max(straight * 2.5 + 400, ridable)) return [a, b];
  const timed = timeAlong([{ lat: a.lat, lng: a.lng }, ...road, { lat: b.lat, lng: b.lng }], a.t, b.t);
  return timed;
}

/** One continuous segment (no tracking gap inside), made to follow the roads. */
export async function snapSegment(seg: TimedPoint[], budget: Budget): Promise<TimedPoint[]> {
  if (!enabled() || seg.length < 2) return seg;
  const out: TimedPoint[] = [];
  const push = (pts: TimedPoint[]) => out.push(...(out.length ? pts.slice(1) : pts));
  let run: TimedPoint[] = [seg[0]];
  for (let i = 1; i < seg.length; i++) {
    const prev = seg[i - 1];
    const cur = seg[i];
    if (haversine(prev.lat, prev.lng, cur.lat, cur.lng) <= JUMP) {
      run.push(cur);
      continue;
    }
    if (run.length > 1) push(await snapRun(run, budget));
    else push(run);
    push(await bridge(prev, cur, budget));
    run = [cur];
  }
  if (run.length > 1) push(await snapRun(run, budget));
  else if (!out.length) push(run);
  return out;
}

export const newBudget = (): Budget => ({ calls: MAX_CALLS });
export const roadSnapEnabled = enabled;
