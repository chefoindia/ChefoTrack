import type { Server as HttpServer } from "node:http";
import { Server, Socket } from "socket.io";
import { Types } from "mongoose";
import { allowedOrigins } from "../config/env";
import { logger } from "../config/logger";
import { resolveContext, verifyAccessToken, type AuthContext } from "../middleware/auth";
import { Zone } from "../models";

/* Rooms:
   company:<cid>:staff   owner + admins holding tracking.view (whole company)
   user:<userId>         per-user pushes (notifications), every role
   employee:<eid>        the employee's own app
   Supervisors get an employee's events through user:<supervisorUserId>.
   Nothing is ever emitted globally. */

let io: Server | null = null;

export function initSockets(server: HttpServer): Server {
  io = new Server(server, {
    cors: { origin: allowedOrigins, credentials: true },
    path: "/socket.io",
  });
  io.use(async (socket, next) => {
    try {
      const token = (socket.handshake.auth?.token as string) || (socket.handshake.headers.authorization ?? "").replace(/^Bearer /, "");
      if (!token) return next(new Error("UNAUTHORIZED"));
      const ctx = await resolveContext(verifyAccessToken(token));
      (socket.data as { auth: AuthContext }).auth = ctx;
      next();
    } catch {
      next(new Error("UNAUTHORIZED"));
    }
  });
  io.on("connection", (socket: Socket) => {
    const a = (socket.data as { auth: AuthContext }).auth;
    socket.join(`user:${a.userId}`);
    if (a.role === "employee" && a.employeeId) socket.join(`employee:${a.employeeId}`);
    if (a.companyId && (a.role === "company_owner" || a.role === "company_admin") && a.permissions.has("tracking.view")) {
      socket.join(`company:${a.companyId}:staff`);
    }
    socket.emit("ready", { role: a.role });
  });
  logger.info("Socket.IO ready");
  return io;
}

export const getIO = () => io;

const zoneSupCache = new Map<string, { at: number; map: Map<string, string[]> }>();
async function zoneSupervisors(companyId: Types.ObjectId): Promise<Map<string, string[]>> {
  const k = String(companyId);
  const hit = zoneSupCache.get(k);
  if (hit && Date.now() - hit.at < 30_000) return hit.map;
  const zones = await Zone.find({ companyId, deletedAt: null }, { supervisorUserIds: 1 }).lean();
  const map = new Map(zones.map((z) => [String(z._id), (z.supervisorUserIds ?? []).map(String)]));
  zoneSupCache.set(k, { at: Date.now(), map });
  return map;
}
export const invalidateZoneSupervisors = (companyId: Types.ObjectId | string) => zoneSupCache.delete(String(companyId));

export interface EmployeeRef {
  _id: Types.ObjectId;
  companyId: Types.ObjectId;
  supervisorUserId?: Types.ObjectId | null;
  zoneIds?: Types.ObjectId[];
}

/** Supervisors who may see this employee: the direct one plus the supervisors of the employee's zones. */
export async function supervisorsOf(e: EmployeeRef): Promise<string[]> {
  const out = new Set<string>();
  if (e.supervisorUserId) out.add(String(e.supervisorUserId));
  if (e.zoneIds?.length) {
    const map = await zoneSupervisors(e.companyId);
    for (const z of e.zoneIds) for (const u of map.get(String(z)) ?? []) out.add(u);
  }
  return [...out];
}

/** Send an employee-related event to the staff allowed to see that employee. */
export async function emitEmployeeEvent(e: EmployeeRef, event: string, payload: unknown) {
  if (!io) return;
  const sups = await supervisorsOf(e);
  let target = io.to(`company:${e.companyId}:staff`);
  for (const s of sups) target = target.to(`user:${s}`);
  target.emit(event, payload);
}

export function emitToUser(userId: Types.ObjectId | string, event: string, payload: unknown) {
  io?.to(`user:${userId}`).emit(event, payload);
}

export function emitToEmployee(employeeId: Types.ObjectId | string, event: string, payload: unknown) {
  io?.to(`employee:${employeeId}`).emit(event, payload);
}
