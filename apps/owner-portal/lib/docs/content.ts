import fs from "node:fs";
import path from "node:path";
import { cache } from "react";
import { CATEGORIES } from "./categories";
import type { DocArticle } from "./types";

/* Where articles come from.

   1. Markdown files in content/docs — shipped with the portal, so the public docs never
      wait on ChefoTrack Core (which sleeps when idle on its hosting plan).
   2. Articles ChefoTech published from the docs editor (/api/v1/public/docs/articles).
      An editor article replaces the file with the same id; an archived one hides it.

   If the API cannot be reached, the files alone are served. */

export const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://track.chefo.in").replace(/\/+$/, "");
const API = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5070").replace(/\/+$/, "");
/* The portal's own folder normally; the monorepo root when the server starts from there. */
export const DOCS_ROOT = [path.join(process.cwd(), "content", "docs"), path.join(process.cwd(), "apps", "owner-portal", "content", "docs")].find((p) => fs.existsSync(p)) ?? path.join(process.cwd(), "content", "docs");

/* ---------------- front matter ---------------- */

function parseValue(raw: string): unknown {
  const v = raw.trim();
  if (v.startsWith("[") && v.endsWith("]")) {
    const inner = v.slice(1, -1).trim();
    if (!inner) return [];
    const out: string[] = [];
    let cur = "";
    let q: string | null = null;
    for (const ch of inner) {
      if (q) {
        if (ch === q) q = null;
        else cur += ch;
      } else if (ch === '"' || ch === "'") q = ch;
      else if (ch === ",") {
        out.push(cur.trim());
        cur = "";
      } else cur += ch;
    }
    if (cur.trim()) out.push(cur.trim());
    return out.filter(Boolean);
  }
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) return v.slice(1, -1).replace(/\\"/g, '"');
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
  return v;
}

export function parseFrontMatter(src: string): { data: Record<string, unknown>; body: string } {
  const m = src.replace(/^\uFEFF/, "").match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { data: {}, body: src };
  const data: Record<string, unknown> = {};
  for (const line of m[1].split(/\r?\n/)) {
    const l = line.replace(/\s+#\s.*$/, ""); // trailing comment
    const i = l.indexOf(":");
    if (i < 1 || /^\s/.test(l)) continue;
    data[l.slice(0, i).trim()] = parseValue(l.slice(i + 1));
  }
  return { data, body: m[2] };
}

const arr = (v: unknown) => (Array.isArray(v) ? v.map(String) : typeof v === "string" && v ? [v] : []);
const str = (v: unknown, d = "") => (v === undefined || v === null ? d : String(v));

function toArticle(data: Record<string, unknown>, body: string, file: string, mtime: Date): DocArticle | null {
  const slug = str(data.slug);
  const id = str(data.id);
  if (!slug || !id || !data.title) return null;
  const status = str(data.status, "available");
  const reviewed = data.reviewed ? str(data.reviewed).slice(0, 10) : null;
  return {
    id,
    title: str(data.title),
    slug,
    category: str(data.category, slug.split("/")[0]),
    order: typeof data.order === "number" ? data.order : 100,
    description: str(data.description),
    audience: arr(data.audience),
    module: str(data.module),
    permissions: arr(data.permissions),
    status: (["available", "in_development", "planned"].includes(status) ? status : "available") as DocArticle["status"],
    keywords: arr(data.keywords),
    related: arr(data.related),
    reviewed,
    updated: (reviewed ? new Date(`${reviewed}T00:00:00+05:30`) : mtime).toISOString(),
    body: body.trim(),
    source: "repo",
    version: null,
    author: "ChefoTech",
    reviewer: "",
  };
  void file;
}

function walk(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.name.startsWith("_") || e.name.startsWith(".")) return [];
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return walk(p);
    return e.name.endsWith(".md") && e.name !== "README.md" ? [p] : [];
  });
}

let repoCache: { at: number; items: DocArticle[] } | null = null;
/** The Markdown articles shipped with the portal. */
export function repoArticles(): DocArticle[] {
  if (repoCache && (process.env.NODE_ENV === "production" || Date.now() - repoCache.at < 2000)) return repoCache.items;
  const items: DocArticle[] = [];
  for (const file of walk(DOCS_ROOT)) {
    const src = fs.readFileSync(file, "utf8");
    const { data, body } = parseFrontMatter(src);
    const a = toArticle(data, body, file, fs.statSync(file).mtime);
    if (a) items.push(a);
  }
  repoCache = { at: Date.now(), items };
  return items;
}

interface EditorArticle {
  docId: string;
  title: string;
  slug: string;
  category: string;
  order: number;
  description: string;
  audience: string[];
  module: string;
  permissions: string[];
  featureStatus: DocArticle["status"];
  keywords: string[];
  related: string[];
  body: string;
  version: number | null;
  author: string;
  reviewer: string;
  reviewedAt: string | null;
  updatedAt: string;
}

/** Published articles from the docs editor. Cached for two minutes; an unreachable API means none. */
async function editorArticles(): Promise<{ items: DocArticle[]; archived: string[] }> {
  try {
    const res = await fetch(`${API}/api/v1/public/docs/articles`, { next: { revalidate: 120, tags: ["docs"] }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return { items: [], archived: [] };
    const j = (await res.json()) as { items: EditorArticle[]; archived: string[] };
    return {
      archived: j.archived ?? [],
      items: (j.items ?? []).map((e) => ({
        id: e.docId,
        title: e.title,
        slug: e.slug,
        category: e.category,
        order: e.order ?? 100,
        description: e.description ?? "",
        audience: e.audience ?? [],
        module: e.module ?? "",
        permissions: e.permissions ?? [],
        status: e.featureStatus ?? "available",
        keywords: e.keywords ?? [],
        related: e.related ?? [],
        reviewed: e.reviewedAt ? e.reviewedAt.slice(0, 10) : null,
        updated: e.updatedAt ?? new Date().toISOString(),
        body: e.body ?? "",
        source: "editor" as const,
        version: e.version ?? null,
        author: e.author ?? "",
        reviewer: e.reviewer ?? "",
      })),
    };
  } catch {
    return { items: [], archived: [] };
  }
}

const catIndex = new Map(CATEGORIES.map((c, i) => [c.key, i]));
const sortArticles = (a: DocArticle, b: DocArticle) =>
  (catIndex.get(a.category) ?? 99) - (catIndex.get(b.category) ?? 99) || a.order - b.order || a.title.localeCompare(b.title);

/** Every public article, in reading order. */
export const allArticles = cache(async (): Promise<DocArticle[]> => {
  const files = repoArticles();
  const { items, archived } = await editorArticles();
  const byId = new Map(files.map((a) => [a.id, a]));
  for (const e of items) byId.set(e.id, e);
  for (const id of archived) byId.delete(id);
  // A slug belongs to one article: an editor article wins over a file with the same slug.
  const bySlug = new Map<string, DocArticle>();
  for (const a of byId.values()) {
    const prev = bySlug.get(a.slug);
    if (!prev || (a.source === "editor" && prev.source !== "editor")) bySlug.set(a.slug, a);
  }
  return [...bySlug.values()].filter((a) => catIndex.has(a.category)).sort(sortArticles);
});

export async function getArticle(slug: string) {
  const all = await allArticles();
  const i = all.findIndex((a) => a.slug === slug);
  if (i < 0) return null;
  const a = all[i];
  const sameCat = all.filter((x) => x.category === a.category);
  const j = sameCat.findIndex((x) => x.slug === slug);
  return {
    article: a,
    prev: i > 0 ? all[i - 1] : null,
    next: i < all.length - 1 ? all[i + 1] : null,
    siblings: sameCat,
    index: j,
    related: a.related.map((s) => all.find((x) => x.slug === s.replace(/^\/?docs\//, "").replace(/#.*$/, ""))).filter((x): x is DocArticle => !!x),
  };
}

export const articleUrl = (a: Pick<DocArticle, "slug">) => `${SITE}/docs/${a.slug}`;

/** Reviewed more than six months ago, or never: shown as "may be out of date". */
export function freshness(a: DocArticle) {
  if (!a.reviewed) return { label: "Not yet reviewed", stale: true };
  const days = (Date.now() - new Date(a.reviewed).getTime()) / 86400_000;
  return { label: `Reviewed ${new Date(a.reviewed).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`, stale: days > 183 };
}
