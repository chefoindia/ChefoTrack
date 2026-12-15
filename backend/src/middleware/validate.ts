import type { NextFunction, Request, Response } from "express";
import { ZodSchema } from "zod";

type Part = "body" | "query" | "params";

/** Parse and REPLACE req[part] with the validated value, so handlers only see clean input. */
export const validate =
  (schema: ZodSchema, part: Part = "body") =>
  (req: Request, _res: Response, next: NextFunction) => {
    const r = schema.safeParse(req[part]);
    if (!r.success) return next(r.error);
    if (part === "query") Object.defineProperty(req, "query", { value: r.data, writable: true, configurable: true });
    else (req as unknown as Record<string, unknown>)[part] = r.data;
    next();
  };
