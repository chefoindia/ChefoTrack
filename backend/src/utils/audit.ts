import type { Request } from "express";
import { Types } from "mongoose";
import { AuditLog } from "../models";
import { logger } from "../config/logger";

/** Append-only audit entry. Never throws — an audit failure must not undo the action, but it is logged. */
export async function audit(
  req: Request | null,
  e: {
    action: string;
    entity: string;
    entityId?: string | Types.ObjectId | null;
    before?: unknown;
    after?: unknown;
    meta?: unknown;
    companyId?: Types.ObjectId | null;
  },
) {
  try {
    await AuditLog.create({
      companyId: e.companyId ?? req?.auth?.companyId ?? null,
      actorId: req?.auth?.userId ?? null,
      actorRole: req?.auth?.role ?? null,
      actorName: req?.auth?.name ?? null,
      action: e.action,
      entity: e.entity,
      entityId: e.entityId ? String(e.entityId) : null,
      before: e.before ?? null,
      after: e.after ?? null,
      meta: e.meta ?? null,
      ip: req?.ip ?? null,
    });
  } catch (err) {
    logger.error("audit write failed", { action: e.action, err: (err as Error).message });
  }
}
