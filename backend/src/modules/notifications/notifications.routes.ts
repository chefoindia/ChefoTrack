import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { Notification } from "../../models";
import { ah, notFound } from "../../utils/errors";
import { pageQuery, paged } from "../../utils/pagination";

const r = Router();
r.use(authenticate);

r.get(
  "/",
  validate(pageQuery.extend({ unread: z.enum(["true", "false"]).optional(), type: z.string().max(40).optional() }), "query"),
  ah(async (req, res) => {
    const q = req.query as unknown as { page: number; limit: number; unread?: string; type?: string };
    const filter: Record<string, unknown> = { userId: req.auth!.userId };
    if (q.unread === "true") filter.readAt = null;
    if (q.type) filter.type = q.type;
    const [items, total, unread] = await Promise.all([
      Notification.find(filter).sort({ createdAt: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).lean(),
      Notification.countDocuments(filter),
      Notification.countDocuments({ userId: req.auth!.userId, readAt: null }),
    ]);
    res.json({ ...paged(items, q.page, q.limit, total), unread });
  }),
);

r.get("/unread-count", ah(async (req, res) => res.json({ unread: await Notification.countDocuments({ userId: req.auth!.userId, readAt: null }) })));

r.post(
  "/read-all",
  ah(async (req, res) => {
    const n = await Notification.updateMany({ userId: req.auth!.userId, readAt: null }, { $set: { readAt: new Date() } });
    res.json({ ok: true, updated: n.modifiedCount });
  }),
);

r.post(
  "/:id/read",
  ah(async (req, res) => {
    const n = await Notification.findOneAndUpdate({ _id: req.params.id, userId: req.auth!.userId }, { $set: { readAt: new Date() } }, { new: true }).lean();
    if (!n) throw notFound("Notification");
    res.json({ notification: n });
  }),
);

export default r;
