import path from "node:path";
import type { NextConfig } from "next";

/* The portal lives in an npm-workspaces monorepo: dependencies are hoisted to the
   repository root, so Turbopack and output tracing are pointed there. */
const root = path.join(__dirname, "..", "..");

/* ChefoTrack Core's origin. By default the browser does NOT call it directly: /api/v1/* and
   /socket.io/* are proxied through this Next server, so the API is same-origin for the browser.
   Two reasons: Chrome refuses to connect to port 5070 at all (it is on its "unsafe ports" list, SIP),
   and a same-origin API keeps the HttpOnly refresh cookie first-party. Set
   NEXT_PUBLIC_API_DIRECT=true to call NEXT_PUBLIC_API_URL from the browser instead (production on a
   separate, standard-port API host). */
const API = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5070").replace(/\/+$/, "");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ["@chefotrack/shared-types"],
  outputFileTracingRoot: root,
  turbopack: { root },
  // The docs read their Markdown at runtime when a page is refreshed (ISR): ship it with every route that does.
  outputFileTracingIncludes: {
    "/docs/**": ["./content/docs/**/*"],
    "/docs": ["./content/docs/**/*"],
    "/docs-md/**": ["./content/docs/**/*"],
    "/llms.txt": ["./content/docs/**/*"],
    "/llms-full.txt": ["./content/docs/**/*"],
    "/sitemap.xml": ["./content/docs/**/*"],
    "/admin/docs": ["./content/docs/**/*"],
  },
  // Socket.IO polls "/socket.io/?EIO=4…" — a trailing-slash redirect would break it.
  skipTrailingSlashRedirect: true,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
  async rewrites() {
    return [
      // An article as plain Markdown: /docs/<category>/<article>.md
      { source: "/docs/:category/:article.md", destination: "/docs-md/:category/:article" },
      { source: "/api/v1/:path*", destination: `${API}/api/v1/:path*` },
      { source: "/socket.io", destination: `${API}/socket.io/` },
      { source: "/socket.io/", destination: `${API}/socket.io/` },
      { source: "/socket.io/:path+", destination: `${API}/socket.io/:path+` },
    ];
  },
};

export default nextConfig;
