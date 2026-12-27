import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowLeft, ArrowRight, CalendarClock, ChevronRight, Clock3, Users } from "lucide-react";
import { ArticleActions, DocsSidebar, Feedback, MobileToc, Toc } from "@/components/docs/article-tools";
import { STATUS_LABEL } from "@/lib/docs/build";
import { categoryOf } from "@/lib/docs/categories";
import { allArticles, articleUrl, freshness, getArticle, repoArticles, SITE } from "@/lib/docs/content";
import { renderMarkdown } from "@/lib/docs/markdown";
import { jsonLd, navGroups } from "@/lib/docs/nav";

export const revalidate = 300;
export const dynamicParams = true;

type Params = { params: Promise<{ category: string; article: string }> };

export function generateStaticParams() {
  return repoArticles().map((a) => {
    const [category, article] = a.slug.split("/");
    return { category, article };
  });
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { category, article } = await params;
  const found = await getArticle(`${category}/${article}`);
  if (!found) return {};
  const a = found.article;
  const cat = categoryOf(a.category)?.title ?? "";
  return {
    title: a.title,
    description: a.description,
    keywords: a.keywords,
    alternates: { canonical: `/docs/${a.slug}`, types: { "text/markdown": `/docs/${a.slug}.md` } },
    openGraph: { title: a.title, description: a.description, url: articleUrl(a), type: "article", siteName: "ChefoTrack Docs", section: cat, modifiedTime: a.updated },
    twitter: { card: "summary", title: a.title, description: a.description },
    robots: a.status === "available" ? undefined : { index: true, follow: true },
  };
}

const AUDIENCE: Record<string, string> = {
  owner: "Company owners",
  admin: "Company admins",
  supervisor: "Supervisors",
  manager: "Managers",
  accountant: "Accountants",
  employee: "Employees",
};

const readMinutes = (text: string) => Math.max(1, Math.round(text.split(/\s+/).length / 200));

export default async function ArticlePage({ params }: Params) {
  const { category, article } = await params;
  const found = await getArticle(`${category}/${article}`);
  if (!found) notFound();
  const { article: a, prev, next, related } = found;
  const all = await allArticles();
  const cat = categoryOf(a.category);
  const r = renderMarkdown(a.body);
  const fresh = freshness(a);

  const graph: Record<string, unknown>[] = [
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Docs", item: `${SITE}/docs` },
        { "@type": "ListItem", position: 2, name: cat?.title ?? a.category, item: `${SITE}/docs/${a.category}` },
        { "@type": "ListItem", position: 3, name: a.title, item: articleUrl(a) },
      ],
    },
    {
      "@type": "TechArticle",
      headline: a.title,
      description: a.description,
      url: articleUrl(a),
      dateModified: a.updated,
      ...(a.reviewed ? { lastReviewed: a.reviewed } : {}),
      inLanguage: "en-IN",
      keywords: a.keywords.join(", "),
      articleSection: cat?.title,
      author: { "@type": "Organization", name: "ChefoTech", url: SITE },
      publisher: { "@type": "Organization", name: "ChefoTech", logo: { "@type": "ImageObject", url: `${SITE}/chefotech-logo.png` } },
      about: { "@type": "SoftwareApplication", name: "ChefoTrack", applicationCategory: "BusinessApplication", operatingSystem: "Web, Android" },
    },
  ];
  if (r.faqs.length) {
    graph.push({
      "@type": "FAQPage",
      mainEntity: r.faqs.slice(0, 20).map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    });
  }

  return (
    <div className="mx-auto flex max-w-[1400px] gap-8 px-4 sm:px-6">
      <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-64 shrink-0 overflow-y-auto border-r border-line py-6 pr-3 lg:block doc-noprint">
        <DocsSidebar groups={navGroups(all)} />
      </aside>

      <main id="doc-main" className="min-w-0 flex-1 py-8 lg:py-10">
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd({ "@context": "https://schema.org", "@graph": graph })} />
        <article className="mx-auto max-w-3xl">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-sm text-muted doc-noprint">
            <Link href="/docs" className="hover:text-ink">
              Docs
            </Link>
            <ChevronRight className="size-3.5" />
            <Link href={`/docs/${a.category}`} className="hover:text-ink">
              {cat?.title}
            </Link>
          </nav>

          <header className="mt-4 border-b border-line pb-6">
            <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{a.title}</h1>
            {a.description && <p className="mt-3 text-lg text-muted">{a.description}</p>}
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
              {a.audience.length > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <Users className="size-4" />
                  {a.audience.map((x) => AUDIENCE[x] ?? x).join(", ")}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Clock3 className="size-4" />
                {readMinutes(r.text)} min read
              </span>
              <span className={`inline-flex items-center gap-1.5 ${fresh.stale ? "text-[#8a6400]" : ""}`} title={fresh.stale ? "This article has not been checked against the product recently." : undefined}>
                <CalendarClock className="size-4" />
                {fresh.label}
              </span>
              <span className="ml-auto">
                <ArticleActions />
              </span>
            </div>
          </header>

          {a.status !== "available" && (
            <div className="mt-6 flex gap-3 rounded-xl border border-accent-400 bg-accent-50 p-4 text-sm" role="note">
              <AlertTriangle className="size-5 shrink-0 text-accent-600" />
              <p>
                <b>{STATUS_LABEL[a.status]}.</b> This feature is not available in ChefoTrack yet. This page describes what is planned so you can prepare; it may change
                before release.
              </p>
            </div>
          )}

          <div className="mt-6">
            <MobileToc items={r.toc} />
          </div>

          <div className="doc-prose mt-6" dangerouslySetInnerHTML={{ __html: r.html }} />

          {related.length > 0 && (
            <section className="mt-12 doc-noprint" aria-labelledby="related">
              <h2 id="related" className="text-lg font-bold">
                Related articles
              </h2>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {related.map((x) => (
                  <li key={x.slug}>
                    <Link href={`/docs/${x.slug}`} className="block h-full rounded-xl border border-line p-3 text-sm hover:border-brand-300">
                      <span className="font-semibold text-ink">{x.title}</span>
                      <span className="mt-0.5 line-clamp-2 block text-muted">{x.description}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="mt-10">
            <Feedback docId={a.id} />
          </div>

          <nav className="mt-8 grid gap-3 border-t border-line pt-6 sm:grid-cols-2 doc-noprint" aria-label="Previous and next article">
            {prev ? (
              <Link href={`/docs/${prev.slug}`} className="group rounded-xl border border-line p-4 hover:border-brand-300">
                <span className="flex items-center gap-1 text-xs text-muted">
                  <ArrowLeft className="size-3.5" /> Previous
                </span>
                <span className="mt-1 block font-semibold group-hover:text-brand-700">{prev.title}</span>
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link href={`/docs/${next.slug}`} className="group rounded-xl border border-line p-4 text-right hover:border-brand-300">
                <span className="flex items-center justify-end gap-1 text-xs text-muted">
                  Next <ArrowRight className="size-3.5" />
                </span>
                <span className="mt-1 block font-semibold group-hover:text-brand-700">{next.title}</span>
              </Link>
            )}
          </nav>
          <p className="mt-6 text-xs text-muted">
            Still stuck? Call or WhatsApp <a className="text-brand-600 underline" href="https://wa.me/919938179834">+91 99381 79834</a> and mention this page:{" "}
            <span className="break-all">{articleUrl(a)}</span>
          </p>
        </article>
      </main>

      <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-56 shrink-0 overflow-y-auto py-10 xl:block doc-noprint">
        <Toc items={r.toc} />
      </aside>
    </div>
  );
}
