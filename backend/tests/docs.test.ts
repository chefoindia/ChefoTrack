/* Documentation Centre API: public article list, feedback and search logging, and the
   super-admin editor (drafts, versions, publish, schedule, review, restore, take down,
   insights, media links). Runs against the _test database. */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { env } from "../src/config/env";
import { connectDatabase } from "../src/database/connect";
import { createApp } from "../src/app";
import { User } from "../src/models";

const app = createApp();
const api = () => request(app);
const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
let sa = "";
let owner = "";

const article = {
  title: "Night shifts",
  slug: "shifts/night-shifts",
  category: "shifts",
  description: "How shifts that cross midnight are counted.",
  audience: ["owner"],
  keywords: ["overnight"],
  body: "## What it does\n\nA shift from 22:00 to 06:00 counts on the day it starts.",
  note: "First draft",
};

beforeAll(async () => {
  await connectDatabase(env.MONGODB_URI);
  await mongoose.connection.db!.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
  await User.create({ role: "super_admin", name: "Root", email: "root@chefotech.test", passwordHash: await bcrypt.hash("Root@12345", 4), status: "active" });
  sa = (await api().post("/api/v1/auth/login").send({ identifier: "root@chefotech.test", password: "Root@12345" })).body.accessToken;
  const r = await api().post("/api/v1/auth/company/register").send({
    companyName: "Docs Co", companyEmail: "office@docs.test", companyPhone: "9000000301",
    ownerName: "Dee Owner", ownerEmail: "dee@docs.test", ownerPhone: "9000000302",
    password: "Owner@1234", confirmPassword: "Owner@1234",
  });
  owner = r.body.accessToken;
});

afterAll(async () => {
  await mongoose.connection.db?.dropDatabase().catch(() => undefined);
  await mongoose.disconnect();
});

describe("docs", () => {
  it("1. only ChefoTech super admins can use the editor", async () => {
    expect((await api().get("/api/v1/admin/docs/articles")).status).toBe(401);
    expect((await api().get("/api/v1/admin/docs/articles").set(auth(owner))).status).toBe(403);
    expect((await api().put("/api/v1/admin/docs/articles/night-shifts").set(auth(owner)).send(article)).status).toBe(403);
    expect((await api().get("/api/v1/admin/docs/articles").set(auth(sa))).status).toBe(200);
  });

  it("2. a draft is private; every save is a new version", async () => {
    const a = await api().put("/api/v1/admin/docs/articles/night-shifts").set(auth(sa)).send(article);
    expect(a.status).toBe(200);
    expect(a.body.article.version).toBe(1);
    expect(a.body.article.status).toBe("draft");
    expect(a.body.article.author).toBe("Root");
    const b = await api().put("/api/v1/admin/docs/articles/night-shifts").set(auth(sa)).send({ ...article, body: `${article.body}\n\nSecond paragraph.`, note: "More" });
    expect(b.body.article.version).toBe(2);
    const pub = await api().get("/api/v1/public/docs/articles");
    expect(pub.body.items).toHaveLength(0);
    const d = await api().get("/api/v1/admin/docs/articles/night-shifts").set(auth(sa));
    expect(d.body.versions.map((v: { version: number }) => v.version)).toEqual([2, 1]);
  });

  it("3. bad input is refused", async () => {
    expect((await api().put("/api/v1/admin/docs/articles/Bad_Id").set(auth(sa)).send(article)).status).toBe(400);
    expect((await api().put("/api/v1/admin/docs/articles/x2").set(auth(sa)).send({ ...article, slug: "no-category" })).status).toBe(400);
    // Another article cannot take the same address.
    const dup = await api().put("/api/v1/admin/docs/articles/other-night").set(auth(sa)).send(article);
    expect(dup.status).toBe(400);
  });

  it("4. publishing shows the published snapshot, not later drafts", async () => {
    const p = await api().post("/api/v1/admin/docs/articles/night-shifts/publish").set(auth(sa)).send({});
    expect(p.status).toBe(200);
    expect(p.body.article.publishedVersion).toBe(2);
    await api().put("/api/v1/admin/docs/articles/night-shifts").set(auth(sa)).send({ ...article, title: "Night shifts (draft title)" });
    const pub = await api().get("/api/v1/public/docs/articles");
    expect(pub.body.items).toHaveLength(1);
    expect(pub.body.items[0].title).toBe("Night shifts");
    expect(pub.body.items[0].version).toBe(2);
    expect(pub.body.items[0].body).toContain("Second paragraph");
  });

  it("5. scheduled publishing waits for its time", async () => {
    await api().put("/api/v1/admin/docs/articles/future-thing").set(auth(sa)).send({ ...article, slug: "shifts/future-thing", title: "Future" });
    const later = new Date(Date.now() + 86400_000).toISOString();
    const p = await api().post("/api/v1/admin/docs/articles/future-thing/publish").set(auth(sa)).send({ publishAt: later });
    expect(p.body.article.publishAt).toBeTruthy();
    const pub = await api().get("/api/v1/public/docs/articles");
    expect(pub.body.items.map((i: { docId: string }) => i.docId)).toEqual(["night-shifts"]);
  });

  it("6. review date is set only by marking reviewed", async () => {
    const before = await api().get("/api/v1/admin/docs/articles/night-shifts").set(auth(sa));
    expect(before.body.article.reviewedAt).toBeNull();
    const r = await api().post("/api/v1/admin/docs/articles/night-shifts/review").set(auth(sa)).send({ reviewer: "Rakesh" });
    expect(r.body.article.reviewer).toBe("Rakesh");
    expect(r.body.article.reviewedAt).toBeTruthy();
  });

  it("7. restore makes the old version the newest draft", async () => {
    const r = await api().post("/api/v1/admin/docs/articles/night-shifts/restore").set(auth(sa)).send({ version: 1 });
    expect(r.status).toBe(200);
    expect(r.body.article.version).toBe(4);
    expect(r.body.article.body).not.toContain("Second paragraph");
    const v = await api().get("/api/v1/admin/docs/articles/night-shifts/versions/4").set(auth(sa));
    expect(v.body.version.note).toBe("Restored version 1");
  });

  it("8. taking a file article off the site lists it as archived", async () => {
    const r = await api().post("/api/v1/admin/docs/articles/what-is-chefotrack/archive").set(auth(sa)).send({ title: "What is ChefoTrack", slug: "getting-started/what-is-chefotrack", category: "getting-started" });
    expect(r.status).toBe(200);
    const pub = await api().get("/api/v1/public/docs/articles");
    expect(pub.body.archived).toContain("what-is-chefotrack");
    const del = await api().delete("/api/v1/admin/docs/articles/what-is-chefotrack").set(auth(sa));
    expect(del.status).toBe(200);
    expect((await api().get("/api/v1/public/docs/articles")).body.archived).not.toContain("what-is-chefotrack");
  });

  it("9. feedback and searches are recorded and summarised", async () => {
    expect((await api().post("/api/v1/public/docs/feedback").send({ docId: "night-shifts", helpful: false, comment: "Need an example with breaks" })).status).toBe(201);
    await api().post("/api/v1/public/docs/feedback").send({ docId: "night-shifts", helpful: true });
    expect((await api().post("/api/v1/public/docs/feedback").send({ docId: "../etc", helpful: true })).status).toBe(400);
    await api().post("/api/v1/public/docs/searches").send({ q: "Salary Slip", results: 0 });
    await api().post("/api/v1/public/docs/searches").send({ q: "night shift", results: 3, picked: "shifts/night-shifts" });
    const i = await api().get("/api/v1/admin/docs/insights").set(auth(sa));
    expect(i.status).toBe(200);
    expect(i.body.feedback[0]).toMatchObject({ _id: "night-shifts", yes: 1, no: 1 });
    expect(i.body.comments[0].comment).toContain("breaks");
    expect(i.body.noResults[0]._id).toBe("salary slip");
    expect(i.body.picked[0]._id).toBe("shifts/night-shifts");
    expect((await api().get("/api/v1/admin/docs/insights").set(auth(owner))).status).toBe(403);
  });

  it("10. media: links need a kind, pictures need a description", async () => {
    expect((await api().post("/api/v1/admin/docs/media").set(auth(sa)).send({ title: "x" })).status).toBe(400);
    expect((await api().post("/api/v1/admin/docs/media").set(auth(sa)).send({ kind: "image", url: "https://res.cloudinary.com/x/a.png" })).status).toBe(400);
    const v = await api().post("/api/v1/admin/docs/media").set(auth(sa)).send({ kind: "video", url: "https://www.youtube.com/watch?v=abcdefg", title: "Add an employee", transcript: "Open Employees…", duration: "1:40" });
    expect(v.status).toBe(201);
    const list = await api().get("/api/v1/admin/docs/media").set(auth(sa));
    expect(list.body.items).toHaveLength(1);
    expect((await api().delete(`/api/v1/admin/docs/media/${v.body.media._id}`).set(auth(sa))).status).toBe(200);
  });
});
