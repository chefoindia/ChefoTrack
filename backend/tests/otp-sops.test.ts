/* Four-digit e-mail codes (verification, forgot password, first-time activation) and SOPs. */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import { env } from "../src/config/env";
import { connectDatabase } from "../src/database/connect";
import { createApp } from "../src/app";
import { Attendance, BreakRecord, Employee, EmailCode, Notification, Shift, User } from "../src/models";
import { longBreakSweep, notCheckedInSweep } from "../src/jobs";
import { BILLABLE } from "../src/modules/billing/billing.service";
import { DateTime } from "luxon";

const app = createApp();
const api = () => request(app);
const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
const S: Record<string, string> = {};
const wrong = (c: string) => String((Number(c) + 1) % 10000).padStart(4, "0");

beforeAll(async () => {
  await connectDatabase(env.MONGODB_URI);
  await mongoose.connection.db!.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
});

afterAll(async () => {
  await mongoose.connection.db?.dropDatabase().catch(() => undefined);
  await mongoose.disconnect();
});

describe("e-mail codes", () => {
  it("registration e-mails a 4-digit verification code that verifies the owner", async () => {
    const res = await api().post("/api/v1/auth/company/register").send({
      companyName: "Codes Ltd", companyEmail: "ops@codes.test", companyPhone: "9100000001",
      ownerName: "Olga Owner", ownerEmail: "olga@codes.test", ownerPhone: "9100000002",
      password: "Owner@1234", confirmPassword: "Owner@1234",
    });
    expect(res.status).toBe(201);
    expect(res.body.devVerificationCode).toMatch(/^\d{4}$/);
    S.owner = res.body.accessToken;
    const code = res.body.devVerificationCode as string;

    const bad = await api().post("/api/v1/auth/verify-email/code").set(auth(S.owner)).send({ code: wrong(code) });
    expect(bad.status).toBe(400);
    expect(bad.body.error.code).toBe("OTP_INVALID");
    expect(bad.body.error.details.attemptsLeft).toBe(4);

    // Asking again within a minute sends nothing new; the first code still works.
    const again = await api().post("/api/v1/auth/verify-email/send").set(auth(S.owner));
    expect(again.status).toBe(200);
    expect(again.body.devCode).toBeUndefined();

    const ok = await api().post("/api/v1/auth/verify-email/code").set(auth(S.owner)).send({ code });
    expect(ok.status).toBe(200);
    const me = await api().get("/api/v1/auth/me").set(auth(S.owner));
    expect(me.body.user.emailVerifiedAt).toBeTruthy();
    expect(me.body.company.emailVerifiedAt).toBeTruthy();

    const reuse = await api().post("/api/v1/auth/verify-email/code").set(auth(S.owner)).send({ code });
    expect(reuse.body.error.code).toBe("OTP_EXPIRED");
  });

  it("unknown e-mails get the same answer and no code", async () => {
    const res = await api().post("/api/v1/auth/otp/request").send({ email: "nobody@codes.test" });
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.devCode).toBeUndefined();
  });

  it("an invited employee activates from the app with a code, then signs in by e-mail", async () => {
    const emp = await api().post("/api/v1/employees").set(auth(S.owner)).send({ name: "Esha Field", code: "E1", email: "esha@codes.test", sendInvite: true });
    expect(emp.status).toBe(201);
    S.empId = emp.body.employee._id;

    const before = await api().post("/api/v1/auth/login").send({ identifier: "esha@codes.test", password: "Whatever1", platform: "android" });
    // No password yet: the app is told to use the invitation, not "wrong password".
    expect(before.status).toBe(403);
    expect(before.body.error.code).toBe("NOT_ACTIVATED");

    const req1 = await api().post("/api/v1/auth/otp/request").send({ email: "esha@codes.test", purpose: "activate" });
    const code = req1.body.devCode as string;
    expect(code).toMatch(/^\d{4}$/);
    expect(req1.body).toMatchObject({ expiresInSeconds: 600, resendAfterSeconds: 60 });

    const v = await api().post("/api/v1/auth/otp/verify").send({ email: "esha@codes.test", code });
    expect(v.status).toBe(200);
    expect(v.body.resetToken).toBeTruthy();

    const weak = await api().post("/api/v1/auth/reset-password").send({ token: v.body.resetToken, password: "short", confirmPassword: "short" });
    expect(weak.status).toBe(400);
    const set = await api().post("/api/v1/auth/reset-password").send({ token: v.body.resetToken, password: "Field@1234", confirmPassword: "Field@1234" });
    expect(set.status).toBe(200);
    expect(set.body.role).toBe("employee");

    const login = await api().post("/api/v1/auth/login").send({ identifier: "esha@codes.test", password: "Field@1234", platform: "android", deviceId: "dev-1" });
    expect(login.status).toBe(200);
    expect(login.body.employee.status).toBe("active");
    expect(login.body.user.emailVerifiedAt).toBeTruthy();
    S.emp = login.body.accessToken;
    S.empRefresh = login.body.refreshToken;

    // The reset token is single-use.
    const replay = await api().post("/api/v1/auth/reset-password").send({ token: v.body.resetToken, password: "Field@9999", confirmPassword: "Field@9999" });
    expect(replay.status).toBe(400);
  });

  it("five wrong codes kill the code; a reset signs out other sessions", async () => {
    await EmailCode.deleteMany({}); // skip the 60 s resend wait
    const r = await api().post("/api/v1/auth/otp/request").send({ email: "esha@codes.test" });
    const code = r.body.devCode as string;
    for (let i = 4; i >= 1; i--) {
      const b = await api().post("/api/v1/auth/otp/verify").send({ email: "esha@codes.test", code: wrong(code) });
      expect(b.body.error).toMatchObject({ code: "OTP_INVALID", details: { attemptsLeft: i } });
    }
    const fifth = await api().post("/api/v1/auth/otp/verify").send({ email: "esha@codes.test", code: wrong(code) });
    expect(fifth.body.error.code).toBe("OTP_EXPIRED");
    const dead = await api().post("/api/v1/auth/otp/verify").send({ email: "esha@codes.test", code });
    expect(dead.body.error.code).toBe("OTP_EXPIRED");

    await EmailCode.deleteMany({});
    const r2 = await api().post("/api/v1/auth/otp/request").send({ email: "esha@codes.test" });
    const v = await api().post("/api/v1/auth/otp/verify").send({ email: "esha@codes.test", code: r2.body.devCode });
    await api().post("/api/v1/auth/reset-password").send({ token: v.body.resetToken, password: "Field@5678", confirmPassword: "Field@5678" }).expect(200);
    const refresh = await api().post("/api/v1/auth/refresh").send({ refreshToken: S.empRefresh });
    expect(refresh.status).toBe(401);
    const login = await api().post("/api/v1/auth/login").send({ identifier: "esha@codes.test", password: "Field@5678", platform: "android" });
    expect(login.status).toBe(200);
    S.emp = login.body.accessToken;
  });

  it("codes are stored hashed", async () => {
    const u = await User.findOne({ email: "esha@codes.test" }).lean();
    await EmailCode.deleteMany({});
    const r = await api().post("/api/v1/auth/otp/request").send({ email: "esha@codes.test" });
    const row = await EmailCode.findOne({ userId: u!._id }).lean();
    expect(row!.codeHash).not.toContain(r.body.devCode);
    expect(row!.codeHash).toHaveLength(64);
  });
});

describe("SOPs", () => {
  it("owner drafts, publishes, employee reads and acknowledges; edits ask again", async () => {
    const draft = await api().post("/api/v1/sops").set(auth(S.owner)).send({ title: "Site safety", category: "Safety", body: "Wear a helmet.\nSign the register." });
    expect(draft.status).toBe(201);
    expect(draft.body.sop.status).toBe("draft");
    const id = draft.body.sop._id;

    // Drafts are invisible to employees and employees cannot use staff routes.
    expect((await api().get("/api/v1/me/sops").set(auth(S.emp))).body.items).toHaveLength(0);
    expect((await api().get("/api/v1/sops").set(auth(S.emp))).status).toBe(403);

    const pub = await api().post(`/api/v1/sops/${id}/publish`).set(auth(S.owner));
    expect(pub.body.sop.status).toBe("published");
    const note = await Notification.findOne({ type: "sop.published" }).lean();
    expect(note?.data).toMatchObject({ sopId: id });

    const mine = await api().get("/api/v1/me/sops").set(auth(S.emp));
    expect(mine.body.items[0]).toMatchObject({ _id: id, acknowledged: false, requireAck: true, version: 1 });
    const one = await api().get(`/api/v1/me/sops/${id}`).set(auth(S.emp));
    expect(one.body.sop.body).toContain("helmet");
    await api().post(`/api/v1/me/sops/${id}/ack`).set(auth(S.emp)).expect(200);
    await api().post(`/api/v1/me/sops/${id}/ack`).set(auth(S.emp)).expect(200); // idempotent

    const list = await api().get("/api/v1/sops").set(auth(S.owner));
    expect(list.body.items[0]).toMatchObject({ ackCount: 1, audienceCount: 1 });
    const detail = await api().get(`/api/v1/sops/${id}`).set(auth(S.owner));
    expect(detail.body.acknowledged).toHaveLength(1);
    expect(detail.body.pending).toHaveLength(0);

    const edit = await api().patch(`/api/v1/sops/${id}`).set(auth(S.owner)).send({ body: "Wear a helmet and boots." });
    expect(edit.body.sop.version).toBe(2);
    expect((await api().get("/api/v1/me/sops").set(auth(S.emp))).body.items[0].acknowledged).toBe(false);

    const cats = await api().get("/api/v1/sops/categories").set(auth(S.owner));
    expect(cats.body.items).toEqual(["Safety"]);

    expect((await api().delete(`/api/v1/sops/${id}`).set(auth(S.owner))).body.error.code).toBe("SOP_NOT_DRAFT");
    await api().post(`/api/v1/sops/${id}/archive`).set(auth(S.owner)).expect(200);
    expect((await api().get(`/api/v1/me/sops/${id}`).set(auth(S.emp))).status).toBe(404);
  });

  it("department audience limits who sees a SOP", async () => {
    const d = await api().post("/api/v1/settings/departments").set(auth(S.owner)).send({ name: "Warehouse" });
    expect(d.status).toBe(201);
    const depId = (d.body.department ?? d.body.item ?? d.body)._id;
    const s = await api().post("/api/v1/sops").set(auth(S.owner)).send({ title: "Forklift rules", body: "Only trained staff.", audience: { all: false, departmentIds: [depId] }, publish: true });
    expect(s.status).toBe(201);
    expect((await api().get("/api/v1/me/sops").set(auth(S.emp))).body.items.map((x: { _id: string }) => x._id)).not.toContain(s.body.sop._id);
    await api().patch(`/api/v1/employees/${S.empId}`).set(auth(S.owner)).send({ departmentId: depId }).expect(200);
    expect((await api().get("/api/v1/me/sops").set(auth(S.emp))).body.items.map((x: { _id: string }) => x._id)).toContain(s.body.sop._id);
    const bad = await api().post("/api/v1/sops").set(auth(S.owner)).send({ title: "Nobody", body: "x", audience: { all: false, departmentIds: [] } });
    expect(bad.status).toBe(400);
  });
});

describe("help & support", () => {
  it("an employee's deletion request reaches the owner", async () => {
    const r = await api().post("/api/v1/me/support").set(auth(S.emp)).send({ subject: "Please delete my account", message: "I left the company.", kind: "account_deletion" });
    expect(r.status).toBe(201);
    expect(r.body.request.kind).toBe("account_deletion");
    const owner = await User.findOne({ email: "olga@codes.test" }).lean();
    const n = await Notification.findOne({ userId: owner!._id, type: "support.request" }).lean();
    expect(n?.title).toMatch(/delete their account/);
  });
});

describe("billing follows who can sign in", () => {
  const billable = async (id: string) => !!(await Employee.exists({ _id: id, ...BILLABLE }));

  it("a password reset stops billing until the new password is set", async () => {
    expect(await billable(S.empId)).toBe(true);
    const r = await api().post(`/api/v1/employees/${S.empId}/reset-password`).set(auth(S.owner));
    expect(r.status).toBe(200);
    expect((await Employee.findById(S.empId).lean())!.status).toBe("invited");
    expect(await billable(S.empId)).toBe(false);
    const token = new URL(r.body.invitation.link).searchParams.get("token");
    await api().post("/api/v1/employees/activate").send({ token, password: "Field@2468", confirmPassword: "Field@2468" }).expect(200);
    expect(await billable(S.empId)).toBe(true);
  });

  it("activating someone who never set a password leaves them invited, not billed", async () => {
    const e = await api().post("/api/v1/employees").set(auth(S.owner)).send({ name: "Nina New", code: "E9", email: "nina@codes.test", sendInvite: true });
    expect(e.status).toBe(201);
    const id = e.body.employee._id;
    await api().patch(`/api/v1/employees/${id}/status`).set(auth(S.owner)).send({ status: "suspended" }).expect(200);
    const back = await api().patch(`/api/v1/employees/${id}/status`).set(auth(S.owner)).send({ status: "active" });
    expect(back.status).toBe(200);
    expect(back.body.employee.status).toBe("invited");
    expect(await billable(id)).toBe(false);
  });
});

describe("not-checked-in alert", () => {
  // The sweep only speaks once the shift's grace has passed, so the shift is moved to have started two
  // hours ago. Skipped in the first hours after midnight, when that would be yesterday.
  const now = DateTime.now().setZone("Asia/Kolkata");
  it.skipIf(now.hour < 3 || now.hour > 21)("goes out once a day even with in-app notifications off for it", async () => {
    await api().patch("/api/v1/settings/notifications").set(auth(S.owner)).send({ notCheckedIn: { inApp: false, email: true } }).expect(200);
    const owner = await User.findOne({ email: "olga@codes.test" }).lean();
    await Shift.updateMany({ companyId: owner!.companyId }, { $set: { start: now.minus({ hours: 2 }).toFormat("HH:mm"), end: now.plus({ hours: 2 }).toFormat("HH:mm"), workingDays: [1, 2, 3, 4, 5, 6, 7] } });
    expect(await notCheckedInSweep()).toBeGreaterThanOrEqual(1);
    expect(await notCheckedInSweep()).toBe(0);
    expect(await notCheckedInSweep()).toBe(0);
  });
});

describe("long breaks and the audit log", () => {
  it("a break past the limit is reported once to the owner", async () => {
    await api().patch("/api/v1/settings/breaks").set(auth(S.owner)).send({ longBreakAlertMinutes: 30 }).expect(200);
    const emp = await Employee.findById(S.empId).lean();
    const att = await Attendance.create({ companyId: emp!.companyId, employeeId: emp!._id, date: "2026-01-05", state: "on_break" });
    const b = await BreakRecord.create({ companyId: emp!.companyId, employeeId: emp!._id, attendanceId: att._id, type: "lunch", startAt: new Date(Date.now() - 40 * 60_000) });
    expect(await longBreakSweep()).toBe(1);
    expect(await longBreakSweep()).toBe(0);
    const owner = await User.findOne({ email: "olga@codes.test" }).lean();
    const n = await Notification.findOne({ userId: owner!._id, type: "long_break" }).lean();
    expect(n?.title).toMatch(/on a break for 4\d minutes/);
    // A short break is left alone.
    await BreakRecord.create({ companyId: emp!.companyId, employeeId: emp!._id, attendanceId: att._id, type: "tea", startAt: new Date(Date.now() - 5 * 60_000) });
    expect(await longBreakSweep()).toBe(0);
    await BreakRecord.deleteMany({ _id: { $ne: null }, attendanceId: att._id });
    await Attendance.deleteOne({ _id: att._id });
    expect(b._id).toBeTruthy();
  });

  it("the Settings filter in the audit log finds settings changes", async () => {
    const r = await api().get("/api/v1/audit?entity=Settings").set(auth(S.owner));
    expect(r.status).toBe(200);
    expect(r.body.items.length).toBeGreaterThan(0);
    expect(r.body.items.every((a: { entity: string }) => ["CompanySettings", "BizSettings", "Company"].includes(a.entity))).toBe(true);
  });
});
