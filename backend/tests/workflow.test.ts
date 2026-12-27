/* End-to-end API workflow — the acceptance path from the project brief, run
   against a throwaway database through the real app, sockets included. */
import http from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { DateTime } from "luxon";
import { io as ioClient, type Socket } from "socket.io-client";
import { env } from "../src/config/env";
import { connectDatabase } from "../src/database/connect";
import { createApp } from "../src/app";
import { initSockets } from "../src/sockets";
import { User, TrackingSession, AuditLog, Attendance } from "../src/models";
import { staleSessionSweep, autoCheckoutSweep } from "../src/jobs";

const app = createApp();
const server = http.createServer(app);
let base = "";
const api = () => request(app);
const TZ = "Asia/Kolkata";
const ZONE = { lat: 20.3534, lng: 85.8195 };
const FAR = { lat: 20.3714, lng: 85.8195 }; // ~2 km north

const tokenFrom = (link: string) => new URL(link).searchParams.get("token")!;
const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
let seq = 0;
const point = (p: { lat: number; lng: number }, offsetSec: number, extra: Record<string, unknown> = {}) => ({
  clientId: `pt-${Date.now()}-${++seq}-abcdef`,
  lat: p.lat,
  lng: p.lng,
  accuracy: 10,
  speed: 1,
  battery: 80,
  network: "wifi",
  provider: "fused",
  isMock: false,
  deviceTime: new Date(Date.now() + offsetSec * 1000).toISOString(),
  ...extra,
});

const S: Record<string, string> = {};

beforeAll(async () => {
  await connectDatabase(env.MONGODB_URI);
  await mongoose.connection.db!.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
  initSockets(server);
  await new Promise<void>((r) => server.listen(0, r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
  await mongoose.connection.db?.dropDatabase().catch(() => undefined);
  await mongoose.disconnect();
  server.close();
});

describe("ChefoTrack end-to-end workflow", () => {
  const now = DateTime.now().setZone(TZ);
  const shiftStart = now.minus({ minutes: 5 }).toFormat("HH:mm");
  const shiftEnd = now.plus({ hours: 9 }).toFormat("HH:mm");

  it("1. registers a company (owner, settings, shift, trial plan)", async () => {
    const res = await api().post("/api/v1/auth/company/register").send({
      companyName: "Acme Field Ops", companyEmail: "ops@acme.test", companyPhone: "9000000001",
      ownerName: "Asha Owner", ownerEmail: "asha@acme.test", ownerPhone: "9000000002",
      password: "Owner@1234", confirmPassword: "Owner@1234", city: "Bhubaneswar", state: "Odisha",
      timezone: TZ, shiftStart, shiftEnd,
    });
    expect(res.status).toBe(201);
    expect(res.body.accessToken).toBeTruthy();
    expect(res.headers["set-cookie"]?.join(";")).toMatch(/ct_rt=.*HttpOnly/);
    expect(res.body.company.code).toMatch(/^[A-Z0-9]{6}$/);
    S.owner = res.body.accessToken;
    S.companyCode = res.body.company.code;
    S.verify = res.body.devVerificationLink;
  });

  it("2. rejects duplicate registration and weak input", async () => {
    const dup = await api().post("/api/v1/auth/company/register").send({
      companyName: "Acme 2", companyEmail: "ops@acme.test", companyPhone: "9000000003", ownerName: "X Y", ownerEmail: "x@acme.test",
      ownerPhone: "9000000004", password: "Owner@1234", confirmPassword: "Owner@1234",
    });
    expect(dup.status).toBe(409);
    const weak = await api().post("/api/v1/auth/company/register").send({ companyName: "A", companyEmail: "bad", password: "x" });
    expect(weak.status).toBe(400);
    expect(weak.body.error.code).toBe("VALIDATION");
  });

  it("3. verifies the owner e-mail (one-time link)", async () => {
    expect(S.verify).toContain("/verify-email?token=");
    const ok = await api().post("/api/v1/auth/verify-email").send({ token: tokenFrom(S.verify) });
    expect(ok.status).toBe(200);
    const again = await api().post("/api/v1/auth/verify-email").send({ token: tokenFrom(S.verify) });
    expect(again.status).toBe(400);
  });

  it("4. logs the owner in on the web and refuses the Android app for owners", async () => {
    const web = await api().post("/api/v1/auth/login").send({ identifier: "asha@acme.test", password: "Owner@1234" });
    expect(web.status).toBe(200);
    expect(web.body.permissions ?? web.body.user.role).toBeTruthy();
    S.owner = web.body.accessToken;
    const android = await api().post("/api/v1/auth/login").send({ identifier: "asha@acme.test", password: "Owner@1234", platform: "android" });
    expect(android.status).toBe(403);
    const bad = await api().post("/api/v1/auth/login").send({ identifier: "asha@acme.test", password: "wrong" });
    expect(bad.status).toBe(401);
  });

  it("5. creates a department, a zone and reads settings", async () => {
    // New companies choose their modules; this workflow uses zones, which start switched off.
    const on = await api().patch("/api/v1/settings/features").set(auth(S.owner)).send({ zones: true });
    expect(on.status).toBe(200);
    const d = await api().post("/api/v1/settings/departments").set(auth(S.owner)).send({ name: "Field" });
    expect(d.status).toBe(201);
    S.dept = d.body.item._id;
    const z = await api().post("/api/v1/zones").set(auth(S.owner)).send({ name: "HQ", type: "office", center: ZONE, radius: 200 });
    expect(z.status).toBe(201);
    S.zone = z.body.zone._id;
    const s = await api().get("/api/v1/settings").set(auth(S.owner));
    expect(s.status).toBe(200);
    expect(s.body.shifts[0].start).toBe(shiftStart);
    expect(s.body.settings.features.zones).toBe(true);
  });

  it("6. creates an employee with an invitation (no password is ever shown)", async () => {
    const res = await api().post("/api/v1/employees").set(auth(S.owner)).send({
      name: "Ravi Field", code: "emp001", email: "ravi@acme.test", phone: "9000000010", departmentId: S.dept, zoneIds: [S.zone],
    });
    expect(res.status).toBe(201);
    expect(res.body.employee.status).toBe("invited");
    expect(res.body.employee.code).toBe("EMP001");
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash/);
    S.emp = res.body.employee._id;
    S.invite = res.body.invitation.link;
    const dupCode = await api().post("/api/v1/employees").set(auth(S.owner)).send({ name: "Other", code: "EMP001", email: "o@acme.test" });
    expect(dupCode.status).toBe(409);
  });

  it("7. the employee activates the account and signs in to ChefoTrack Field", async () => {
    const before = await api().post("/api/v1/auth/login").send({ identifier: "EMP001", companyCode: S.companyCode, password: "x", platform: "android" });
    expect(before.status).toBe(403);
    expect(before.body.error.code).toBe("NOT_ACTIVATED");
    // The invitation page greets the employee without using the link up.
    const info = await api().get("/api/v1/employees/activate/info").query({ token: tokenFrom(S.invite) });
    expect(info.status).toBe(200);
    expect(info.body).toMatchObject({ name: "Ravi Field", companyCode: S.companyCode, employeeCode: "EMP001", role: "employee" });
    const bad = await api().get("/api/v1/employees/activate/info").query({ token: "not-a-real-token-123" });
    expect(bad.status).toBe(400);
    const act = await api().post("/api/v1/employees/activate").send({ token: tokenFrom(S.invite), password: "Field@1234", confirmPassword: "Field@1234" });
    expect(act.status).toBe(200);
    // What the app needs to sign the employee in straight after activation.
    expect(act.body.login).toMatchObject({ companyCode: S.companyCode, employeeCode: "EMP001", email: "ravi@acme.test" });
    const web = await api().post("/api/v1/auth/login").send({ identifier: "ravi@acme.test", password: "Field@1234" });
    expect(web.status).toBe(403);
    expect(web.body.error.code).toBe("USE_FIELD_APP");
    const res = await api().post("/api/v1/auth/login").send({
      identifier: "EMP001", companyCode: S.companyCode, password: "Field@1234", platform: "android", deviceId: "device-abc-123",
      device: { manufacturer: "Google", model: "Pixel 8", osVersion: "14", appVersion: "1.0.0" },
    });
    expect(res.status).toBe(200);
    expect(res.body.refreshToken).toBeTruthy();
    S.emp_at = res.body.accessToken;
    S.emp_rt = res.body.refreshToken;
  });

  it("8. refuses check-in before the tracking notice is accepted", async () => {
    const res = await api().post("/api/v1/attendance/check-in").set(auth(S.emp_at)).send({ ...ZONE, accuracy: 10 });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("CONSENT_REQUIRED");
    const c = await api().post("/api/v1/me/consent").set(auth(S.emp_at)).send({ accepted: true });
    expect(c.status).toBe(200);
  });

  let sock: Socket;
  const events: Record<string, unknown[]> = {};
  it("9. the owner's live socket connects (and rejects a bad token)", async () => {
    const bad = ioClient(base, { auth: { token: "nope" }, transports: ["websocket"], reconnection: false });
    const err = await new Promise<string>((r) => bad.on("connect_error", (e) => r(e.message)));
    expect(err).toBe("UNAUTHORIZED");
    bad.close();
    sock = ioClient(base, { auth: { token: S.owner }, transports: ["websocket"], reconnection: false });
    sock.onAny((ev, payload) => (events[ev] ??= []).push(payload));
    await new Promise<void>((r) => sock.on("ready", () => r()));
  });

  it("10. checks in with server time inside the zone, and starts a tracking session", async () => {
    const res = await api().post("/api/v1/attendance/check-in").set(auth(S.emp_at)).send({ ...ZONE, accuracy: 12, deviceTime: new Date(Date.now() - 3600_000).toISOString(), deviceId: "device-abc-123" });
    expect(res.status).toBe(201);
    expect(res.body.attendance.checkIn.insideZone).toBe(true);
    expect(res.body.attendance.checkIn.zoneName).toBe("HQ");
    expect(Math.abs(new Date(res.body.attendance.checkIn.at).getTime() - Date.now())).toBeLessThan(10_000); // server clock, not the device's
    expect(res.body.attendance.late).toBe(false);
    expect(res.body.trackingSession.state).toBe("active");
    const twice = await api().post("/api/v1/attendance/check-in").set(auth(S.emp_at)).send({ ...ZONE, accuracy: 12 });
    expect(twice.status).toBe(409);
    await new Promise((r) => setTimeout(r, 300));
    expect(events["employee:checked-in"]?.length).toBe(1);
  });

  it("11. app confirms the foreground service and gets its interval config", async () => {
    const res = await api().post("/api/v1/tracking/start").set(auth(S.emp_at)).send({ locationPermission: "precise", backgroundPermission: true, gpsEnabled: true, serviceRunning: true, battery: 80 });
    expect(res.status).toBe(200);
    expect(res.body.config.movingIntervalSec).toBe(30);
    expect(res.body.session.serviceConfirmedAt).toBeTruthy();
  });

  it("12. batch upload is idempotent, rejects off-session points and decides geofence exits/entries server-side", async () => {
    const p1 = point(ZONE, 1);
    const p2 = point(FAR, 60);
    const p3 = point(FAR, 90);
    const uncertain = point({ lat: ZONE.lat + 0.00185, lng: ZONE.lng }, 100, { accuracy: 60 }); // ~205 m, straddles the edge
    const p4 = point(ZONE, 150);
    const offSession = point(ZONE, -86400 * 2);
    const res = await api().post("/api/v1/locations/batch").set(auth(S.emp_at)).send({ points: [p1, p2, p3, uncertain, p4, offSession] });
    expect(res.status).toBe(200);
    expect(res.body.accepted).toBe(5);
    expect(res.body.rejected).toEqual([{ clientId: offSession.clientId, reason: "outside_work_session" }]);
    expect(res.body.acked).toHaveLength(6);
    const again = await api().post("/api/v1/locations/batch").set(auth(S.emp_at)).send({ points: [p1, p2] });
    expect(again.body.accepted).toBe(0);
    expect(again.body.duplicates).toBe(2);
    const ev = await api().get("/api/v1/geofence/events").set(auth(S.owner));
    const types = ev.body.items.map((e: { type: string; source: string }) => `${e.type}:${e.source}`).sort();
    expect(types).toEqual(["enter:check_in", "enter:server", "exit:server"]);
    await new Promise((r) => setTimeout(r, 300));
    expect(events["employee:location"]?.length).toBeGreaterThan(0);
    expect(events["employee:zone-exit"]?.length).toBe(1);
  });

  it("13. the live map shows a fresh, honest position", async () => {
    const res = await api().get("/api/v1/tracking/live").set(auth(S.owner));
    expect(res.status).toBe(200);
    const row = res.body.items.find((x: { employeeId: string }) => x.employeeId === S.emp);
    expect(row.attendanceState).toBe("checked_in");
    expect(row.freshness).toBe("live");
    expect(row.zone?.name).toBe("HQ");
    expect(row.location.lat).toBeCloseTo(ZONE.lat, 4);
  });

  it("14. tracking interruptions are reported with the reason and resolved", async () => {
    const lost = await api().post("/api/v1/tracking/heartbeat").set(auth(S.emp_at)).send({ locationPermission: "denied", gpsEnabled: true, serviceRunning: true });
    expect(lost.body.session.state).toBe("permission_lost");
    const live = await api().get("/api/v1/tracking/live").set(auth(S.owner));
    const row = live.body.items.find((x: { employeeId: string }) => x.employeeId === S.emp);
    expect(row.trackingState).toBe("permission_lost");
    expect(row.freshness).not.toBe("live");
    const ok = await api().post("/api/v1/tracking/heartbeat").set(auth(S.emp_at)).send({ locationPermission: "precise", backgroundPermission: true, gpsEnabled: true, serviceRunning: true });
    expect(ok.body.session.state).toBe("active");
    const notes = await api().get("/api/v1/notifications").set(auth(S.owner));
    expect(notes.body.items.some((n: { type: string }) => n.type === "tracking_interrupted")).toBe(true);
    // A silent phone becomes "interrupted: no_updates" — never shown as live.
    await TrackingSession.updateOne({ employeeId: S.emp, stoppedAt: null }, { $set: { lastLocationAt: new Date(Date.now() - 3600_000), lastHeartbeatAt: new Date(Date.now() - 3600_000), startedAt: new Date(Date.now() - 7200_000) } });
    expect(await staleSessionSweep()).toBe(1);
    const s = await TrackingSession.findOne({ employeeId: S.emp, stoppedAt: null }).lean();
    expect(s?.state).toBe("interrupted");
    expect(s?.interruptions.at(-1)?.reason).toBe("no_updates");
    const back = await api().post("/api/v1/locations/batch").set(auth(S.emp_at)).send({ points: [point(ZONE, 170)] });
    expect(back.body.accepted).toBe(1);
    expect((await TrackingSession.findOne({ employeeId: S.emp, stoppedAt: null }).lean())?.state).toBe("active");
  });

  it("15. breaks start and end, with validation", async () => {
    // Breaks are opt-in: refused until the owner turns them on.
    const before = await api().post("/api/v1/breaks/start").set(auth(S.emp_at)).send({ type: "lunch", ...ZONE });
    expect(before.status).toBe(403);
    expect(before.body.error.code).toBe("FEATURE_DISABLED");
    expect((await api().patch("/api/v1/settings/features").set(auth(S.owner)).send({ breaks: true })).status).toBe(200);
    const bad = await api().post("/api/v1/breaks/start").set(auth(S.emp_at)).send({ type: "nap" });
    expect(bad.status).toBe(400);
    const s = await api().post("/api/v1/breaks/start").set(auth(S.emp_at)).send({ type: "lunch", ...ZONE });
    expect(s.status).toBe(201);
    expect(s.body.attendance.state).toBe("on_break");
    const dbl = await api().post("/api/v1/breaks/start").set(auth(S.emp_at)).send({ type: "tea" });
    expect(dbl.status).toBe(409);
    const e = await api().post("/api/v1/breaks/end").set(auth(S.emp_at)).send({ ...ZONE });
    expect(e.status).toBe(200);
    expect(e.body.attendance.state).toBe("open");
  });

  it("16. today's view for the app uses the server clock", async () => {
    const res = await api().get("/api/v1/attendance/today").set(auth(S.emp_at));
    expect(res.status).toBe(200);
    expect(res.body.attendance.state).toBe("open");
    expect(res.body.breaks).toHaveLength(1);
    expect(res.body.breakTypes).toContain("lunch");
    expect(Math.abs(new Date(res.body.serverTime).getTime() - Date.now())).toBeLessThan(5000);
  });

  it("17. checks out; worked time and status are computed on the server", async () => {
    const res = await api().post("/api/v1/attendance/check-out").set(auth(S.emp_at)).send({ ...ZONE, accuracy: 15 });
    expect(res.status).toBe(200);
    expect(res.body.attendance.state).toBe("closed");
    expect(res.body.attendance.status).toBe("absent"); // minutes worked, below the minimum
    const again = await api().post("/api/v1/attendance/check-out").set(auth(S.emp_at)).send({ ...ZONE });
    expect(again.status).toBe(409);
    const after = await api().post("/api/v1/locations/batch").set(auth(S.emp_at)).send({ points: [point(ZONE, 120)] });
    expect(after.body.accepted).toBe(0); // no tracking after work
    expect(after.body.rejected[0].reason).toBe("outside_work_session");
  });

  it("17b. checking in again after check-out needs a reason, keeps the first check-in and does not count the gap", async () => {
    const first = (await Attendance.findOne({ employeeId: S.emp }).lean())!;
    const noReason = await api().post("/api/v1/attendance/check-in").set(auth(S.emp_at)).send({ ...ZONE, accuracy: 12 });
    expect(noReason.status).toBe(409);
    expect(noReason.body.error.code).toBe("RECHECKIN_REASON_REQUIRED");
    const again = await api().post("/api/v1/attendance/check-in").set(auth(S.emp_at))
      .send({ ...ZONE, accuracy: 12, resume: { reason: "called_back", note: "Customer asked for a second visit" } });
    expect(again.status).toBe(201);
    expect(again.body.attendance.state).toBe("open");
    expect(new Date(again.body.attendance.checkIn.at).getTime()).toBe(new Date(first.checkIn!.at!).getTime());
    expect(again.body.attendance.resumes).toHaveLength(1);
    expect(again.body.attendance.checkOut ?? null).toBeNull();
    const out = await api().post("/api/v1/attendance/check-out").set(auth(S.emp_at)).send({ ...ZONE, accuracy: 15 });
    expect(out.status).toBe(200);
    expect(out.body.attendance.state).toBe("closed");

    // The owner can turn it off; then a second check-in is refused outright.
    const off = await api().patch("/api/v1/settings/features").set(auth(S.owner)).send({ recheckIn: false, breaks: false });
    expect(off.status).toBe(200);
    const refused = await api().post("/api/v1/attendance/check-in").set(auth(S.emp_at))
      .send({ ...ZONE, accuracy: 12, resume: { reason: "more_work", note: "one more task" } });
    expect(refused.body.error.code).toBe("ALREADY_CHECKED_OUT");
    const brk = await api().post("/api/v1/breaks/start").set(auth(S.emp_at)).send({ ...ZONE, type: "lunch" });
    expect(brk.status).toBe(403);
    expect(brk.body.error.code).toBe("FEATURE_DISABLED");
    const today = await api().get("/api/v1/attendance/today").set(auth(S.emp_at));
    expect(today.body.features).toMatchObject({ breaks: false, recheckIn: false, leaves: true, missedCheckInAlarmMinutes: 15 });
    await api().patch("/api/v1/settings/features").set(auth(S.owner)).send({ recheckIn: true, breaks: true });
  });

  it("18. location history: route, gaps, distance, zone events (audited)", async () => {
    const date = (await Attendance.findOne({ employeeId: S.emp }).lean())!.date;
    const res = await api().get(`/api/v1/locations/history?employeeId=${S.emp}&date=${date}`).set(auth(S.owner));
    expect(res.status).toBe(200);
    expect(res.body.points.length).toBe(6);
    // 2 km out; the 1.8 km "jump" in 10 s (180 m/s) is treated as a GPS glitch and not counted.
    expect(res.body.distanceMeters).toBeGreaterThan(2000);
    expect(res.body.distanceMeters).toBeLessThan(2500);
    expect(res.body.zoneEvents.length).toBe(4); // 3 + the "enter" stamped when checking in again (17b)
    expect(await AuditLog.exists({ action: "history.view" })).toBeTruthy();
    const csv = await api().get(`/api/v1/locations/history/export?employeeId=${S.emp}&date=${date}`).set(auth(S.owner));
    expect(csv.status).toBe(200);
    expect(csv.text.split("\n")[0]).toMatch(/^time,latitude/);
    const tl = await api().get(`/api/v1/activity?employeeId=${S.emp}&date=${date}`).set(auth(S.owner));
    const kinds = tl.body.events.map((e: { type: string }) => e.type);
    expect(kinds).toEqual(expect.arrayContaining(["check_in", "check_out", "break_start", "break_end", "zone_exit", "zone_enter", "tracking_interrupted"]));
  });

  it("19. correction request → approval updates the day and is audited", async () => {
    const att = (await Attendance.findOne({ employeeId: S.emp }).lean())!;
    const out = new Date(att.checkIn!.at!.getTime() + 9 * 3600_000);
    const req1 = await api().post("/api/v1/attendance/corrections").set(auth(S.emp_at)).send({ date: att.date, requestedCheckOut: out.toISOString(), reason: "Forgot to check out at 6:30" });
    expect(req1.status).toBe(201);
    const list = await api().get("/api/v1/attendance/corrections/list?status=pending").set(auth(S.owner));
    expect(list.body.items).toHaveLength(1);
    const ok = await api().post(`/api/v1/attendance/corrections/${req1.body.correction._id}/approve`).set(auth(S.owner)).send({ note: "ok" });
    expect(ok.status).toBe(200);
    const after = (await Attendance.findById(att._id).lean())!;
    expect(after.workedMinutes).toBeGreaterThanOrEqual(480);
    expect(["present", "late"]).toContain(after.status);
    expect(await AuditLog.exists({ action: "attendance.correction_applied" })).toBeTruthy();
  });

  it("20. leave: apply with balance, approve, register shows it", async () => {
    const from = now.plus({ days: 1 }).toISODate()!;
    const to = now.plus({ days: 7 }).toISODate()!;
    const res = await api().post("/api/v1/leaves").set(auth(S.emp_at)).send({ type: "casual", from, to, reason: "Family function" });
    expect(res.status).toBe(201);
    expect(res.body.leave.days).toBeGreaterThan(0);
    const overlap = await api().post("/api/v1/leaves").set(auth(S.emp_at)).send({ type: "sick", from, to: from, reason: "dup" });
    expect(overlap.status).toBe(409);
    const ap = await api().post(`/api/v1/leaves/${res.body.leave._id}/approve`).set(auth(S.owner)).send({});
    expect(ap.status).toBe(200);
    const mine = await api().get("/api/v1/leaves/me").set(auth(S.emp_at));
    const casual = mine.body.balances.find((b: { type: string }) => b.type === "casual");
    expect(casual.used).toBe(res.body.leave.days);
    const reg = await api().get(`/api/v1/attendance/daily?date=${from}`).set(auth(S.owner));
    expect(reg.body.rows.find((r: { employee: { _id: string } }) => r.employee._id === S.emp).status).toBe("on_leave");
  });

  it("21. dashboard and reports (json, csv, xlsx, pdf)", async () => {
    const d = await api().get("/api/v1/dashboard").set(auth(S.owner));
    expect(d.status).toBe(200);
    expect(d.body.counts.total).toBe(1);
    expect(d.body.trend).toHaveLength(14);
    for (const type of ["attendance", "summary", "late", "breaks", "zones", "distance", "leaves"]) {
      const r = await api().get(`/api/v1/reports/${type}?from=${now.minus({ days: 2 }).toISODate()}&to=${now.plus({ days: 8 }).toISODate()}`).set(auth(S.owner));
      expect(r.status, type).toBe(200);
    }
    const csv = await api().get(`/api/v1/reports/attendance?format=csv`).set(auth(S.owner));
    expect(csv.headers["content-type"]).toMatch(/text\/csv/);
    const xlsx = await api().get(`/api/v1/reports/summary?format=xlsx`).set(auth(S.owner)).buffer(true).parse((res, cb) => { const b: Buffer[] = []; res.on("data", (c: Buffer) => b.push(c)); res.on("end", () => cb(null, Buffer.concat(b))); });
    expect(xlsx.status).toBe(200);
    expect((xlsx.body as Buffer).subarray(0, 2).toString()).toBe("PK");
    const pdf = await api().get(`/api/v1/reports/zones?format=pdf`).set(auth(S.owner)).buffer(true).parse((res, cb) => { const b: Buffer[] = []; res.on("data", (c: Buffer) => b.push(c)); res.on("end", () => cb(null, Buffer.concat(b))); });
    expect((pdf.body as Buffer).subarray(0, 4).toString()).toBe("%PDF");
  });

  it("22. isolation: supervisor scope, other tenants, permissions, refresh reuse, super admin", async () => {
    // A second employee outside the supervisor's team.
    const e2 = await api().post("/api/v1/employees").set(auth(S.owner)).send({ name: "Meera Sales", code: "EMP002", email: "meera@acme.test" });
    expect(e2.status).toBe(201);
    // Supervisor over Ravi only.
    const sup = await api().post("/api/v1/users").set(auth(S.owner)).send({ name: "Sam Supervisor", email: "sam@acme.test", role: "supervisor" });
    expect(sup.status).toBe(201);
    await api().post("/api/v1/employees/activate").send({ token: tokenFrom(sup.body.invitation.link), password: "Super@1234", confirmPassword: "Super@1234" });
    await api().put(`/api/v1/users/${sup.body.user._id}/team`).set(auth(S.owner)).send({ employeeIds: [S.emp] });
    const sl = await api().post("/api/v1/auth/login").send({ identifier: "sam@acme.test", password: "Super@1234" });
    const supT = sl.body.accessToken;
    const list = await api().get("/api/v1/employees").set(auth(supT));
    expect(list.body.items.map((x: { code: string }) => x.code)).toEqual(["EMP001"]);
    const other = await api().get(`/api/v1/employees/${e2.body.employee._id}`).set(auth(supT));
    expect(other.status).toBe(403);
    const mk = await api().post("/api/v1/employees").set(auth(supT)).send({ name: "Nope", code: "X1", email: "n@acme.test" });
    expect(mk.status).toBe(403);
    const settingsWrite = await api().patch("/api/v1/settings/tracking").set(auth(supT)).send({ movingIntervalSec: 20 });
    expect(settingsWrite.status).toBe(403);

    // A different company sees nothing of Acme.
    const b = await api().post("/api/v1/auth/company/register").send({
      companyName: "Beta Logistics", companyEmail: "ops@beta.test", companyPhone: "9100000001", ownerName: "Bob Beta", ownerEmail: "bob@beta.test",
      ownerPhone: "9100000002", password: "Owner@1234", confirmPassword: "Owner@1234",
    });
    const bt = b.body.accessToken;
    expect((await api().get(`/api/v1/employees/${S.emp}`).set(auth(bt))).status).toBe(404);
    expect((await api().get("/api/v1/employees").set(auth(bt))).body.items).toHaveLength(0);
    expect((await api().get("/api/v1/tracking/live").set(auth(bt))).body.items).toHaveLength(0);
    expect((await api().get(`/api/v1/locations/history?employeeId=${S.emp}`).set(auth(bt))).status).toBe(404);
    const crossZone = await api().patch(`/api/v1/zones/${S.zone}`).set(auth(bt)).send({ name: "hijack" });
    expect(crossZone.status).toBe(404);
    // Employees cannot use owner endpoints.
    expect((await api().get("/api/v1/employees").set(auth(S.emp_at))).status).toBe(403);
    // Injection-shaped input is neutralised.
    const inj = await api().post("/api/v1/auth/login").send({ identifier: { $ne: null }, password: { $ne: null } });
    expect(inj.status).toBe(400);

    // Refresh rotation: re-using a rotated token revokes the whole family.
    const r1 = await api().post("/api/v1/auth/refresh").send({ refreshToken: S.emp_rt });
    expect(r1.status).toBe(200);
    expect(r1.body.refreshToken).not.toBe(S.emp_rt);
    const reuse = await api().post("/api/v1/auth/refresh").send({ refreshToken: S.emp_rt });
    expect(reuse.status).toBe(401);
    const r2 = await api().post("/api/v1/auth/refresh").send({ refreshToken: r1.body.refreshToken });
    expect(r2.status).toBe(401);

    // Super admin: suspend Beta — its sessions stop working at once.
    await User.create({ role: "super_admin", name: "Root", email: "root@chefotech.test", passwordHash: await bcrypt.hash("Root@12345", 4), status: "active" });
    const sa = (await api().post("/api/v1/auth/login").send({ identifier: "root@chefotech.test", password: "Root@12345" })).body.accessToken;
    const cos = await api().get("/api/v1/admin/companies").set(auth(sa));
    expect(cos.body.total).toBe(2);
    const beta = cos.body.items.find((c: { name: string }) => c.name === "Beta Logistics");
    const sus = await api().patch(`/api/v1/admin/companies/${beta._id}/status`).set(auth(sa)).send({ status: "suspended", reason: "Testing suspension" });
    expect(sus.status).toBe(200);
    const blocked = await api().get("/api/v1/dashboard").set(auth(bt));
    expect(blocked.status).toBe(403);
    expect(blocked.body.error.code).toBe("COMPANY_SUSPENDED");
    // Super admin history access needs a reason and is audited.
    const noReason = await api().post(`/api/v1/admin/companies/${(await User.findOne({ email: "asha@acme.test" }))!.companyId}/history-access`).set(auth(sa)).send({ employeeId: S.emp, date: now.toISODate(), reason: "x" });
    expect(noReason.status).toBe(400);
    expect((await api().get("/api/v1/admin/companies").set(auth(S.owner))).status).toBe(403);
  });

  it("auto-checkout closes a forgotten day as incomplete, never as a full day", async () => {
    // Meera: activate, consent, check in, then forget to check out.
    const e2 = await User.findOne({ email: "meera@acme.test" });
    const inv = await api().post("/api/v1/employees/invite").set(auth(S.owner)).send({ employeeId: String(e2!.employeeId) });
    await api().post("/api/v1/employees/activate").send({ token: tokenFrom(inv.body.invitation.link), password: "Field@1234", confirmPassword: "Field@1234" });
    const t = (await api().post("/api/v1/auth/login").send({ identifier: "meera@acme.test", password: "Field@1234", platform: "android" })).body.accessToken;
    await api().post("/api/v1/me/consent").set(auth(t)).send({ accepted: true });
    const ci = await api().post("/api/v1/attendance/check-in").set(auth(t)).send({ ...ZONE, accuracy: 10 });
    expect(ci.status).toBe(201);
    await Attendance.updateOne({ _id: ci.body.attendance._id }, { $set: { "checkIn.at": new Date(Date.now() - 20 * 3600_000) } });
    expect(await autoCheckoutSweep()).toBe(1);
    const a = (await Attendance.findById(ci.body.attendance._id).lean())!;
    expect(a.status).toBe("incomplete");
    expect(a.flags).toContain("auto_closed_missing_checkout");
    sock?.close();
  });
});
