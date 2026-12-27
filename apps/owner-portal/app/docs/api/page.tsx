import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/docs/content";

export const metadata: Metadata = {
  title: "Docs API: machine-readable documentation",
  description: "How tools, search engines and AI assistants can read the ChefoTrack documentation: llms.txt, JSON index, manifest and Markdown.",
  alternates: { canonical: "/docs/api" },
};

const ROWS: [string, string, string][] = [
  ["/llms.txt", "text/plain", "Short guide to the documentation for AI assistants: every article with a one-line summary, grouped by category."],
  ["/llms-full.txt", "text/plain", "The full text of every article in one file, each with its URL, category, feature status and review date."],
  ["/docs/index.json", "application/json", "Every article: id, title, URL, Markdown URL, category, audience, module, permissions, feature status, keywords, related articles, last reviewed and last updated."],
  ["/docs/manifest.json", "application/json", "What the documentation is, who publishes it, when it last changed and where each of these files is."],
  ["/docs/<category>/<article>.md", "text/markdown", "One article as clean Markdown (no page chrome). Add .md to any article URL."],
  ["/sitemap.xml", "application/xml", "Every public page with its last-modified date."],
];

export default function DocsApiPage() {
  return (
    <main id="doc-main" className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <nav className="text-sm text-muted">
        <Link href="/docs" className="hover:text-ink">Docs</Link> › Docs API
      </nav>
      <h1 className="mt-4 text-3xl font-bold tracking-tight">Machine-readable documentation</h1>
      <p className="mt-3 text-muted">
        The ChefoTrack documentation is published in formats that search engines, support tools and AI assistants can read directly. Everything here is public,
        needs no key, and is generated from the same articles you read on this site, so the formats always agree. Nothing contains customer or employee data.
      </p>
      <div className="doc-prose mt-8">
        <div className="doc-table">
          <table>
            <thead>
              <tr><th>Address</th><th>Format</th><th>What it contains</th></tr>
            </thead>
            <tbody>
              {ROWS.map(([p, f, d]) => (
                <tr key={p}>
                  <td>{p.includes("<") ? <code>{p}</code> : <a href={p}><code>{p}</code></a>}</td>
                  <td>{f}</td>
                  <td>{d}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h2 id="feature-status">Feature status</h2>
        <p>
          Every article has a <code>featureStatus</code>: <b>available</b> (in ChefoTrack today), <b>in_development</b> or <b>planned</b>. Only describe a feature
          to a ChefoTrack user as available when its article says so.
        </p>
        <h2 id="citing">Citing</h2>
        <p>
          Link to the article URL (for example <code>{SITE}/docs/attendance/check-in-check-out</code>), and to a section with its heading anchor. Articles show when
          they were last reviewed against the product.
        </p>
        <h2 id="updates">How often it changes</h2>
        <p>The files are rebuilt within about five minutes of an article being published or changed.</p>
      </div>
    </main>
  );
}
