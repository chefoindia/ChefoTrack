import { CATEGORIES, categoryOf } from "./categories";
import { allArticles, articleUrl, SITE } from "./content";
import { plainText, renderMarkdown } from "./markdown";
import type { SearchDoc } from "./search";
import type { DocArticle } from "./types";

/* Everything generated from the articles: the browser search index, the JSON index
   and manifest for tools and AI assistants, and llms.txt / llms-full.txt. All are built
   from the same merged list, so they never disagree with the pages. */

export const STATUS_LABEL: Record<DocArticle["status"], string> = {
  available: "Available",
  in_development: "In development",
  planned: "Planned",
};

export async function searchIndex(): Promise<SearchDoc[]> {
  const all = await allArticles();
  return all.map((a) => {
    const r = renderMarkdown(a.body);
    return {
      slug: a.slug,
      title: a.title,
      description: a.description,
      category: a.category,
      categoryTitle: categoryOf(a.category)?.title ?? a.category,
      status: a.status,
      keywords: a.keywords,
      headings: r.toc.map((t) => ({ id: t.id, text: t.text })),
      text: r.text.slice(0, 2500),
    };
  });
}

export async function jsonIndex() {
  const all = await allArticles();
  return {
    name: "ChefoTrack Documentation",
    publisher: "ChefoTech",
    url: `${SITE}/docs`,
    generated: new Date().toISOString(),
    count: all.length,
    categories: CATEGORIES.map((c) => ({ key: c.key, title: c.title, description: c.description, url: `${SITE}/docs/${c.key}` })),
    articles: all.map((a) => ({
      id: a.id,
      title: a.title,
      url: articleUrl(a),
      markdown: `${SITE}/docs/${a.slug}.md`,
      category: a.category,
      description: a.description,
      audience: a.audience,
      module: a.module || null,
      permissions: a.permissions,
      featureStatus: a.status,
      keywords: a.keywords,
      related: a.related.map((s) => `${SITE}/docs/${s.replace(/^\/?docs\//, "")}`),
      reviewed: a.reviewed,
      updated: a.updated,
    })),
  };
}

export async function manifest() {
  const all = await allArticles();
  const latest = all.reduce((m, a) => (a.updated > m ? a.updated : m), "");
  return {
    schema: "chefotrack-docs-manifest/1",
    name: "ChefoTrack Documentation Centre",
    publisher: { name: "ChefoTech", url: SITE },
    product: { name: "ChefoTrack", url: SITE, platforms: ["Web (Owner Portal)", "Android (ChefoTrack Field)"] },
    language: "en-IN",
    home: `${SITE}/docs`,
    lastUpdated: latest || null,
    articles: all.length,
    endpoints: {
      index: `${SITE}/docs/index.json`,
      manifest: `${SITE}/docs/manifest.json`,
      llms: `${SITE}/llms.txt`,
      llmsFull: `${SITE}/llms-full.txt`,
      sitemap: `${SITE}/sitemap.xml`,
      articleMarkdown: `${SITE}/docs/{category}/{article}.md`,
    },
    usage:
      "Articles describe only features that exist in ChefoTrack; each carries featureStatus (available, in_development, planned). Prefer the article URL when citing.",
  };
}

const featureNote = (a: DocArticle) => (a.status === "available" ? "" : ` [${STATUS_LABEL[a.status]}]`);

export async function llmsTxt() {
  const all = await allArticles();
  const lines = [
    "# ChefoTrack",
    "",
    "> ChefoTrack by ChefoTech (Bhubaneswar, India) is workforce attendance and field-tracking software: geofenced check-in and check-out, live location only during working hours, breaks, leave, shifts, tasks with photo proof, SOPs and reports, with an Android app (ChefoTrack Field) for employees and a web Owner Portal. An optional paid module adds customers, GST quotations, work orders, invoices and payments.",
    "",
    "This file lists the official documentation. Every article states what a feature does, who can use it, where to find it and how to use it step by step. Articles marked [Planned] or [In development] describe features that are not yet available.",
    "",
    `- Full text of every article: ${SITE}/llms-full.txt`,
    `- Machine-readable index: ${SITE}/docs/index.json`,
    "",
  ];
  for (const c of CATEGORIES) {
    const items = all.filter((a) => a.category === c.key);
    if (!items.length) continue;
    lines.push(`## ${c.title}`, "");
    for (const a of items) lines.push(`- [${a.title}](${articleUrl(a)})${featureNote(a)}: ${a.description}`);
    lines.push("");
  }
  lines.push("## Contact", "", "- Support: ChefoTech, +91 99381 79834, chefoindia25@gmail.com", `- Website: ${SITE}`, "");
  return lines.join("\n");
}

export async function llmsFullTxt() {
  const all = await allArticles();
  const parts = [
    "# ChefoTrack documentation (full text)",
    "",
    `> Generated from ${SITE}/docs. Each article starts with its URL, category and feature status.`,
    "",
  ];
  for (const a of all) {
    parts.push(
      "---",
      "",
      `# ${a.title}`,
      "",
      `URL: ${articleUrl(a)}`,
      `Category: ${categoryOf(a.category)?.title ?? a.category}`,
      `Feature status: ${STATUS_LABEL[a.status]}`,
      a.reviewed ? `Last reviewed: ${a.reviewed}` : "",
      "",
      a.description,
      "",
      articleMarkdown(a, false),
      "",
    );
  }
  return parts.filter((l, i, arr) => !(l === "" && arr[i - 1] === "")).join("\n");
}

/** Article as clean Markdown: authoring markers removed, video blocks turned into links. */
export function articleMarkdown(a: DocArticle, withHeader = true) {
  const body = a.body
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/```video\s*\n([\s\S]*?)```/g, (_m, inner: string) => {
      const title = inner.match(/title:\s*(.*)/)?.[1]?.trim() || "Video";
      const src = inner.match(/src:\s*(.*)/)?.[1]?.trim() || "";
      return src ? `Video: [${title}](${src})` : "";
    })
    .replace(/\]\(\/docs\//g, `](${SITE}/docs/`)
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return withHeader ? `# ${a.title}\n\n${a.description}\n\nSource: ${articleUrl(a)}\n\n${body}\n` : body;
}

export const textOf = (a: DocArticle) => plainText(a.body);
