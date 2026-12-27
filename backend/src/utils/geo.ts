const R = 6371008.8; // mean Earth radius, metres
const rad = (d: number) => (d * Math.PI) / 180;

/** Great-circle distance in metres. */
export function haversine(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const dLat = rad(bLat - aLat);
  const dLng = rad(bLng - aLng);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}

export type ZoneVerdict = "inside" | "outside" | "uncertain";

/**
 * Where a fix is relative to a circular zone, honest about GPS accuracy.
 * A fix whose error circle straddles the boundary is "uncertain" and must not
 * flip an enter/exit state on its own.
 */
export function circleVerdict(
  p: { lat: number; lng: number; accuracy?: number | null },
  zone: { lat: number; lng: number; radius: number },
): { verdict: ZoneVerdict; distance: number } {
  const distance = haversine(p.lat, p.lng, zone.lat, zone.lng);
  const acc = Math.min(Math.max(p.accuracy ?? 0, 0), 500);
  const margin = acc * 0.5;
  if (distance + margin <= zone.radius) return { verdict: "inside", distance };
  if (distance - margin > zone.radius) return { verdict: "outside", distance };
  return { verdict: "uncertain", distance };
}

/** Sum of distances along a route, skipping implausible jumps (> 70 m/s ≈ 250 km/h). */
export function routeDistance(points: { lat: number; lng: number; t: number }[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const d = haversine(a.lat, a.lng, b.lat, b.lng);
    const dt = Math.max((b.t - a.t) / 1000, 1);
    if (d / dt <= 70) total += d;
  }
  return total;
}

/**
 * Distance travelled over a day's points, as every report and screen counts it:
 *  - points flagged as mock (fake GPS) are left out — they are stored and shown, never counted;
 *  - each tracking session is measured on its own, so the straight line from a check-out to the
 *    next check-in of the same day (off duty, not tracked) is never counted as travel.
 * Points must be in time order.
 */
export function trackDistance(points: { lat: number; lng: number; t: number; sessionId?: unknown; isMock?: boolean | null }[]): number {
  let total = 0;
  let run: { lat: number; lng: number; t: number }[] = [];
  let sid: string | undefined;
  for (const p of points) {
    if (p.isMock) continue;
    const s = p.sessionId == null ? undefined : String(p.sessionId);
    if (run.length && s !== sid) {
      total += routeDistance(run);
      run = [];
    }
    sid = s;
    run.push({ lat: p.lat, lng: p.lng, t: p.t });
  }
  return total + routeDistance(run);
}
