import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { Lead } from "../../models";
import { validate } from "../../middleware/validate";
import { ah } from "../../utils/errors";
import { logger } from "../../config/logger";

/* Public: the website's "Get a quotation" / "Call me back" form. No account needed.
   Spam guards: a strict per-IP limit, a hidden honeypot field, and an Indian mobile number check. */
const r = Router();
const isTest = process.env.NODE_ENV === "test";

const perIp = rateLimit({
  windowMs: 60 * 60_000,
  limit: isTest ? 10_000 : 8,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: "TOO_MANY_REQUESTS", message: "Too many requests. Please call us instead." } },
});

const TEAM_SIZES = ["1-10", "11-25", "26-50", "51-100", "100+"] as const;
const INTERESTS = ["live_tracking", "attendance", "tasks", "zones", "leaves", "breaks", "reports", "sops", "alerts"] as const;

const body = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(80),
  // 10-digit Indian mobile, optionally with +91 / 0 / spaces.
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s-]/g, "").replace(/^(\+91|0091|91(?=\d{10}$)|0)/, ""))
    .refine((v) => /^[6-9]\d{9}$/.test(v), "Please enter a 10-digit mobile number"),
  company: z.string().trim().max(120).optional().default(""),
  city: z.string().trim().max(80).optional().default(""),
  teamSize: z.enum(TEAM_SIZES).optional(),
  interest: z.array(z.enum(INTERESTS)).max(INTERESTS.length).optional().default([]),
  message: z.string().trim().max(1000).optional().default(""),
  language: z.enum(["en", "hi", "or"]).optional().default("en"),
  source: z.string().trim().max(40).optional().default("website"),
  website: z.string().optional(), // honeypot: real people never see or fill this
});

r.post(
  "/",
  perIp,
  validate(body),
  ah(async (req, res) => {
    const b = req.body as z.infer<typeof body>;
    if (b.website) {
      // A bot filled the hidden field: answer like a success, store nothing.
      res.status(201).json({ ok: true });
      return;
    }
    // The same number twice within a day updates that lead instead of piling up duplicates.
    const since = new Date(Date.now() - 24 * 3600_000);
    const existing = await Lead.findOne({ phone: b.phone, createdAt: { $gte: since } });
    const data = {
      name: b.name,
      phone: b.phone,
      company: b.company,
      city: b.city,
      teamSize: b.teamSize ?? "",
      interest: b.interest,
      message: b.message,
      language: b.language,
      source: b.source,
      ip: req.ip ?? null,
    };
    if (existing) await Lead.updateOne({ _id: existing._id }, { $set: data });
    else await Lead.create(data);
    logger.info(`New website lead (${b.teamSize ?? "size not given"})`);
    res.status(201).json({ ok: true });
  }),
);

export default r;
