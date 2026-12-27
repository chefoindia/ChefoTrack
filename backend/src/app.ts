import express, { type Express, type Router } from "express";
import helmet from "helmet";
import cors from "cors";
import compression from "compression";
import cookieParser from "cookie-parser";
import mongoSanitize from "express-mongo-sanitize";
import rateLimit from "express-rate-limit";
import mongoose from "mongoose";
import swaggerUi from "swagger-ui-express";
import { allowedOrigins, isProd, isTest } from "./config/env";
import { logger } from "./config/logger";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import authRoutes from "./modules/auth/auth.routes";
import employeeRoutes from "./modules/employees/employees.routes";
import settingsRoutes from "./modules/settings/settings.routes";
import attendanceRoutes from "./modules/attendance/attendance.routes";
import { breaks, geofence, locations, tracking } from "./modules/tracking/tracking.routes";
import zoneRoutes from "./modules/zones/zones.routes";
import leaveRoutes from "./modules/leaves/leaves.routes";
import notificationRoutes from "./modules/notifications/notifications.routes";
import userRoutes from "./modules/users/users.routes";
import meRoutes from "./modules/me/me.routes";
import { activity, auditRoutes, dashboard } from "./modules/dashboard/dashboard.routes";
import reportRoutes from "./modules/reports/reports.routes";
import adminRoutes from "./modules/admin/admin.routes";
import { adminDocs, publicDocs } from "./modules/docs/docs.routes";
import billingRoutes from "./modules/billing/billing.routes";
import leadRoutes from "./modules/leads/leads.routes";
import businessRoutes, { publicRoutes } from "./modules/business";
import { buildOpenApi } from "./docs/openapi";

import { mySopRoutes, sopRoutes } from "./modules/sops/sops.routes";
import { myTaskRoutes, taskRoutes } from "./modules/tasks/tasks.routes";
export const MOUNTS: [string, Router, string][] = [
  ["/auth", authRoutes, "Auth"],
  ["/employees", employeeRoutes, "Employees"],
  ["/users", userRoutes, "Staff users"],
  ["/settings", settingsRoutes, "Settings"],
  ["/attendance", attendanceRoutes, "Attendance"],
  ["/tracking", tracking, "Tracking"],
  ["/locations", locations, "Locations"],
  ["/geofence", geofence, "Geofencing"],
  ["/breaks", breaks, "Breaks"],
  ["/zones", zoneRoutes, "Zones"],
  ["/leaves", leaveRoutes, "Leaves"],
  ["/notifications", notificationRoutes, "Notifications"],
  ["/me/sops", mySopRoutes, "My SOPs"],
  ["/me/tasks", myTaskRoutes, "My tasks"],
  ["/me", meRoutes, "Me"],
  ["/sops", sopRoutes, "SOPs"],
  ["/tasks", taskRoutes, "Tasks"],
  ["/dashboard", dashboard, "Dashboard"],
  ["/activity", activity, "Activity"],
  ["/reports", reportRoutes, "Reports"],
  ["/audit", auditRoutes, "Audit"],
  ["/billing", billingRoutes, "Billing"],
  ["/admin/docs", adminDocs, "Docs editor"],
  ["/admin", adminRoutes, "Super admin"],
  ["/leads", leadRoutes, "Website leads"],
  ["/business", businessRoutes, "Quotation & Billing"],
  ["/public/docs", publicDocs, "Documentation"],
  ["/public", publicRoutes, "Public links"],
];

export function createApp(): Express {
  const app = express();
  app.set("trust proxy", 1);
  app.disable("x-powered-by");
  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
  app.use(
    cors({
      origin: (origin, cb) => {
        // No Origin header = the Android app or a server-to-server call.
        if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
        cb(null, false);
      },
      credentials: true,
    }),
  );
  app.use(compression());
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: false, limit: "100kb" }));
  app.use(cookieParser());
  app.use(mongoSanitize({ replaceWith: "_" }));
  if (!isTest) {
    app.use((req, res, next) => {
      const t = Date.now();
      res.on("finish", () => {
        if (req.path !== "/health") logger.http?.(`${req.method} ${req.originalUrl.split("?")[0]} ${res.statusCode} ${Date.now() - t}ms`);
      });
      next();
    });
  }
  app.use("/api/", rateLimit({ windowMs: 60_000, limit: isTest ? 100_000 : 600, standardHeaders: true, legacyHeaders: false }));

  app.get("/health", (_req, res) => {
    const db = mongoose.connection.readyState === 1;
    res.status(db ? 200 : 503).json({ ok: db, service: "chefotrack-core", db: db ? "up" : "down", time: new Date() });
  });

  const v1 = express.Router();
  for (const [path, router] of MOUNTS) v1.use(path, router);
  app.use("/api/v1", v1);

  const spec = buildOpenApi(MOUNTS);
  app.get("/api/v1/openapi.json", (_req, res) => res.json(spec));
  if (!isProd) app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(spec, { customSiteTitle: "ChefoTrack Core API" }));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
