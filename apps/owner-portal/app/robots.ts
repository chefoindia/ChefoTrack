import type { MetadataRoute } from "next";
import { SITE } from "@/lib/docs/content";

/* Public pages and the docs are open to search engines and AI crawlers; the signed-in
   app, the admin area and private links (quotation approval) are not. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/docs", "/llms.txt", "/llms-full.txt"],
        disallow: ["/api/", "/admin", "/q/", "/dashboard", "/onboarding", "/docs/search", "/activate", "/reset-password"],
      },
    ],
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  };
}
