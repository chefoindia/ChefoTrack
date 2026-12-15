import type { NextFunction, Request, RequestHandler, Response } from "express";

/** An error the client is meant to read: status, stable code, plain message. */
export class AppError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export const badRequest = (message: string, details?: unknown, code = "BAD_REQUEST") => new AppError(400, code, message, details);
export const unauthorized = (message = "Sign in again.", code = "UNAUTHORIZED") => new AppError(401, code, message);
export const forbidden = (message = "You do not have permission to do this.", code = "FORBIDDEN") => new AppError(403, code, message);
export const notFound = (what = "Record") => new AppError(404, "NOT_FOUND", `${what} not found.`);
export const conflict = (message: string, code = "CONFLICT", details?: unknown) => new AppError(409, code, message, details);
export const paymentRequired = (message: string, code = "PLAN_LIMIT") => new AppError(402, code, message);

/** Wrap an async route so a rejected promise reaches the error handler. */
export const ah =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    fn(req, res, next).catch(next);
  };
