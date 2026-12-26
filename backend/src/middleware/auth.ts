import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { Types } from "mongoose";
import type { Permission, Role } from "@chefotrack/shared-types";
import { PERMISSIONS, PORTAL_ROLES } from "@chefotrack/shared-types";
import { env } from "../config/env";
import { Company, CompanySettings, DEFAULT_ROLE_PERMISSIONS, Employee, User, Zone } from "../models";
import { forbidden, unauthorized } from "../utils/errors";

export interface AccessClaims {
  sub: string;
  role: Role;
  cid: string | null;
  eid: string | null;
}

export interface AuthContext {
  userId: Types.ObjectId;
  role: Role;
  name: string;
  companyId: Types.ObjectId | null;
  employeeId: Types.ObjectId | null;
  permissions: Set<Permission>;
  /** Supervisors only: the employees they may see. null = every employee of the company. */
  employeeScope: Types.ObjectId[] | null;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}

export function signAccessToken(c: AccessClaims): string {
  return jwt.sign(c, env.JWT_ACCESS_SECRET, { expiresIn: env.ACCESS_TOKEN_TTL as jwt.SignOptions["expiresIn"], issuer: "chefotrack" });
}

export function verifyAccessToken(token: string): AccessClaims {
  return jwt.verify(token, env.JWT_ACCESS_SECRET, { issuer: "chefotrack" }) as AccessClaims;
}

/* A short in-process cache so every request does not re-read the user, the
   company and its permission table. Mutations call invalidateAuthCache. */
type Cached = { at: number; ctx: Omit<AuthContext, "employeeScope"> & { scopeAt?: number; scope?: Types.ObjectId[] | null } };
const cache = new Map<string, Cached>();
const TTL = 30_000;
export function invalidateAuthCache(userId?: string) {
  if (userId) cache.delete(userId);
  else cache.clear();
}

async function permissionsFor(role: Role, companyId: Types.ObjectId | null): Promise<Set<Permission>> {
  if (role === "company_owner") return new Set(PERMISSIONS);
  if (role === "super_admin" || role === "employee" || !companyId) return new Set();
  const s = await CompanySettings.findOne({ companyId }, { permissions: 1 }).lean();
  // A company saved before this role existed has no list for it: the role's defaults apply.
  const saved = (s?.permissions as Record<string, string[] | undefined> | undefined)?.[role];
  const list = (saved ?? DEFAULT_ROLE_PERMISSIONS[role as keyof typeof DEFAULT_ROLE_PERMISSIONS] ?? []) as Permission[];
  return new Set(list.filter((p) => (PERMISSIONS as readonly string[]).includes(p)));
}

async function supervisorScope(userId: Types.ObjectId, companyId: Types.ObjectId): Promise<Types.ObjectId[]> {
  const zones = await Zone.find({ companyId, deletedAt: null, supervisorUserIds: userId }, { _id: 1 }).lean();
  const zoneIds = zones.map((z) => z._id);
  const emps = await Employee.find(
    { companyId, deletedAt: null, $or: [{ supervisorUserId: userId }, ...(zoneIds.length ? [{ zoneIds: { $in: zoneIds } }] : [])] },
    { _id: 1 },
  ).lean();
  return emps.map((e) => e._id);
}

export async function resolveContext(claims: AccessClaims): Promise<AuthContext> {
  const hit = cache.get(claims.sub);
  let base: Cached["ctx"];
  if (hit && Date.now() - hit.at < TTL) {
    base = hit.ctx;
  } else {
    const user = await User.findById(claims.sub, { name: 1, role: 1, status: 1, companyId: 1, employeeId: 1, passwordChangedAt: 1 }).lean();
    if (!user || user.status !== "active") throw unauthorized("This account is not active.", "ACCOUNT_INACTIVE");
    if (user.companyId) {
      const company = await Company.findById(user.companyId, { status: 1 }).lean();
      if (!company) throw unauthorized("Company not found.");
      if (company.status !== "active") throw forbidden("This company account is suspended. Contact ChefoTech support.", "COMPANY_SUSPENDED");
    }
    base = {
      userId: user._id,
      role: user.role as Role,
      name: user.name,
      companyId: (user.companyId as Types.ObjectId) ?? null,
      employeeId: (user.employeeId as Types.ObjectId) ?? null,
      permissions: await permissionsFor(user.role as Role, (user.companyId as Types.ObjectId) ?? null),
    };
    cache.set(claims.sub, { at: Date.now(), ctx: base });
  }
  let employeeScope: Types.ObjectId[] | null = null;
  if (base.role === "supervisor" && base.companyId) {
    const c = cache.get(claims.sub)!;
    if (!c.ctx.scope || !c.ctx.scopeAt || Date.now() - c.ctx.scopeAt > TTL) {
      c.ctx.scope = await supervisorScope(base.userId, base.companyId);
      c.ctx.scopeAt = Date.now();
    }
    employeeScope = c.ctx.scope;
  }
  return { ...base, employeeScope };
}

export function bearer(req: Request): string | null {
  const h = req.headers.authorization;
  if (h?.startsWith("Bearer ")) return h.slice(7).trim();
  return null;
}

/** Requires a valid access token. Sets req.auth. */
export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = bearer(req);
    if (!token) throw unauthorized("Sign in to continue.", "NO_TOKEN");
    let claims: AccessClaims;
    try {
      claims = verifyAccessToken(token);
    } catch (e) {
      throw unauthorized((e as Error).name === "TokenExpiredError" ? "Session expired." : "Invalid session.", "TOKEN_INVALID");
    }
    req.auth = await resolveContext(claims);
    next();
  } catch (e) {
    next(e);
  }
}

export const requireRole =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.auth) return next(unauthorized());
    if (!roles.includes(req.auth.role)) return next(forbidden());
    next();
  };

/** Owner-side staff (owner, admin, supervisor, accountant, manager) holding every listed permission. */
export const requirePermission =
  (...perms: Permission[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    const a = req.auth;
    if (!a) return next(unauthorized());
    if (!a.companyId || !(PORTAL_ROLES as readonly string[]).includes(a.role)) return next(forbidden());
    for (const p of perms) if (!a.permissions.has(p)) return next(forbidden(`Missing permission: ${p}.`, "MISSING_PERMISSION"));
    next();
  };

/** The signed-in employee (Android app). */
export const requireEmployee = (req: Request, _res: Response, next: NextFunction) => {
  const a = req.auth;
  if (!a) return next(unauthorized());
  if (a.role !== "employee" || !a.employeeId || !a.companyId) return next(forbidden("Only employees can do this."));
  next();
};

/** Company id of the caller — every query of company data starts from here, never from the request body. */
export function cid(req: Request): Types.ObjectId {
  if (!req.auth?.companyId) throw forbidden("No company on this session.");
  return req.auth.companyId;
}

/** Mongo filter limiting employee-keyed records to what the caller may see. */
export function employeeFilter(req: Request, field = "employeeId"): Record<string, unknown> {
  const scope = req.auth?.employeeScope;
  return scope ? { [field]: { $in: scope } } : {};
}

/** Owner-side staff holding ANY of the listed permissions (pages that several roles read). */
export const requireAnyPermission =
  (...perms: Permission[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    const a = req.auth;
    if (!a) return next(unauthorized());
    if (!a.companyId || !(PORTAL_ROLES as readonly string[]).includes(a.role)) return next(forbidden());
    if (!perms.some((p) => a.permissions.has(p))) return next(forbidden(`Missing permission: ${perms.join(" or ")}.`, "MISSING_PERMISSION"));
    next();
  };

/** Throws unless the caller may see this employee. */
export function assertEmployeeInScope(req: Request, employeeId: Types.ObjectId | string) {
  const scope = req.auth?.employeeScope;
  if (scope && !scope.some((s) => s.equals(employeeId))) throw forbidden("This employee is not assigned to you.");
}
