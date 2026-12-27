import { Router } from "express";
import { z } from "zod";
import { cid, requireAnyPermission, requirePermission } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { BizSettings, DOC_TYPES, DocTemplate, NUMBER_SERIES, type DocType } from "../../models";
import { ah, badRequest, conflict, notFound } from "../../utils/errors";
import { audit } from "../../utils/audit";
import { imageUpload, storeImage, uploadsEnabled } from "../../services/uploads";
import { addressInput, assertGstin, bizSettings, financialYearStart, objectId, previewNumber, requireBusiness, today } from "./service";
import { GST_STATES, isValidGstin, stateName } from "./money";
import { ITEM_COLUMNS, PRESETS, SECTION_TYPES, VARIABLES, designSchema, presetDesign } from "./pdf/design";
import { documentPdf, sampleView, designFor } from "./pdf/view";
import { renderPdf } from "./pdf/render";
import { sendPdf } from "./quotations.routes";

/* Business settings (legal details, numbering, tax, defaults, bank, signature)
   and the document templates. */
export const businessSettings = Router();
businessSettings.use(requireBusiness("billing"));

/* ---------------- meta: everything a form needs in one call ---------------- */

businessSettings.get(
  "/meta",
  ah(async (req, res) => {
    const companyId = cid(req);
    const st = await bizSettings(companyId);
    const day = await today(companyId);
    res.json({
      today: day,
      currency: st.currency,
      states: GST_STATES,
      company: { legalName: st.legalName, gstin: st.gstin, stateCode: st.stateCode, stateName: stateName(st.stateCode), registered: st.tax?.regime === "gst" },
      tax: st.tax,
      defaults: st.defaults,
      paymentMethods: (st.paymentMethods ?? []).filter((m) => m.active !== false),
      units: st.units,
      categories: st.categories,
      dateFormat: st.dateFormat,
      fyStartMonth: st.fyStartMonth ?? 4,
      /** First day of the current financial year, by the "Financial year starts" setting. */
      fyStart: financialYearStart(day, st.fyStartMonth ?? 4),
      hasBank: !!(st.bank?.accountNumber || st.bank?.upiId),
      docTypes: DOC_TYPES,
      uploads: uploadsEnabled(),
      nextNumbers: Object.fromEntries(await Promise.all((Object.keys(NUMBER_SERIES) as (keyof typeof NUMBER_SERIES)[]).map(async (k) => [k, await previewNumber(companyId, k, day, st)]))),
    });
  }),
);

/** Offline GSTIN check: format and check digit, plus the state it belongs to. Does not ask the GST portal. */
businessSettings.get(
  "/gstin/:gstin",
  ah(async (req, res) => {
    const g = String(req.params.gstin).trim().toUpperCase();
    const valid = isValidGstin(g);
    res.json({ gstin: g, valid, stateCode: valid ? g.slice(0, 2) : null, stateName: valid ? stateName(g.slice(0, 2)) : null, pan: valid ? g.slice(2, 12) : null, checked: "format_and_check_digit" });
  }),
);

/* ---------------- settings ---------------- */

businessSettings.get(
  "/settings",
  requireAnyPermission("finance.settings", "invoices.view", "quotations.view"),
  ah(async (req, res) => {
    res.json({ settings: await bizSettings(cid(req)) });
  }),
);

const seriesInput = z.object({
  prefix: z.string().trim().max(12).regex(/^[A-Za-z0-9/_-]*$/, "Use letters, numbers, - / or _"),
  start: z.number().int().min(1).max(1e9),
  pad: z.number().int().min(1).max(8),
  yearFormat: z.enum(["calendar", "fy", "fy_short", "none"]),
  separator: z.enum(["-", "/", "", "_"]),
});

const settingsPatch = z.object({
  legalName: z.string().trim().max(200).optional(),
  gstin: z.string().trim().toUpperCase().max(15).optional(),
  pan: z.string().trim().toUpperCase().max(10).regex(/^([A-Z]{5}\d{4}[A-Z])?$/, "PAN looks like ABCDE1234F").optional(),
  stateCode: z.string().trim().max(2).optional(),
  address: addressInput.optional(),
  phone: z.string().trim().max(20).optional(),
  email: z.union([z.literal(""), z.string().trim().toLowerCase().email()]).optional(),
  website: z.string().trim().max(200).optional(),
  dateFormat: z.enum(["dd/MM/yyyy", "dd-MM-yyyy", "d MMM yyyy", "MMM d, yyyy", "yyyy-MM-dd"]).optional(),
  fyStartMonth: z.number().int().min(1).max(12).optional(),
  numbering: z.object(Object.fromEntries(Object.keys(NUMBER_SERIES).map((k) => [k, seriesInput.optional()])) as Record<keyof typeof NUMBER_SERIES, z.ZodOptional<typeof seriesInput>>).optional(),
  tax: z
    .object({
      regime: z.enum(["gst", "none"]),
      rates: z.array(z.number().int().min(0).max(10000)).min(1).max(12),
      defaultRateBp: z.number().int().min(0).max(10000),
      roundOff: z.boolean(),
      showHsnSac: z.boolean(),
    })
    .partial()
    .optional(),
  defaults: z
    .object({
      quotationValidityDays: z.number().int().min(1).max(365),
      invoiceDueDays: z.number().int().min(0).max(365),
      quotationTerms: z.string().max(6000),
      invoiceTerms: z.string().max(6000),
      paymentTerms: z.string().max(1000),
      notes: z.string().max(4000),
      advanceType: z.enum(["none", "fixed", "percent"]),
      advanceValue: z.number().int().min(0),
      additionalWorkNeedsApproval: z.boolean(),
    })
    .partial()
    .optional(),
  bank: z
    .object({
      accountName: z.string().trim().max(120),
      accountNumber: z.string().trim().max(30).regex(/^[0-9A-Za-z]*$/, "Digits only"),
      ifsc: z.string().trim().toUpperCase().regex(/^([A-Z]{4}0[A-Z0-9]{6})?$/, "IFSC looks like SBIN0001234"),
      bankName: z.string().trim().max(120),
      branch: z.string().trim().max(120),
      upiId: z.string().trim().max(80).regex(/^([\w.-]+@[\w.-]+)?$/, "UPI ID looks like name@bank"),
    })
    .partial()
    .optional(),
  signature: z.object({ imageUrl: z.string().url().nullable(), stampUrl: z.string().url().nullable(), label: z.string().trim().max(80) }).partial().optional(),
  paymentMethods: z.array(z.object({ key: z.string().trim().min(1).max(40).regex(/^[a-z0-9_]+$/), label: z.string().trim().min(1).max(60), active: z.boolean().default(true) })).min(1).max(20).optional(),
  units: z.array(z.string().trim().min(1).max(20)).max(60).optional(),
  categories: z.array(z.string().trim().min(1).max(40)).max(60).optional(),
});

businessSettings.patch(
  "/settings",
  requirePermission("finance.settings"),
  validate(settingsPatch),
  ah(async (req, res) => {
    const companyId = cid(req);
    const st = await bizSettings(companyId);
    const b = req.body as z.infer<typeof settingsPatch>;
    if (b.gstin !== undefined) assertGstin(b.gstin);
    if (b.gstin && b.stateCode && b.gstin.slice(0, 2) !== b.stateCode) throw badRequest(`Your GSTIN is registered in ${stateName(b.gstin.slice(0, 2))}; the state must match.`, [{ path: "stateCode", message: "Does not match the GSTIN" }], "VALIDATION");
    if (b.paymentMethods && !b.paymentMethods.some((m) => m.active)) throw badRequest("Keep at least one payment method switched on.");
    if (b.defaults?.advanceType === "percent" && (b.defaults.advanceValue ?? 0) > 10000) throw badRequest("An advance cannot be more than 100%.");
    const before = st.toObject();
    const set: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(b)) {
      if (v === undefined) continue;
      if (["numbering", "tax", "defaults", "bank", "signature"].includes(k) && v && typeof v === "object" && !Array.isArray(v)) {
        for (const [k2, v2] of Object.entries(v)) if (v2 !== undefined) set[`${k}.${k2}`] = v2;
      } else set[k] = v;
    }
    if (b.gstin && !b.stateCode) set.stateCode = b.gstin.slice(0, 2);
    const fresh = await BizSettings.findOneAndUpdate({ companyId }, { $set: set }, { new: true });
    await audit(req, { action: "biz.settings.update", entity: "BizSettings", entityId: st._id, before: Object.fromEntries(Object.keys(b).map((k) => [k, (before as Record<string, unknown>)[k]])), after: b });
    res.json({ settings: fresh });
  }),
);

/** Add one unit from a line on the spot (quotation, work order, invoice). Anyone who writes those can; the full list stays in Billing settings. */
businessSettings.post(
  "/settings/units",
  requireAnyPermission("quotations.manage", "workorders.manage", "invoices.manage", "finance.settings"),
  validate(z.object({ unit: z.string().trim().min(1, "Type a unit").max(20, "Keep it under 20 characters") })),
  ah(async (req, res) => {
    const companyId = cid(req);
    const st = await bizSettings(companyId);
    const unit = (req.body as { unit: string }).unit.replace(/\s+/g, " ");
    const have = (st.units ?? []).find((u: string) => u.toLowerCase() === unit.toLowerCase());
    if (have) return void res.json({ unit: have, units: st.units });
    if ((st.units ?? []).length >= 60) throw badRequest("You already have 60 units. Remove one in Billing settings first.");
    const fresh = await BizSettings.findOneAndUpdate({ companyId }, { $push: { units: unit } }, { new: true });
    await audit(req, { action: "biz.settings.unit_add", entity: "BizSettings", entityId: st._id, after: { unit } });
    res.status(201).json({ unit, units: fresh?.units });
  }),
);

/** Signature, stamp or template image. */
businessSettings.post(
  "/settings/images",
  requireAnyPermission("finance.settings", "templates.manage"),
  imageUpload.single("image"),
  ah(async (req, res) => {
    if (!req.file) throw badRequest("Attach an image as `image`.");
    if (!["image/png", "image/jpeg"].includes(req.file.mimetype)) throw badRequest("Use a PNG or JPEG image (PNG with a transparent background looks best for signatures).");
    const url = await storeImage(req.file.buffer, "business");
    const kind = req.body?.kind as string | undefined;
    if (kind === "signature" || kind === "stamp") {
      await BizSettings.updateOne({ companyId: cid(req) }, { $set: { [kind === "signature" ? "signature.imageUrl" : "signature.stampUrl"]: url } });
      await audit(req, { action: `biz.settings.${kind}`, entity: "BizSettings", meta: { url } });
    }
    res.status(201).json({ url });
  }),
);

/* ---------------- templates ---------------- */

businessSettings.get(
  "/templates",
  requireAnyPermission("templates.manage", "invoices.view", "quotations.view"),
  validate(z.object({ docType: z.enum(DOC_TYPES).optional(), archived: z.coerce.boolean().optional() }), "query"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const q = req.query as unknown as { docType?: DocType; archived?: boolean };
    const items = await DocTemplate.find({ companyId, ...(q.docType ? { docType: q.docType } : {}), archivedAt: q.archived ? { $ne: null } : null }, { versions: 0, draft: 0 }).sort({ docType: 1, isDefault: -1, updatedAt: -1 }).lean();
    res.json({ items });
  }),
);

businessSettings.get(
  "/templates/presets",
  ah(async (_req, res) => {
    res.json({
      presets: Object.fromEntries(DOC_TYPES.map((t) => [t, PRESETS[t].map((p) => ({ key: p.key, name: p.name, description: p.description, design: p.design() }))])),
      sectionTypes: SECTION_TYPES,
      itemColumns: ITEM_COLUMNS,
      variables: VARIABLES,
    });
  }),
);

businessSettings.get(
  "/templates/:id",
  requireAnyPermission("templates.manage", "invoices.view", "quotations.view"),
  ah(async (req, res) => {
    const t = await DocTemplate.findOne({ _id: req.params.id, companyId: cid(req) }).lean();
    if (!t) throw notFound("Template");
    res.json({ template: t });
  }),
);

businessSettings.post(
  "/templates",
  requirePermission("templates.manage"),
  validate(z.object({ docType: z.enum(DOC_TYPES), name: z.string().trim().min(2).max(80), preset: z.string().trim().max(40).optional(), fromId: objectId.optional(), makeDefault: z.boolean().default(false) })),
  ah(async (req, res) => {
    const companyId = cid(req);
    let design;
    let preset = req.body.preset ?? "";
    if (req.body.fromId) {
      const src = await DocTemplate.findOne({ _id: req.body.fromId, companyId }).lean();
      if (!src) throw notFound("Template");
      if (src.docType !== req.body.docType) throw badRequest("Copy a template of the same document type.");
      design = src.design;
      preset = src.preset ?? "";
    } else {
      if (preset && !PRESETS[req.body.docType as DocType].some((p) => p.key === preset)) throw badRequest("Unknown starting design.");
      design = presetDesign(req.body.docType, preset);
      preset = preset || PRESETS[req.body.docType as DocType][0].key;
    }
    const first = !(await DocTemplate.exists({ companyId, docType: req.body.docType, archivedAt: null }));
    const makeDefault = req.body.makeDefault || first;
    if (makeDefault) await DocTemplate.updateMany({ companyId, docType: req.body.docType }, { $set: { isDefault: false } });
    const t = await DocTemplate.create({ companyId, docType: req.body.docType, name: req.body.name, preset, design, isDefault: makeDefault, version: 1, versions: [{ version: 1, design, savedAt: new Date(), savedBy: req.auth!.name, note: "Created" }] });
    await audit(req, { action: "biz.template.create", entity: "DocTemplate", entityId: t._id, meta: { docType: t.docType, preset, fromId: req.body.fromId ?? null } });
    res.status(201).json({ template: t });
  }),
);

/** Save a draft (nothing prints with it yet), or publish: documents print with the new design from then on. */
businessSettings.patch(
  "/templates/:id",
  requirePermission("templates.manage"),
  validate(z.object({ name: z.string().trim().min(2).max(80).optional(), design: designSchema.optional(), publish: z.boolean().default(false), note: z.string().trim().max(200).default(""), discardDraft: z.boolean().default(false) })),
  ah(async (req, res) => {
    const companyId = cid(req);
    const t = await DocTemplate.findOne({ _id: req.params.id, companyId });
    if (!t) throw notFound("Template");
    if (t.archivedAt) throw conflict("This template is archived. Restore it first.", "ARCHIVED");
    if (req.body.name) t.name = req.body.name;
    if (req.body.discardDraft) t.draft = null;
    if (req.body.design) {
      if (req.body.publish) {
        t.version = (t.version ?? 1) + 1;
        t.design = req.body.design;
        t.draft = null;
        t.versions.push({ version: t.version, design: req.body.design, savedAt: new Date(), savedBy: req.auth!.name, note: req.body.note || "Published" } as never);
        // Keep the last 30 versions.
        if (t.versions.length > 30) t.versions.splice(0, t.versions.length - 30);
      } else t.draft = req.body.design;
    }
    t.markModified("design");
    t.markModified("draft");
    await t.save();
    if (req.body.publish || req.body.name) await audit(req, { action: req.body.publish ? "biz.template.publish" : "biz.template.rename", entity: "DocTemplate", entityId: t._id, meta: { version: t.version, note: req.body.note } });
    res.json({ template: t });
  }),
);

businessSettings.post(
  "/templates/:id/default",
  requirePermission("templates.manage"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const t = await DocTemplate.findOne({ _id: req.params.id, companyId, archivedAt: null });
    if (!t) throw notFound("Template");
    await DocTemplate.updateMany({ companyId, docType: t.docType }, { $set: { isDefault: false } });
    t.isDefault = true;
    await t.save();
    await audit(req, { action: "biz.template.default", entity: "DocTemplate", entityId: t._id, meta: { docType: t.docType } });
    res.json({ template: t });
  }),
);

businessSettings.post(
  "/templates/:id/restore-version",
  requirePermission("templates.manage"),
  validate(z.object({ version: z.number().int().min(1) })),
  ah(async (req, res) => {
    const t = await DocTemplate.findOne({ _id: req.params.id, companyId: cid(req) });
    if (!t) throw notFound("Template");
    const v = t.versions.find((x) => x.version === req.body.version);
    if (!v) throw notFound("Version");
    const parsed = designSchema.safeParse(v.design);
    if (!parsed.success) throw conflict("That version can no longer be opened.", "BAD_VERSION");
    t.version = (t.version ?? 1) + 1;
    t.design = parsed.data;
    t.draft = null;
    t.versions.push({ version: t.version, design: parsed.data, savedAt: new Date(), savedBy: req.auth!.name, note: `Restored version ${req.body.version}` } as never);
    t.markModified("design");
    await t.save();
    await audit(req, { action: "biz.template.restore", entity: "DocTemplate", entityId: t._id, meta: { version: req.body.version } });
    res.json({ template: t });
  }),
);

/** Back to the built-in design it started from (kept as a new version, so it can be undone). */
businessSettings.post(
  "/templates/:id/reset",
  requirePermission("templates.manage"),
  ah(async (req, res) => {
    const t = await DocTemplate.findOne({ _id: req.params.id, companyId: cid(req) });
    if (!t) throw notFound("Template");
    const d = presetDesign(t.docType as DocType, t.preset);
    t.version = (t.version ?? 1) + 1;
    t.design = d;
    t.draft = null;
    t.versions.push({ version: t.version, design: d, savedAt: new Date(), savedBy: req.auth!.name, note: "Reset to the original design" } as never);
    t.markModified("design");
    await t.save();
    await audit(req, { action: "biz.template.reset", entity: "DocTemplate", entityId: t._id });
    res.json({ template: t });
  }),
);

businessSettings.post(
  "/templates/:id/archive",
  requirePermission("templates.manage"),
  validate(z.object({ restore: z.boolean().default(false) })),
  ah(async (req, res) => {
    const t = await DocTemplate.findOne({ _id: req.params.id, companyId: cid(req) });
    if (!t) throw notFound("Template");
    if (!req.body.restore && t.isDefault) throw conflict("This is the default template. Make another one the default first.", "IS_DEFAULT");
    t.archivedAt = req.body.restore ? null : new Date();
    await t.save();
    await audit(req, { action: req.body.restore ? "biz.template.unarchive" : "biz.template.archive", entity: "DocTemplate", entityId: t._id });
    res.json({ template: t });
  }),
);

/** The PDF a design produces: with sample data, or with a real document of that type. Same renderer as the download. */
businessSettings.post(
  "/templates/preview",
  requireAnyPermission("templates.manage", "invoices.view", "quotations.view"),
  validate(z.object({ docType: z.enum(DOC_TYPES), design: designSchema.optional(), templateId: objectId.optional(), documentId: objectId.optional() })),
  ah(async (req, res) => {
    const companyId = cid(req);
    const docType = req.body.docType as DocType;
    const design = req.body.design ?? (await designFor(companyId, docType, req.body.templateId ?? null));
    if (req.body.documentId && ["quotation", "invoice", "receipt", "work_order", "credit_note"].includes(docType)) {
      const { view } = await documentPdf(companyId, docType, req.body.documentId);
      return sendPdf(res, await renderPdf(design, view), `Preview ${view.number}`, true);
    }
    const view = await sampleView(companyId, docType);
    sendPdf(res, await renderPdf(design, view), `Preview ${docType}`, true);
  }),
);

