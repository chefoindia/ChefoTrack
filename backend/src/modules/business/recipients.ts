import { Router } from "express";
import type { Types } from "mongoose";
import { z } from "zod";
import { Customer, MailContact } from "../../models";
import { cid, requireAnyPermission } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { ah, badRequest } from "../../utils/errors";

const email = z.string().trim().toLowerCase().email("Enter a valid e-mail");
const list = z.preprocess((v) => (typeof v === "string" ? (v.trim() ? v.split(/[,;\s]+/).filter(Boolean) : []) : v), z.array(email).max(25, "At most 25 addresses"));

/** To, CC and BCC, as a mail app takes them. `to` may still be one address (older clients). */
export const recipientsBody = {
  to: list.optional(),
  cc: list.default([]),
  bcc: list.default([]),
};

export interface Recipients {
  to: string[];
  cc: string[];
  bcc: string[];
}

/** Clean the lists: no repeats, an address appears in one list only (To, then CC, then BCC). Falls back to the customer's e-mail. */
export function resolveRecipients(b: { to?: string[]; cc?: string[]; bcc?: string[] }, fallback: string | undefined | null, noEmailMessage: string): Recipients {
  const seen = new Set<string>();
  const take = (xs: string[] = []) => xs.filter((x) => (seen.has(x) ? false : (seen.add(x), true)));
  const to = take(b.to?.length ? b.to : fallback ? [fallback.toLowerCase()] : []);
  if (!to.length) throw badRequest(noEmailMessage, [{ path: "to", message: "Add an e-mail address" }], "VALIDATION");
  const cc = take(b.cc);
  const bcc = take(b.bcc);
  if (to.length + cc.length + bcc.length > 50) throw badRequest("A mail can go to at most 50 addresses.", [{ path: "to", message: "Too many addresses" }], "VALIDATION");
  return { to, cc, bcc };
}

/** "a@x.com, b@y.com (CC c@z.com)" for the history line. BCC is left out on purpose. */
export const describeRecipients = (r: Recipients) => `${r.to.join(", ")}${r.cc.length ? ` (CC ${r.cc.join(", ")})` : ""}`;

/** Remember every address used, for suggestions. Never fails the send. */
export async function rememberRecipients(companyId: Types.ObjectId, r: Recipients, name = "") {
  const all = [...r.to, ...r.cc, ...r.bcc];
  if (!all.length) return;
  const now = new Date();
  try {
    await MailContact.bulkWrite(
      all.map((e) => ({
        updateOne: {
          filter: { companyId, email: e },
          update: { $set: { lastUsedAt: now, ...(r.to.includes(e) && name ? { name } : {}) }, $inc: { uses: 1 } },
          upsert: true,
        },
      })),
      { ordered: false },
    );
  } catch {
    /* suggestions are a convenience */
  }
}

/** GET /business/mail-contacts?q= : addresses used before and customers' e-mails, most used first. */
export const mailContacts = Router();
mailContacts.get(
  "/",
  requireAnyPermission("quotations.manage", "invoices.manage", "customers.view"),
  validate(z.object({ q: z.string().trim().toLowerCase().max(80).default("") }), "query"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const q = String(req.query.q ?? "");
    const rx = q ? new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") : null;
    const [used, custs] = await Promise.all([
      MailContact.find({ companyId, ...(rx ? { $or: [{ email: rx }, { name: rx }] } : {}) }, { email: 1, name: 1, uses: 1, lastUsedAt: 1 }).sort({ uses: -1, lastUsedAt: -1 }).limit(20).lean(),
      Customer.find({ companyId, email: { $nin: ["", null] }, ...(rx ? { $or: [{ email: rx }, { name: rx }, { contactPerson: rx }] } : {}) }, { email: 1, name: 1 }).sort({ updatedAt: -1 }).limit(20).lean(),
    ]);
    const out = new Map<string, { email: string; name: string; used: boolean }>();
    for (const u of used) out.set(u.email, { email: u.email, name: u.name ?? "", used: true });
    for (const c of custs) if (c.email && !out.has(c.email)) out.set(c.email, { email: c.email, name: c.name ?? "", used: false });
    res.json({ contacts: [...out.values()].slice(0, 20) });
  }),
);
