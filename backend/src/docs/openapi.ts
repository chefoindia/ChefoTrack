import type { Router } from "express";

/* The OpenAPI document is generated from the routers that are actually mounted,
   so it can never list an endpoint that does not exist. Request and response
   shapes are described in documentation/API.md. */

interface Layer {
  route?: { path: string; methods: Record<string, boolean> };
}

const PUBLIC = new Set([
  "POST /auth/company/register", "POST /auth/login", "POST /auth/refresh", "POST /auth/logout", "POST /auth/forgot-password",
  "POST /auth/reset-password", "POST /auth/verify-email", "POST /employees/activate",
]);

export function buildOpenApi(mounts: [string, Router, string][]) {
  const paths: Record<string, Record<string, unknown>> = {};
  for (const [base, router, tag] of mounts) {
    for (const layer of (router as unknown as { stack: Layer[] }).stack) {
      if (!layer.route) continue;
      const full = (base + (layer.route.path === "/" ? "" : layer.route.path)).replace(/:([A-Za-z]+)/g, "{$1}");
      const params = [...full.matchAll(/\{([A-Za-z]+)\}/g)].map((m) => ({ name: m[1], in: "path", required: true, schema: { type: "string" } }));
      for (const m of Object.keys(layer.route.methods)) {
        const key = `${m.toUpperCase()} ${base}${layer.route.path === "/" ? "" : layer.route.path}`;
        paths[full] ??= {};
        paths[full][m] = {
          tags: [tag],
          summary: key,
          parameters: params,
          ...(PUBLIC.has(key) ? { security: [] } : {}),
          responses: {
            "200": { description: "OK" },
            "400": { description: "Validation error", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
            "401": { description: "Not signed in" },
            "403": { description: "Not allowed" },
          },
        };
      }
    }
  }
  return {
    openapi: "3.0.3",
    info: { title: "ChefoTrack Core API", version: "1.0.0", description: "Employee attendance and field tracking API by ChefoTech. See documentation/API.md for bodies and examples." },
    servers: [{ url: "/api/v1" }],
    components: {
      securitySchemes: { bearer: { type: "http", scheme: "bearer", bearerFormat: "JWT" } },
      schemas: {
        Error: {
          type: "object",
          properties: { error: { type: "object", properties: { code: { type: "string" }, message: { type: "string" }, details: {} } } },
        },
      },
    },
    security: [{ bearer: [] }],
    paths,
  };
}
