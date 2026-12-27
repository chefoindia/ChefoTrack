import { Types } from "mongoose";
import { Attendance, BreakRecord, GeofenceEvent, LocationRecord, TrackingSession, Zone } from "../../models";
import { haversine, trackDistance } from "../../utils/geo";
import { addDays, instantAt } from "../../utils/time";
import { loadSettings } from "../settings/settings.service";
import { addressesAt } from "../../services/geocode";
import { newBudget, roadSnapEnabled, snapSegment, type TimedPoint } from "../../services/road-snap";

/** Wait at most `ms` for slow lookups; what isn't ready yet is null now and cached for the next view. */
async function within<T>(ms: number, p: Promise<T>, fallback: T): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const late = new Promise<T>((r) => (timer = setTimeout(() => r(fallback), ms)));
  try {
    return await Promise.race([p, late]);
  } finally {
    clearTimeout(timer);
  }
}

const MAX_POINTS = 4000;

export interface HistoryPoint {
  lat: number;
  lng: number;
  accuracy: number | null;
  speed: number | null;
  battery: number | null;
  t: string;
  delayed: boolean;
  isMock: boolean | null;
}

/** A day's route: points, gaps (no data, never drawn as travel), stops, distance, zone events. */
export async function dayHistory(companyId: Types.ObjectId, employeeId: Types.ObjectId, date: string, opts: { maxAccuracy?: number } = {}) {
  const { settings, tz } = await loadSettings(companyId);
  const tracking = settings.tracking as { stationaryIntervalSec: number; movingIntervalSec: number };
  const atts = await Attendance.find({ companyId, employeeId, date }).lean();
  // Every session of the day: checking in again after a check-out starts a new one.
  const sessionIds = atts.length
    ? ((await TrackingSession.distinct("_id", { attendanceId: { $in: atts.map((a) => a._id) } })) as Types.ObjectId[])
    : [];
  for (const a of atts) if (a.trackingSessionId && !sessionIds.some((id) => String(id) === String(a.trackingSessionId))) sessionIds.push(a.trackingSessionId as Types.ObjectId);
  // Day window: the attendance sessions' own span if any, else the calendar day.
  const dayStart = instantAt(tz, date, "00:00");
  const dayEnd = instantAt(tz, addDays(date, 1), "00:00");
  const filter: Record<string, unknown> = { companyId, employeeId };
  if (sessionIds.length) filter.sessionId = { $in: sessionIds };
  else filter.deviceTime = { $gte: dayStart, $lt: dayEnd };

  const total = await LocationRecord.countDocuments(filter);
  const step = Math.max(1, Math.ceil(total / MAX_POINTS));
  const raw = await LocationRecord.find(filter, { loc: 1, accuracy: 1, speed: 1, battery: 1, deviceTime: 1, delayed: 1, isMock: 1, sessionId: 1 })
    .sort({ deviceTime: 1 })
    .lean();
  const maxAcc = opts.maxAccuracy ?? (settings.attendance as { maxAccuracyMeters: number }).maxAccuracyMeters * 2;

  const points: HistoryPoint[] = [];
  const sessionOf = new Map<HistoryPoint, string>(); // for distance only; not sent to the client
  raw.forEach((r, i) => {
    if (step > 1 && i % step !== 0 && i !== raw.length - 1) return;
    const p: HistoryPoint = {
      lat: r.loc!.coordinates[1], lng: r.loc!.coordinates[0], accuracy: r.accuracy ?? null, speed: r.speed ?? null,
      battery: r.battery ?? null, t: r.deviceTime.toISOString(), delayed: !!r.delayed, isMock: r.isMock ?? null,
    };
    points.push(p);
    if (r.sessionId) sessionOf.set(p, String(r.sessionId));
  });
  const good = points.filter((p) => p.accuracy == null || p.accuracy <= maxAcc);

  // Gaps: longer than three stationary intervals (at least 10 min) without a point. Shown, never interpolated.
  const gapMs = Math.max(10 * 60_000, tracking.stationaryIntervalSec * 3000);
  const gaps: { from: string; to: string; minutes: number }[] = [];
  const segments: HistoryPoint[][] = [];
  let seg: HistoryPoint[] = [];
  for (let i = 0; i < good.length; i++) {
    if (i > 0) {
      const dt = Date.parse(good[i].t) - Date.parse(good[i - 1].t);
      if (dt > gapMs) {
        gaps.push({ from: good[i - 1].t, to: good[i].t, minutes: Math.round(dt / 60000) });
        segments.push(seg);
        seg = [];
      }
    }
    seg.push(good[i]);
  }
  if (seg.length) segments.push(seg);

  // Every session of the day counts; mock (fake GPS) points and the off-duty stretch between sessions do not.
  const distanceMeters = Math.round(
    segments.reduce((s, g) => s + trackDistance(g.map((p) => ({ lat: p.lat, lng: p.lng, t: Date.parse(p.t), sessionId: sessionOf.get(p), isMock: p.isMock }))), 0),
  );

  // Stops: stayed within 80 m for 10+ minutes.
  const stops: { lat: number; lng: number; from: string; to: string; minutes: number }[] = [];
  let i = 0;
  while (i < good.length) {
    let j = i + 1;
    while (j < good.length && haversine(good[i].lat, good[i].lng, good[j].lat, good[j].lng) <= 80) j++;
    const minutes = (Date.parse(good[j - 1].t) - Date.parse(good[i].t)) / 60000;
    if (minutes >= 10) {
      const slice = good.slice(i, j);
      stops.push({
        lat: slice.reduce((s, p) => s + p.lat, 0) / slice.length,
        lng: slice.reduce((s, p) => s + p.lng, 0) / slice.length,
        from: good[i].t, to: good[j - 1].t, minutes: Math.round(minutes),
      });
      i = j;
    } else i++;
  }

  const windowFrom = atts.length ? new Date(Math.min(...atts.map((a) => (a.checkIn?.at ?? dayStart).getTime()))) : dayStart;
  const lastPointAt = raw.length ? raw[raw.length - 1].deviceTime.getTime() : 0;
  const windowTo = atts.length ? new Date(Math.max(lastPointAt, ...atts.map((a) => (a.checkOut?.at ?? new Date()).getTime()))) : dayEnd;
  const [zoneEvents, breaks, sessions] = await Promise.all([
    GeofenceEvent.find({ companyId, employeeId, at: { $gte: new Date(windowFrom.getTime() - 60_000), $lte: new Date(windowTo.getTime() + 60_000) } })
      .sort({ at: 1 })
      .populate("zoneId", "name type")
      .lean(),
    BreakRecord.find({ companyId, employeeId, attendanceId: { $in: atts.map((a) => a._id) } }).sort({ startAt: 1 }).lean(),
    TrackingSession.find({ _id: { $in: sessionIds } }, { interruptions: 1, state: 1, startedAt: 1, stoppedAt: 1, pointCount: 1 }).lean(),
  ]);
  const zones = await Zone.find({ companyId, deletedAt: null }, { name: 1, center: 1, radius: 1, type: 1 }).lean();

  /* ---- the line on the map: stops collapsed to one spot, then made to follow the roads ---- */
  const drawable = segments.map((sg) => {
    const out: TimedPoint[] = [];
    for (const p of sg) {
      const t = Date.parse(p.t);
      const stop = stops.find((x) => Date.parse(x.from) <= t && t <= Date.parse(x.to));
      if (stop) {
        // GPS wanders while someone stands still; draw the stop as one spot, not a scribble.
        const from = Date.parse(stop.from);
        const to = Date.parse(stop.to);
        if (!out.length || out[out.length - 1].t < from) out.push({ lat: stop.lat, lng: stop.lng, t: from });
        if (t === to) out.push({ lat: stop.lat, lng: stop.lng, t: to });
        continue;
      }
      out.push({ lat: p.lat, lng: p.lng, t });
    }
    return out;
  });
  const budget = newBudget();
  const snappedSegs = roadSnapEnabled() ? await Promise.all(drawable.map((sg) => snapSegment(sg, budget).catch(() => sg))) : drawable;

  /* ---- addresses for every event on the timeline ---- */
  const spots: { lat: number; lng: number }[] = [];
  const slot = (lat?: number | null, lng?: number | null) => (lat == null || lng == null ? -1 : spots.push({ lat, lng }) - 1);
  const stopSlots = stops.map((x) => slot(x.lat, x.lng));
  const gapSlots = gaps.map((_, gi) => {
    const before = segments[gi]?.[segments[gi].length - 1];
    const after = segments[gi + 1]?.[0];
    return { from: slot(before?.lat, before?.lng), to: slot(after?.lat, after?.lng) };
  });
  const zoneSlots = zoneEvents.map((z) => slot(z.lat, z.lng));
  const fixSlots = atts.map((a) => ({ in: slot(a.checkIn?.lat, a.checkIn?.lng), out: slot(a.checkOut?.lat, a.checkOut?.lng) }));
  const startSlot = slot(good[0]?.lat, good[0]?.lng);
  const endSlot = slot(good[good.length - 1]?.lat, good[good.length - 1]?.lng);
  const addr = await within(5000, addressesAt(spots), spots.map(() => null));
  const at = (i: number) => (i >= 0 ? (addr[i] ?? null) : null);

  return {
    date,
    timezone: tz,
    attendance: atts,
    points,
    segments: snappedSegs.map((sg) => sg.map((p) => [p.lat, p.lng, new Date(p.t).toISOString()] as const)),
    /** true when the line was matched to the roads (Google Roads + Routes); false = straight lines between fixes. */
    snapped: roadSnapEnabled(),
    gaps: gaps.map((g, gi) => ({ ...g, fromAddress: at(gapSlots[gi].from), toAddress: at(gapSlots[gi].to) })),
    stops: stops.map((x, si) => ({ ...x, address: at(stopSlots[si]) })),
    addresses: {
      start: at(startSlot),
      end: at(endSlot),
      fixes: Object.fromEntries(atts.map((a, ai) => [String(a._id), { in: at(fixSlots[ai].in), out: at(fixSlots[ai].out) }])),
      zoneEvents: Object.fromEntries(zoneEvents.map((z, zi) => [String(z._id), at(zoneSlots[zi])])),
    },
    distanceMeters,
    pointCount: total,
    downsampled: step > 1,
    zoneEvents,
    breaks,
    interruptions: sessions.flatMap((s) => s.interruptions ?? []),
    zones,
    start: good[0] ?? null,
    end: good[good.length - 1] ?? null,
  };
}
