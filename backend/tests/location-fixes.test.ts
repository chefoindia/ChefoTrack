/* Location fixes: distance counts every session of a day (never the off-duty gap between them),
   mock (fake GPS) points never count as travel, and the live map's street address is kept or
   looked up again by how far the person moved. Runs through the real app on a throwaway database. */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import { DateTime } from "luxon";
import { env } from "../src/config/env";
import { connectDatabase } from "../src/database/connect";
import { createApp } from "../src/app";
import { Attendance, Employee, LastLocation, LocationRecord, Subscription, TrackingSession } from "../src/models";
import { computeMonth } from "../src/modules/billing/billing.service";
import { haversine, trackDistance } from "../src/utils/geo";
import { keepLiveAddress, liveAddressLookupsOn } from "../src/modules/tracking/live-address";

const app = createApp();
const api = () => request(app);
const TZ = "Asia/Kolkata";
const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
const tokenFrom = (link: string) => new URL(link).searchParams.get("token")!;

// A → B is ~300 m north. D is ~1 km north of B (where the second check-in happens); E is ~400 m north of D.
const A = { lat: 20.3534, lng: 85.8195 };
const B = { lat: 20.3561, lng: 85.8195 };
const D = { lat: 20.3651, lng: 85.8195 };
const E = { lat: 20.3687, lng: 85.8195 };
const MOCK = { lat: 20.3547, lng: 85.8255 }; // ~630 m east of the A–B line: a fake-GPS spoof
const d = (p: { lat: number; lng: number }, q: { lat: number; lng: number }) => haversine(p.lat, p.lng, q.lat, q.lng);

let seq = 0;
const t0 = Date.now();
const point = (p: { lat: number; lng: number }, offsetSec: number, extra: Record<string, unknown> = {}) => ({
  clientId: `loc-${t0}-${++seq}-abcdef`,
  lat: p.lat, lng: p.lng, accuracy: 10, speed: 5, battery: 80, network: "wifi", provider: "fused", isMock: false,
  deviceTime: new Date(t0 + offsetSec * 1000).toISOString(),
  ...extra,
});

const S: Record<string, string> = {};

beforeAll(async () => {
  await connectDatabase(env.MONGODB_URI);
  await mongoose.connection.db!.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
});

afterAll(async () => {
  await mongoose.connection.db?.dropDatabase().catch(() => undefined);
  await mongoose.disconnect();
});

describe("trackDistance (unit)", () => {
  it("leaves mock points out and never joins two sessions with a straight line", () => {
    const pts = [
      { ...A, t: 0, sessionId: "s1" },
      { ...MOCK, t: 30_000, sessionId: "s1", isMock: true },
      { ...B, t: 60_000, sessionId: "s1" },
      { ...D, t: 120_000, sessionId: "s2" },
      { ...E, t: 240_000, sessionId: "s2" },
    ];
    const expected = d(A, B) + d(D, E);
    expect(trackDistance(pts)).toBeCloseTo(expected, 3);
    // Without the fixes the spoof and the off-duty hop would both have counted.
    expect(trackDistance(pts.map((p) => ({ ...p, isMock: false, sessionId: "same" })))).toBeGreaterThan(expected + 1000);
  });
});

describe("live map street address (unit)", () => {
  it("keeps the address within 50 m of where it was looked up, looks up again beyond that or when missing", () => {
    const prev = { address: "Janpath, Bhubaneswar", addressLat: A.lat, addressLng: A.lng };
    expect(keepLiveAddress(prev, A.lat + 0.0002, A.lng)).toBe(true); // ~22 m
    expect(keepLiveAddress(prev, A.lat + 0.0009, A.lng)).toBe(false); // ~100 m
    expect(keepLiveAddress({ ...prev, address: null }, A.lat, A.lng)).toBe(false);
    expect(keepLiveAddress({ address: "x" }, A.lat, A.lng)).toBe(false); // no spot recorded for it
    expect(keepLiveAddress(null, A.lat, A.lng)).toBe(false);
  });

  it("makes no lookups when GEOCODER is off (as in tests)", () => {
    expect(env.GEOCODER).toBe("off");
    expect(liveAddressLookupsOn()).toBe(false);
  });
});

describe("location fixes through the API", () => {
  const now = DateTime.now().setZone(TZ);

  it("sets up a company and a checked-in employee", async () => {
    const reg = await api().post("/api/v1/auth/company/register").send({
      companyName: "Loc Fix Co", companyEmail: "ops@locfix.test", companyPhone: "9100000001",
      ownerName: "Lata Owner", ownerEmail: "lata@locfix.test", ownerPhone: "9100000002",
      password: "Owner@1234", confirmPassword: "Owner@1234", city: "Bhubaneswar", state: "Odisha",
      timezone: TZ, shiftStart: now.minus({ minutes: 5 }).toFormat("HH:mm"), shiftEnd: now.plus({ hours: 9 }).toFormat("HH:mm"),
    });
    expect(reg.status).toBe(201);
    S.owner = reg.body.accessToken;
    S.code = reg.body.company.code;
    await api().post("/api/v1/auth/verify-email").send({ token: tokenFrom(reg.body.devVerificationLink) });

    const emp = await api().post("/api/v1/employees").set(auth(S.owner)).send({ name: "Kiran Field", code: "LOC001", email: "kiran@locfix.test", phone: "9100000010" });
    expect(emp.status).toBe(201);
    S.emp = emp.body.employee._id;
    const act = await api().post("/api/v1/employees/activate").send({ token: tokenFrom(emp.body.invitation.link), password: "Field@1234", confirmPassword: "Field@1234" });
    expect(act.status).toBe(200);
    const login = await api().post("/api/v1/auth/login").send({
      identifier: "LOC001", companyCode: S.code, password: "Field@1234", platform: "android", deviceId: "device-loc-123",
      device: { manufacturer: "Google", model: "Pixel 8", osVersion: "14", appVersion: "1.0.0" },
    });
    expect(login.status).toBe(200);
    S.emp_at = login.body.accessToken;
    expect((await api().post("/api/v1/me/consent").set(auth(S.emp_at)).send({ accepted: true })).status).toBe(200);
    const ci = await api().post("/api/v1/attendance/check-in").set(auth(S.emp_at)).send({ ...A, accuracy: 10, deviceId: "device-loc-123" });
    expect(ci.status).toBe(201);
  });

  it("stores and flags a mock point but does not count it as distance", async () => {
    const res = await api().post("/api/v1/locations/batch").set(auth(S.emp_at))
      .send({ points: [point(A, 1), point(MOCK, 30, { isMock: true }), point(B, 60)] });
    expect(res.status).toBe(200);
    expect(res.body.accepted).toBe(3);
    expect(await LocationRecord.countDocuments({ employeeId: S.emp, isMock: true })).toBe(1);
  });

  it("checks out and checks in again 1 km away the same day, then moves on", async () => {
    expect((await api().post("/api/v1/attendance/check-out").set(auth(S.emp_at)).send({ ...B, accuracy: 10 })).status).toBe(200);
    const again = await api().post("/api/v1/attendance/check-in").set(auth(S.emp_at))
      .send({ ...D, accuracy: 10, resume: { reason: "called_back", note: "Second site visit" } });
    expect(again.status).toBe(201);
    expect(again.body.attendance.resumes).toHaveLength(1);
    const res = await api().post("/api/v1/locations/batch").set(auth(S.emp_at)).send({ points: [point(D, 150), point(E, 270)] });
    expect(res.body.accepted).toBe(2);
    const att = (await Attendance.findOne({ employeeId: S.emp }).lean())!;
    S.date = att.date;
    // Two sessions on one attendance day; the attendance itself only remembers the latest.
    expect(await TrackingSession.countDocuments({ attendanceId: att._id })).toBe(2);
  });

  it("history: distance sums both sessions, without the mock point or the off-duty hop", async () => {
    const res = await api().get(`/api/v1/locations/history?employeeId=${S.emp}&date=${S.date}`).set(auth(S.owner));
    expect(res.status).toBe(200);
    expect(res.body.points).toHaveLength(5);
    expect(res.body.points.filter((p: { isMock: boolean | null }) => p.isMock)).toHaveLength(1); // still shown and flagged
    const expected = d(A, B) + d(D, E); // ≈ 700 m
    expect(Math.abs(res.body.distanceMeters - expected)).toBeLessThanOrEqual(2);
  });

  it("the employee's own day total in the app agrees", async () => {
    const res = await api().get("/api/v1/me/route").set(auth(S.emp_at));
    expect(res.status).toBe(200);
    expect(Math.abs(res.body.distanceMeters - (d(A, B) + d(D, E)))).toBeLessThanOrEqual(2);
  });

  it("distance report: one row for the day with both sessions counted", async () => {
    const res = await api().get(`/api/v1/reports/distance?from=${S.date}&to=${S.date}`).set(auth(S.owner));
    expect(res.status).toBe(200);
    expect(res.body.rows).toHaveLength(1);
    const row = res.body.rows[0];
    expect(row.points).toBe(4); // the mock point is not one of the points used
    expect(row.km).toBeCloseTo((d(A, B) + d(D, E)) / 1000, 2);
  });

  it("live map: an address is kept while the person stays within 50 m and cleared once they move on", async () => {
    // GEOCODER is off here, so we play the part of the lookup by giving the latest spot an address.
    await LastLocation.updateOne({ employeeId: S.emp }, { $set: { address: "Test Road, Bhubaneswar", addressLat: E.lat, addressLng: E.lng } });
    const near = await api().post("/api/v1/locations/batch").set(auth(S.emp_at)).send({ points: [point({ lat: E.lat + 0.0002, lng: E.lng }, 290)] });
    expect(near.body.accepted).toBe(1);
    let live = await api().get("/api/v1/tracking/live").set(auth(S.owner));
    let row = live.body.items.find((x: { employeeId: string }) => x.employeeId === S.emp);
    expect(row.location.lat).toBeCloseTo(E.lat + 0.0002, 5);
    expect(row.location.address).toBe("Test Road, Bhubaneswar");

    const far = await api().post("/api/v1/locations/batch").set(auth(S.emp_at)).send({ points: [point({ lat: E.lat + 0.002, lng: E.lng }, 310)] });
    expect(far.body.accepted).toBe(1);
    live = await api().get("/api/v1/tracking/live").set(auth(S.owner));
    row = live.body.items.find((x: { employeeId: string }) => x.employeeId === S.emp);
    expect(row.location.address).toBeNull(); // no stale street; with a geocoder on it is looked up in the background
    const ll = (await LastLocation.findOne({ employeeId: S.emp }).lean())!;
    expect(ll.addressLat ?? null).toBeNull();
  });

  it("tracking switched off: the app is told, points are acknowledged but not stored, tracking start is calm", async () => {
    expect((await api().patch("/api/v1/settings/features").set(auth(S.owner)).send({ tracking: false })).status).toBe(200);
    const today = await api().get("/api/v1/attendance/today").set(auth(S.emp_at));
    expect(today.body.features.tracking).toBe(false);
    const before = await LocationRecord.countDocuments({ employeeId: S.emp });
    const p = point(E, 100);
    const res = await api().post("/api/v1/locations/batch").set(auth(S.emp_at)).send({ points: [p] });
    expect(res.status).toBe(200);
    expect(res.body.accepted).toBe(0);
    expect(res.body.acked).toEqual([p.clientId]); // an older app empties its queue instead of resending
    expect(await LocationRecord.countDocuments({ employeeId: S.emp })).toBe(before);
    const start = await api().post("/api/v1/tracking/start").set(auth(S.emp_at)).send({});
    expect(start.status).toBe(200);
    expect(start.body.trackingOff).toBe(true);
    // Back on: points are stored again.
    expect((await api().patch("/api/v1/settings/features").set(auth(S.owner)).send({ tracking: true })).status).toBe(200);
    const again = await api().post("/api/v1/locations/batch").set(auth(S.emp_at)).send({ points: [point(E, 110)] });
    expect(again.body.rejected).toEqual([]);
    expect(again.body.accepted).toBe(1);
  });

  it("Employee tracking module off: no check-in, no employee features, no per-employee charge; on again needs consent", async () => {
    const off = await api().patch("/api/v1/settings/features").set(auth(S.owner)).send({ workforce: false });
    expect(off.status).toBe(200);
    const today = await api().get("/api/v1/attendance/today").set(auth(S.emp_at));
    expect(today.body.features).toMatchObject({ workforce: false, tracking: false, leaves: false, tasks: false, missedCheckInAlarm: false });
    const p = point(E, 120);
    const batch = await api().post("/api/v1/locations/batch").set(auth(S.emp_at)).send({ points: [p] });
    expect(batch.body.accepted).toBe(0);
    expect(batch.body.acked).toEqual([p.clientId]);
    // Close today's day, then a fresh check-in is refused.
    await Attendance.updateMany({ employeeId: S.emp }, { $set: { state: "closed" } });
    const ci = await api().post("/api/v1/attendance/check-in").set(auth(S.emp_at)).send({ ...A, accuracy: 10, deviceId: "device-loc-123" });
    expect(ci.status).toBe(403);
    expect(ci.body.error?.code ?? ci.body.code).toBe("FEATURE_DISABLED");

    // Billing: the whole month paused → no employee is charged, and the month knows the module is off.
    const companyId = (await Employee.findById(S.emp).lean())!.companyId as mongoose.Types.ObjectId;
    await Subscription.updateOne({ companyId }, { $set: { trialEndsAt: null, workforcePauses: [{ startedAt: new Date(Date.now() - 40 * 86400_000), endedAt: null, by: "test" }] } });
    const month = await computeMonth(companyId, DateTime.now().setZone(TZ).toFormat("yyyy-MM"));
    expect(month.employeeDays).toBe(0);
    expect(month.employeeSubtotal).toBe(0);
    expect(month.workforceOn).toBe(false);

    // Switching it back on is a paid decision: the price first, then it opens.
    const ask = await api().patch("/api/v1/settings/features").set(auth(S.owner)).send({ workforce: true });
    expect(ask.status).toBe(409);
    expect(ask.body.error?.code ?? ask.body.code).toBe("PAID_MODULE_CONSENT");
    const on = await api().patch("/api/v1/settings/features").set(auth(S.owner)).send({ workforce: true, acceptCharges: true });
    expect(on.status).toBe(200);
    const sub = await Subscription.findOne({ companyId }).lean();
    expect(sub!.workforcePauses.every((x) => x.endedAt)).toBe(true);
    expect((await computeMonth(companyId, DateTime.now().setZone(TZ).toFormat("yyyy-MM"))).workforceOn).toBe(true);
  });
});
