/* Checks every article in content/docs before it ships:
   front matter, unique ids and addresses, known categories, links and #anchors that
   resolve, and nothing that looks like private data. Exit code 1 on any problem.
   Run: npm run docs:check -w @chefotrack/owner-portal */
import fs from "node:fs";
import path from "node:path";
import { parseFrontMatter } from "../lib/docs/content";
import { CATEGORIES } from "../lib/docs/categories";
import { renderMarkdown } from "../lib/docs/markdown";

const ROOT = path.join(process.cwd(), "content", "docs");
const walk = (d: string): string[] =>
  fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.name.startsWith("_") || e.name.startsWith(".") ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith(".md") && e.name !== "README.md" ? [path.join(d, e.name)] : []));

const errors: string[] = [];
const warn: string[] = [];
const cats = new Set(CATEGORIES.map((c) => c.key));
const docs = walk(ROOT).map((file) => {
  const { data, body } = parseFrontMatter(fs.readFileSync(file, "utf8"));
  const rel = path.relative(ROOT, file).replace(/\\/g, "/");
  return { file: rel, data, body, anchors: new Set(renderMarkdown(body).toc.map((t) => t.id)), html: renderMarkdown(body).html };
});
const ids = new Map<string, string>();
const slugs = new Map<string, (typeof docs)[number]>();
for (const d of docs) {
  const { id, slug, title, category, description, status } = d.data as Record<string, string>;
  for (const k of ["id", "title", "slug", "category", "description"]) if (!d.data[k]) errors.push(`${d.file}: missing front matter "${k}"`);
  if (slug && `${slug}.md` !== d.file) errors.push(`${d.file}: slug "${slug}" does not match the file path`);
  if (category && !cats.has(category)) errors.push(`${d.file}: unknown category "${category}"`);
  if (status && !["available", "in_development", "planned"].includes(status)) errors.push(`${d.file}: bad status "${status}"`);
  if (id && ids.has(id)) errors.push(`${d.file}: id "${id}" also used by ${ids.get(id)}`);
  if (id) ids.set(id, d.file);
  if (slug) slugs.set(slug, d);
  if (description && description.length > 400) errors.push(`${d.file}: description longer than 400 characters`);
  if (!title) continue;
}
const target = (s: string) => {
  const [p, a] = s.replace(/^\/?docs\//, "").split("#");
  return { p, a };
};
for (const d of docs) {
  const links = [...d.body.matchAll(/\]\((\/docs\/[^)\s]+)\)/g)].map((m) => m[1]);
  const rel = Array.isArray(d.data.related) ? (d.data.related as string[]) : [];
  for (const l of [...links, ...rel]) {
    const { p, a } = target(l);
    if (!p || p === "" ) continue;
    if (!p.includes("/")) {
      if (!cats.has(p)) errors.push(`${d.file}: link to unknown category /docs/${p}`);
      continue;
    }
    const t = slugs.get(p);
    if (!t) errors.push(`${d.file}: link to missing article /docs/${p}`);
    else if (a && !t.anchors.has(a)) errors.push(`${d.file}: link to missing anchor /docs/${p}#${a}`);
  }
  for (const a of [...d.body.matchAll(/\]\(#([^)\s]+)\)/g)].map((m) => m[1])) if (!d.anchors.has(a)) errors.push(`${d.file}: in-page link to missing #${a}`);
  // Private data: real-looking e-mails and phone numbers other than ChefoTech's own and example domains.
  const text = d.body.replace(/<!--[\s\S]*?-->/g, "");
  for (const m of text.matchAll(/[\w.+-]+@[\w-]+\.[\w.]+/g)) if (!/(example|chefoindia25@gmail\.com|\.test$)/i.test(m[0])) warn.push(`${d.file}: e-mail address "${m[0]}"`);
  for (const m of text.matchAll(/(?:\+91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/g)) if (!/99381\s?79834|97777\s?05759|9876543210|98765\s?43210|90000/.test(m[0])) warn.push(`${d.file}: phone-like number "${m[0]}"`);
  if (/<script|javascript:/i.test(d.html)) errors.push(`${d.file}: rendered HTML contains script`);
}
const n = new Map<string, number>();
for (const d of docs) n.set(String(d.data.category), (n.get(String(d.data.category)) ?? 0) + 1);
console.log(`${docs.length} articles in ${n.size} categories`);
for (const c of CATEGORIES) if (!n.get(c.key)) warn.push(`category "${c.key}" has no articles`);
for (const w of warn) console.log("warn:", w);
for (const e of errors) console.log("ERROR:", e);
process.exit(errors.length ? 1 : 0);
