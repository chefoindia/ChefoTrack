import type { MetadataRoute } from "next";
import { CATEGORIES } from "@/lib/docs/categories";
import { allArticles, SITE } from "@/lib/docs/content";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const all = await allArticles();
  const used = new Set(all.map((a) => a.category));
  const now = new Date();
  return [
    { url: SITE, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE}/docs`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE}/get-app`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE}/privacy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE}/terms`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE}/delete-account`, changeFrequency: "yearly", priority: 0.2 },
    ...CATEGORIES.filter((c) => used.has(c.key)).map((c) => ({ url: `${SITE}/docs/${c.key}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...all.map((a) => ({ url: `${SITE}/docs/${a.slug}`, lastModified: new Date(a.updated), changeFrequency: "monthly" as const, priority: a.status === "available" ? 0.8 : 0.4 })),
  ];
}
