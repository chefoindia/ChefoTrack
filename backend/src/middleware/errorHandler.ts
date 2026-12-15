import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { MulterError } from "multer";
import { logger } from "../config/logger";
import { isProd } from "../config/env";
import { AppError } from "../utils/errors";

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({ error: { code: "ROUTE_NOT_FOUND", message: `No route ${req.method} ${req.path}` } });
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: { code: err.code, message: err.message, details: err.details } });
  }
  if (err instanceof ZodError) {
    const issues = err.issues.map((i) => ({ path: i.path.join("."), message: i.message }));
    const first = issues[0];
    return res.status(400).json({
      error: { code: "VALIDATION", message: first ? `${first.path || "input"}: ${first.message}` : "Invalid input.", details: issues },
    });
  }
  if (err instanceof MulterError) {
    return res.status(400).json({ error: { code: "UPLOAD", message: err.code === "LIMIT_FILE_SIZE" ? "File is too large." : err.message } });
  }
  const e = err as { code?: number; keyValue?: Record<string, unknown>; name?: string; message?: string };
  if (e?.code === 11000) {
    const field = Object.keys(e.keyValue ?? {})[0] ?? "value";
    return res.status(409).json({ error: { code: "DUPLICATE", message: `That ${field} is already in use.`, details: { field } } });
  }
  if (e?.name === "CastError") {
    return res.status(400).json({ error: { code: "BAD_ID", message: "Invalid identifier." } });
  }
  if ((err as { type?: string })?.type === "entity.parse.failed") {
    return res.status(400).json({ error: { code: "BAD_JSON", message: "Malformed JSON body." } });
  }
  logger.error(`Unhandled error on ${req.method} ${req.originalUrl}`, { err: (err as Error)?.stack ?? String(err) });
  res.status(500).json({
    error: { code: "INTERNAL", message: isProd ? "Something went wrong. Please try again." : String((err as Error)?.message ?? err) },
  });
}
