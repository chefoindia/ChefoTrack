import { Marked, type Token, type Tokens } from "marked";
import type { Faq, TocItem } from "./types";

/* Markdown → HTML for docs articles. Raw HTML in an article is never passed through:
   it is shown as text (screenshot markers, which are HTML comments, are dropped).
   Extras: heading anchors, callouts (> [!NOTE]), ```flow diagrams, ```video players. */

export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function slugify(s: string) {
  return (
    s
      .toLowerCase()
      .replace(/<[^>]+>/g, "")
      .replace(/&[a-z]+;/g, "")
      .replace(/[`*_~]/g, "")
      .replace(/[^a-z0-9\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-") || "section"
  );
}

const CALLOUT: Record<string, string> = { NOTE: "Note", TIP: "Tip", IMPORTANT: "Important", WARNING: "Warning", CAUTION: "Warning" };

/** Remove the invisible authoring markers before parsing. */
export const cleanBody = (md: string) => md.replace(/<!--[\s\S]*?-->/g, "").replace(/\n{3,}/g, "\n\n");

function keyValues(text: string) {
  const out: Record<string, string> = {};
  let last = "";
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^([a-z]+):\s?(.*)$/i);
    if (m) {
      last = m[1].toLowerCase();
      out[last] = m[2].trim();
    } else if (last && line.trim()) out[last] += `\n${line.trim()}`;
  }
  return out;
}

function videoEmbed(src: string) {
  const yt = src.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{6,})/);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}?rel=0`;
  const vm = src.match(/vimeo\.com\/(\d+)/);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}`;
  return null;
}

function renderVideo(text: string) {
  const v = keyValues(text);
  // Hosted players over https, or ChefoTrack's own clips under /docs-assets/.
  if (!v.src || !/^(https:\/\/|\/docs-assets\/)/.test(v.src)) return "";
  const title = esc(v.title || "Video tutorial");
  const meta = `<div class="doc-video-meta"><span class="doc-video-title">${title}</span>${v.duration ? `<span class="doc-video-duration">${esc(v.duration)}</span>` : ""}</div>`;
  const embed = videoEmbed(v.src);
  const player = embed
    ? `<div class="doc-video-frame"><iframe src="${esc(embed)}" title="${title}" loading="lazy" allow="accelerometer; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`
    : `<video class="doc-video-el" controls preload="metadata" playsinline${v.poster ? ` poster="${esc(v.poster)}"` : ""}><source src="${esc(v.src)}" />${
        v.captions ? `<track kind="captions" src="${esc(v.captions)}" srclang="en" label="English" default />` : ""
      }Your browser cannot play this video. <a href="${esc(v.src)}">Download it</a>.</video>`;
  const transcript = v.transcript
    ? `<details class="doc-transcript"><summary>Read the transcript</summary>${v.transcript
        .split(/\n+/)
        .map((p) => `<p>${esc(p)}</p>`)
        .join("")}</details>`
    : "";
  return `<figure class="doc-video" data-video>${player}${meta}${transcript}</figure>`;
}

function renderFlow(text: string) {
  const rows = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  return `<div class="doc-flow" role="img" aria-label="${esc(rows.join(". ").replace(/->/g, "then"))}">${rows
    .map(
      (r) =>
        `<div class="doc-flow-row">${r
          .split(/\s*->\s*/)
          .map((s) => `<span class="doc-flow-step">${esc(s)}</span>`)
          .join('<span class="doc-flow-arrow" aria-hidden="true">→</span>')}</div>`,
    )
    .join("")}</div>`;
}

function makeMarked(ids: Map<string, number>) {
  const unique = (base: string) => {
    const n = ids.get(base) ?? 0;
    ids.set(base, n + 1);
    return n ? `${base}-${n}` : base;
  };
  const m = new Marked({ gfm: true, breaks: false });
  m.use({
    renderer: {
      html(token: Tokens.HTML | Tokens.Tag) {
        const t = token.text ?? "";
        return /^\s*<!--/.test(t) ? "" : esc(t);
      },
      heading(this: { parser: { parseInline(t: Token[]): string } }, token: Tokens.Heading) {
        const inner = this.parser.parseInline(token.tokens);
        const id = unique(slugify(token.text));
        if (token.depth === 1) return `<h2 id="${id}">${inner}</h2>`;
        return `<h${token.depth} id="${id}"><a class="doc-anchor" href="#${id}" aria-label="Link to this section">#</a>${inner}</h${token.depth}>`;
      },
      code(token: Tokens.Code) {
        const lang = (token.lang || "").trim().toLowerCase();
        if (lang === "video") return renderVideo(token.text);
        if (lang === "flow") return renderFlow(token.text);
        return `<pre class="doc-code"><code${lang ? ` data-lang="${esc(lang)}"` : ""}>${esc(token.text)}</code></pre>`;
      },
      blockquote(this: { parser: { parse(t: Token[]): string } }, token: Tokens.Blockquote) {
        let html = this.parser.parse(token.tokens);
        const mm = html.match(/^<p>\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/);
        if (mm) {
          html = html.replace(mm[0], "<p>").replace(/^<p>\s*<\/p>/, "");
          const kind = mm[1] === "CAUTION" ? "WARNING" : mm[1];
          return `<aside class="doc-callout doc-callout-${kind.toLowerCase()}" role="note"><p class="doc-callout-title">${CALLOUT[kind]}</p>${html}</aside>`;
        }
        return `<blockquote>${html}</blockquote>`;
      },
      link(this: { parser: { parseInline(t: Token[]): string } }, token: Tokens.Link) {
        const inner = this.parser.parseInline(token.tokens);
        const href = token.href || "";
        const external = /^https?:\/\//.test(href) && !href.startsWith("https://track.chefo.in");
        const safe = /^(https?:|mailto:|tel:|\/|#)/.test(href) ? href : "#";
        return `<a href="${esc(safe)}"${token.title ? ` title="${esc(token.title)}"` : ""}${external ? ' target="_blank" rel="noopener noreferrer"' : ""}>${inner}</a>`;
      },
      image(token: Tokens.Image) {
        const src = token.href || "";
        if (!/^(https:\/\/|\/)/.test(src)) return "";
        const cap = token.title ? `<figcaption>${esc(token.title)}</figcaption>` : "";
        return `<figure class="doc-figure"><a href="${esc(src)}" target="_blank" rel="noopener"><img src="${esc(src)}" alt="${esc(token.text || token.title || "")}" loading="lazy" decoding="async" /></a>${cap}</figure>`;
      },
      table(this: { parser: { parseInline(t: Token[]): string } }, token: Tokens.Table) {
        const cell = (c: Tokens.TableCell, tag: "th" | "td", i: number) => {
          const align = token.align[i];
          return `<${tag}${align ? ` style="text-align:${align}"` : ""}>${this.parser.parseInline(c.tokens)}</${tag}>`;
        };
        const head = `<tr>${token.header.map((c, i) => cell(c, "th", i)).join("")}</tr>`;
        const body = token.rows.map((r) => `<tr>${r.map((c, i) => cell(c, "td", i)).join("")}</tr>`).join("");
        return `<div class="doc-table"><table><thead>${head}</thead><tbody>${body}</tbody></table></div>`;
      },
    },
  });
  return m;
}

export interface Rendered {
  html: string;
  toc: TocItem[];
  faqs: Faq[];
  text: string;
}

const inlineText = (s: string) =>
  s
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[`*_]/g, "")
    .replace(/\s+/g, " ")
    .trim();

/** Plain text of an article body: for search, snippets, llms-full and FAQ answers. */
export function plainText(md: string) {
  return cleanBody(md)
    .replace(/```(video|flow)[\s\S]*?```/g, (b) => (b.startsWith("```flow") ? b.replace(/```flow|```/g, "").replace(/->/g, "→") : ""))
    .replace(/```[\s\S]*?```/g, "")
    .replace(/^>\s?\[!(\w+)\]\s*$/gm, "$1:")
    .replace(/^>\s?/gm, "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\|?\s*:?-{3,}.*$/gm, "")
    .replace(/\|/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[`*_]/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

export function renderMarkdown(md: string): Rendered {
  const ids = new Map<string, number>();
  const body = cleanBody(md);
  const marked = makeMarked(ids);
  const tokens = marked.lexer(body);

  // Table of contents and FAQ, from the same token stream the HTML is built from.
  const tocIds = new Map<string, number>();
  const toc: TocItem[] = [];
  const faqs: Faq[] = [];
  let inFaq = false;
  let current: Faq | null = null;
  for (const t of tokens) {
    if (t.type === "heading") {
      const h = t as Tokens.Heading;
      const base = slugify(h.text);
      const n = tocIds.get(base) ?? 0;
      tocIds.set(base, n + 1);
      const id = n ? `${base}-${n}` : base;
      if (h.depth === 2 || h.depth === 3) toc.push({ id, text: inlineText(h.text), depth: h.depth as 2 | 3 });
      if (h.depth <= 2) {
        inFaq = /frequently asked questions|^faq/i.test(h.text);
        current = null;
      } else if (inFaq && h.depth === 3) {
        current = { q: inlineText(h.text), a: "" };
        faqs.push(current);
      }
    } else if (inFaq && current && t.type !== "space") {
      current.a = `${current.a}\n${plainText(t.raw)}`.trim();
    }
  }
  const html = marked.parser(tokens);
  return { html, toc, faqs: faqs.filter((f) => f.a), text: plainText(md) };
}
