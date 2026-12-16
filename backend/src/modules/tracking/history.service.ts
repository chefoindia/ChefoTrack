import { Types } from "mongoose";
import { Attendance, BreakRecord, GeofenceEvent, LocationRecord, TrackingSession, Zone } from "../../models";
import { haversine, routeDistance } from "../../utils/geo";
import { addDays, instantAt } from "../../utils/time";
import { loadSettings } from "../settings/settings.service";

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
  const raw = await LocationRecord.find(filter, { loc: 1, accuracy: 1, speed: 1, battery: 1, deviceTime: 1, delayed: 1, isMock: 1 })
    .sort({ deviceTime: 1 })
    .lean();
  const maxAcc = opts.maxAccuracy ?? (settings.attendance as { maxAccuracyMeters: number }).maxAccuracyMeters * 2;

  const points: HistoryPoint[] = [];
  raw.forEach((r, i) => {
    if (step > 1 && i % step !== 0 && i !== raw.length - 1) return;
    points.push({
      lat: r.loc!.coordinates[1], lng: r.loc!.coordinates[0], accuracy: r.accuracy ?? null, speed: r.speed ?? null,
      battery: r.battery ?? null, t: r.deviceTime.toISOString(), delayed: !!r.delayed, isMock: r.isMock ?? null,
    });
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

  const distanceMeters = Math.round(segments.reduce((s, g) => s + routeDistance(g.map((p) => ({ lat: p.lat, lng: p.lng, t: Date.parse(p.t) }))), 0));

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

  return {
    date,
    timezone: tz,
    attendance: atts,
    points,
    segments: segments.map((s) => s.map((p) => [p.lat, p.lng, p.t] as const)),
    gaps,
    stops,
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
