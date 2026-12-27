import { Router, type Request } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { isTest } from "../../config/env";
import { authenticate, requireRole } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { DocArticle, DocFeedback, DocMedia, DocSearch, DocVersion } from "../../models";
import { ah, badRequest, notFound } from "../../utils/errors";
import { audit } from "../../utils/audit";
import { docsMediaUpload, storeDocsMedia } from "../../services/uploads";

/* Documentation Centre.

   Public (no sign-in): the articles ChefoTech published from the docs editor,
   "Was this helpful?" answers and search terms. The portal merges these
   articles with the Markdown files it ships with; an edited article replaces
   the file with the same docId.

   Admin (ChefoTech super admins only): write and edit articles, keep every
   version, publish now or later, take down, mark reviewed, restore, and look at
   feedback and searches. Nothing here touches company data. */

const DOC_ID = z.string().trim().regex(/^[a-z0-9][a-z0-9-]{1,118}$/, "Use lower-case letters, digits and dashes");
const SLUG = z.string().trim().regex(/^[a-z0-9-]+\/[a-z0-9-]+$/, "Use category/name, lower-case with dashes");
const list = (max: number, len = 80) => z.array(z.string().trim().min(1).max(len)).max(max).default([]);

const articleBody = z.object({
  title: z.string().trim().min(3).max(200),
  slug: SLUG,
  category: z.string().trim().regex(/^[a-z0-9-]+$/).max(60),
  order: z.number().int().min(0).max(10_000).default(100),
  description: z.string().trim().max(400).default(""),
  audience: list(8, 30),
  module: z.string().trim().max(60).default(""),
  permissions: list(20, 60),
  featureStatus: z.enum(["available", "in_development", "planned"]).default("available"),
  keywords: list(40),
  related: list(20, 160),
  body: z.string().max(200_000),
  note: z.string().trim().max(300).default(""),
});
type ArticleInput = z.infer<typeof articleBody>;
const FIELDS = ["title", "slug", "category", "order", "description", "audience", "module", "permissions", "featureStatus", "keywords", "related", "body"] as const;
const pick = (a: Record<string, unknown>) => Object.fromEntries(FIELDS.map((k) => [k, a[k]]));

/** What the public site shows: the published snapshot plus who wrote and reviewed it. */
function publicShape(a: { docId: string; published: Record<string, unknown> | null; publishedVersion: number | null; author: string; reviewer: string; reviewedAt: Date | null; updatedAt?: Date; publishAt: Date | null }) {
  return {
    docId: a.docId,
    ...(a.published ?? {}),
    version: a.publishedVersion,
    author: a.author,
    reviewer: a.reviewer,
    reviewedAt: a.reviewedAt,
    publishedAt: a.publishAt,
    updatedAt: (a.published as { at?: Date } | null)?.at ?? a.updatedAt,
  };
}

/* ---------------- public ---------------- */

export const publicDocs = Router();
const feedbackLimit = rateLimit({ windowMs: 10 * 60_000, limit: isTest ? 10_000 : 30, standardHeaders: true, legacyHeaders: false });

publicDocs.get(
  "/articles",
  ah(async (_req, res) => {
    const now = new Date();
    const rows = await DocArticle.find({ status: "published", published: { $ne: null }, $or: [{ publishAt: null }, { publishAt: { $lte: now } }] }).lean();
    // Archived articles are listed by id so the site can take down the file version too.
    const archived = (await DocArticle.find({ status: "archived" }, { docId: 1 }).lean()).map((a) => a.docId);
    res.set("Cache-Control", "public, max-age=60");
    res.json({ items: rows.map((a) => publicShape(a as never)), archived });
  }),
);

publicDocs.post(
  "/feedback",
  feedbackLimit,
  validate(z.object({ docId: DOC_ID, helpful: z.boolean(), comment: z.string().trim().max(1000).default(""), path: z.string().trim().max(200).default("") })),
  ah(async (req, res) => {
    await DocFeedback.create(req.body);
    res.status(201).json({ ok: true });
  }),
);

publicDocs.post(
  "/searches",
  feedbackLimit,
  validate(z.object({ q: z.string().trim().min(2).max(120), results: z.number().int().min(0).max(1000), picked: z.string().trim().max(160).default("") })),
  ah(async (req, res) => {
    await DocSearch.create({ ...req.body, q: req.body.q.toLowerCase() });
    res.status(201).json({ ok: true });
  }),
);

/* ---------------- admin ---------------- */

export const adminDocs = Router();
adminDocs.use(authenticate, requireRole("super_admin"));
const by = (req: Request) => ({ name: req.auth!.name, id: req.auth!.userId });

adminDocs.get(
  "/articles",
  ah(async (_req, res) => {
    const items = await DocArticle.find({}, { body: 0, published: 0 }).sort({ category: 1, order: 1 }).lean();
    res.json({ items });
  }),
);

adminDocs.get(
  "/articles/:docId",
  validate(z.object({ docId: DOC_ID }), "params"),
  ah(async (req, res) => {
    const docId = req.params.docId as string;
    const [article, versions] = await Promise.all([
      DocArticle.findOne({ docId }).lean(),
      DocVersion.find({ docId }, { body: 0 }).sort({ version: -1 }).limit(200).lean(),
    ]);
    res.json({ article, versions });
  }),
);

adminDocs.get(
  "/articles/:docId/versions/:version",
  validate(z.object({ docId: DOC_ID, version: z.coerce.number().int().min(1) }), "params"),
  ah(async (req, res) => {
    const v = await DocVersion.findOne({ docId: req.params.docId, version: Number(req.params.version) }).lean();
    if (!v) throw notFound("Version");
    res.json({ version: v });
  }),
);

/** Save a draft. The first save of a file article copies it into the editor; every save is a new version. */
async function saveDraft(req: Request, docId: string, input: ArticleInput) {
  const who = by(req);
  const slugTaken = await DocArticle.exists({ slug: input.slug, docId: { $ne: docId }, status: { $ne: "archived" } });
  if (slugTaken) throw badRequest(`Another article already uses /docs/${input.slug}.`);
  const fields = pick(input as unknown as Record<string, unknown>);
  const cur = await DocArticle.findOneAndUpdate(
    { docId },
    { $set: { ...fields, updatedBy: who.name }, $inc: { version: 1 }, $setOnInsert: { docId, status: "draft", author: who.name } },
    { new: true, upsert: true },
  ).lean();
  // An upsert starts at version 0 + 1 = 1.
  await DocVersion.create({ docId, version: cur!.version, ...fields, note: input.note, by: who.name, byId: who.id });
  return cur!;
}

adminDocs.put(
  "/articles/:docId",
  validate(z.object({ docId: DOC_ID }), "params"),
  validate(articleBody),
  ah(async (req, res) => {
    const docId = req.params.docId as string;
    const before = await DocArticle.findOne({ docId }, { version: 1, status: 1 }).lean();
    const a = await saveDraft(req, docId, req.body);
    await audit(req, { action: "docs.save", entity: "DocArticle", entityId: a._id, before: before ?? null, after: { version: a.version, slug: a.slug } });
    res.json({ article: a });
  }),
);

adminDocs.post(
  "/articles/:docId/publish",
  validate(z.object({ docId: DOC_ID }), "params"),
  validate(z.object({ publishAt: z.coerce.date().optional() })),
  ah(async (req, res) => {
    const a = await DocArticle.findOne({ docId: req.params.docId }).lean();
    if (!a) throw notFound("Article");
    const when = req.body.publishAt && req.body.publishAt > new Date() ? req.body.publishAt : null;
    const snapshot = { ...pick(a as unknown as Record<string, unknown>), at: new Date() };
    const out = await DocArticle.findOneAndUpdate(
      { _id: a._id },
      { $set: { status: "published", published: snapshot, publishedVersion: a.version, publishAt: when } },
      { new: true },
    ).lean();
    await audit(req, { action: "docs.publish", entity: "DocArticle", entityId: a._id, before: { publishedVersion: a.publishedVersion }, after: { publishedVersion: a.version, publishAt: when } });
    res.json({ article: out });
  }),
);

adminDocs.post(
  "/articles/:docId/unpublish",
  validate(z.object({ docId: DOC_ID }), "params"),
  ah(async (req, res) => {
    const a = await DocArticle.findOneAndUpdate({ docId: req.params.docId }, { $set: { status: "draft", published: null, publishedVersion: null, publishAt: null } }, { new: true }).lean();
    if (!a) throw notFound("Article");
    await audit(req, { action: "docs.unpublish", entity: "DocArticle", entityId: a._id, before: null, after: { status: "draft" } });
    res.json({ article: a });
  }),
);

/** Take an article off the site, including the Markdown file version with the same id. */
adminDocs.post(
  "/articles/:docId/archive",
  validate(z.object({ docId: DOC_ID }), "params"),
  validate(z.object({ title: z.string().trim().max(200).default(""), slug: z.string().trim().max(160).default(""), category: z.string().trim().max(60).default("") }).partial()),
  ah(async (req, res) => {
    const docId = req.params.docId as string;
    const a = await DocArticle.findOneAndUpdate(
      { docId },
      { $set: { status: "archived", published: null, publishedVersion: null }, $setOnInsert: { docId, title: req.body.title || docId, slug: req.body.slug || `archived/${docId}`, category: req.body.category || "archived", author: by(req).name } },
      { new: true, upsert: true },
    ).lean();
    await audit(req, { action: "docs.archive", entity: "DocArticle", entityId: a!._id, before: null, after: { status: "archived" } });
    res.json({ article: a });
  }),
);

/** The only way an article gets a "Reviewed on" date: someone checked it against the product. */
adminDocs.post(
  "/articles/:docId/review",
  validate(z.object({ docId: DOC_ID }), "params"),
  validate(z.object({ reviewer: z.string().trim().min(2).max(80) })),
  ah(async (req, res) => {
    const a = await DocArticle.findOneAndUpdate({ docId: req.params.docId }, { $set: { reviewer: req.body.reviewer, reviewedAt: new Date() } }, { new: true }).lean();
    if (!a) throw notFound("Article");
    await audit(req, { action: "docs.review", entity: "DocArticle", entityId: a._id, before: null, after: { reviewer: req.body.reviewer } });
    res.json({ article: a });
  }),
);

adminDocs.post(
  "/articles/:docId/restore",
  validate(z.object({ docId: DOC_ID }), "params"),
  validate(z.object({ version: z.number().int().min(1) })),
  ah(async (req, res) => {
    const docId = req.params.docId as string;
    const v = await DocVersion.findOne({ docId, version: req.body.version }).lean();
    if (!v) throw notFound("Version");
    const a = await saveDraft(req, docId, { ...(pick(v as unknown as Record<string, unknown>) as ArticleInput), note: `Restored version ${v.version}` });
    res.json({ article: a });
  }),
);

/** Drop the editor copy: the site goes back to the Markdown file (versions are kept). */
adminDocs.delete(
  "/articles/:docId",
  validate(z.object({ docId: DOC_ID }), "params"),
  ah(async (req, res) => {
    const a = await DocArticle.findOneAndDelete({ docId: req.params.docId }).lean();
    if (!a) throw notFound("Article");
    await audit(req, { action: "docs.delete", entity: "DocArticle", entityId: a._id, before: { slug: a.slug, status: a.status }, after: null });
    res.json({ ok: true });
  }),
);

/* ---------- feedback and searches ---------- */

adminDocs.get(
  "/insights",
  validate(z.object({ days: z.coerce.number().int().min(1).max(365).default(90) }), "query"),
  ah(async (req, res) => {
    const since = new Date(Date.now() - Number(req.query.days ?? 90) * 86400_000);
    const [feedback, comments, topSearches, noResults, picked, totals] = await Promise.all([
      DocFeedback.aggregate([
        { $match: { createdAt: { $gte: since } } },
        { $group: { _id: "$docId", yes: { $sum: { $cond: ["$helpful", 1, 0] } }, no: { $sum: { $cond: ["$helpful", 0, 1] } } } },
        { $sort: { no: -1, yes: 1 } },
        { $limit: 200 },
      ]),
      DocFeedback.find({ createdAt: { $gte: since }, comment: { $ne: "" } }).sort({ createdAt: -1 }).limit(100).lean(),
      DocSearch.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: "$q", n: { $sum: 1 }, results: { $avg: "$results" } } }, { $sort: { n: -1 } }, { $limit: 50 }]),
      DocSearch.aggregate([{ $match: { createdAt: { $gte: since }, results: 0 } }, { $group: { _id: "$q", n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 50 }]),
      DocSearch.aggregate([{ $match: { createdAt: { $gte: since }, picked: { $ne: "" } } }, { $group: { _id: "$picked", n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 50 }]),
      Promise.all([DocFeedback.countDocuments({ createdAt: { $gte: since } }), DocSearch.countDocuments({ createdAt: { $gte: since } })]),
    ]);
    res.json({ feedback, comments, topSearches, noResults, picked, totals: { feedback: totals[0], searches: totals[1] } });
  }),
);

/* ---------- media library ---------- */

adminDocs.get(
  "/media",
  ah(async (_req, res) => {
    res.json({ items: await DocMedia.find({}).sort({ createdAt: -1 }).limit(500).lean() });
  }),
);

const mediaMeta = z.object({
  kind: z.enum(["image", "video"]).optional(),
  url: z.string().trim().url().max(500).optional(),
  title: z.string().trim().max(200).default(""),
  alt: z.string().trim().max(300).default(""),
  captionsUrl: z.string().trim().max(500).default(""),
  transcript: z.string().max(20_000).default(""),
  duration: z.string().trim().max(10).default(""),
  module: z.string().trim().max(60).default(""),
  replaces: z.string().regex(/^[a-f\d]{24}$/i).optional(),
});

/** Add media: upload a file (multipart field "file") or register a link (YouTube, Vimeo, an MP4 URL). */
adminDocs.post(
  "/media",
  docsMediaUpload.single("file"),
  ah(async (req, res) => {
    const meta = mediaMeta.parse({ ...req.body, duration: req.body.duration ?? "" });
    let url = meta.url;
    let kind = meta.kind;
    if (req.file) {
      url = await storeDocsMedia(req.file.buffer, req.file.mimetype);
      kind = req.file.mimetype.startsWith("video/") ? "video" : "image";
    }
    if (!url || !kind) throw badRequest("Upload a file, or give a link and say whether it is an image or a video.");
    if (kind === "image" && !meta.alt) throw badRequest("Describe the picture (alt text): what it shows and why it is useful.");
    const { replaces, ...rest } = meta;
    const m = await DocMedia.create({ ...rest, url, kind, by: by(req).name });
    if (replaces) await DocMedia.updateOne({ _id: replaces }, { $set: { replacedBy: m._id } });
    res.status(201).json({ media: m });
  }),
);

adminDocs.patch(
  "/media/:id",
  validate(z.object({ id: z.string().regex(/^[a-f\d]{24}$/i) }), "params"),
  validate(mediaMeta.omit({ kind: true, url: true, replaces: true }).partial()),
  ah(async (req, res) => {
    const m = await DocMedia.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true }).lean();
    if (!m) throw notFound("Media");
    res.json({ media: m });
  }),
);

adminDocs.delete(
  "/media/:id",
  validate(z.object({ id: z.string().regex(/^[a-f\d]{24}$/i) }), "params"),
  ah(async (req, res) => {
    const m = await DocMedia.findByIdAndDelete(req.params.id).lean();
    if (!m) throw notFound("Media");
    res.json({ ok: true });
  }),
);
