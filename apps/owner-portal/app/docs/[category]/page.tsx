import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ChevronRight } from "lucide-react";
import { DocsSidebar } from "@/components/docs/article-tools";
import { CategoryIcon } from "@/components/docs/icons";
import { StatusPill } from "@/components/docs/search";
import { CATEGORIES, categoryOf } from "@/lib/docs/categories";
import { allArticles, SITE } from "@/lib/docs/content";
import { jsonLd, navGroups } from "@/lib/docs/nav";

export const revalidate = 300;

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ category: c.key }));
}

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }): Promise<Metadata> {
  const c = categoryOf((await params).category);
  if (!c) return {};
  return {
    title: c.title,
    description: c.description,
    alternates: { canonical: `/docs/${c.key}` },
    openGraph: { title: `${c.title} · ChefoTrack Docs`, description: c.description, url: `${SITE}/docs/${c.key}`, type: "website" },
  };
}

export default async function CategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const key = (await params).category;
  const c = categoryOf(key);
  if (!c) notFound();
  const all = await allArticles();
  const items = all.filter((a) => a.category === key);
  if (!items.length) notFound();

  const ld = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Docs", item: `${SITE}/docs` },
      { "@type": "ListItem", position: 2, name: c.title, item: `${SITE}/docs/${c.key}` },
    ],
  };

  return (
    <div className="mx-auto flex max-w-[1400px] gap-8 px-4 sm:px-6">
      <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-64 shrink-0 overflow-y-auto border-r border-line py-6 pr-3 lg:block">
        <DocsSidebar groups={navGroups(all)} />
      </aside>
      <main id="doc-main" className="min-w-0 flex-1 py-8 lg:py-10">
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(ld)} />
        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm text-muted">
          <Link href="/docs" className="hover:text-ink">
            Docs
          </Link>
          <ChevronRight className="size-3.5" />
          <span className="text-ink">{c.title}</span>
        </nav>
        <header className="mt-5 flex items-start gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
            <CategoryIcon name={c.icon} className="size-6" />
          </span>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{c.title}</h1>
            <p className="mt-2 max-w-2xl text-muted">{c.description}</p>
          </div>
        </header>
        <ul className="mt-8 grid max-w-4xl gap-3">
          {items.map((a) => (
            <li key={a.slug}>
              <Link href={`/docs/${a.slug}`} className="group flex items-center gap-4 rounded-2xl border border-line p-4 transition hover:border-brand-300 hover:shadow-sm">
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-ink group-hover:text-brand-700">{a.title}</span>
                    <StatusPill status={a.status} />
                  </span>
                  <span className="mt-1 block text-sm text-muted">{a.description}</span>
                </span>
                <ArrowRight className="size-4 shrink-0 text-muted group-hover:text-brand-600" />
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
