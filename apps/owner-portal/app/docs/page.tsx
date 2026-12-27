import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Smartphone, Wrench } from "lucide-react";
import { CategoryIcon } from "@/components/docs/icons";
import { SearchTrigger } from "@/components/docs/search";
import { CATEGORIES } from "@/lib/docs/categories";
import { allArticles, SITE } from "@/lib/docs/content";
import { jsonLd } from "@/lib/docs/nav";

export const revalidate = 300;

export const metadata: Metadata = {
  title: { absolute: "ChefoTrack Documentation — help, guides and troubleshooting" },
  description:
    "Step-by-step help for ChefoTrack: register your company, add employees, geofenced attendance, live tracking, leave, tasks, GST quotations, invoices and payments.",
  alternates: { canonical: "/docs" },
  openGraph: { title: "ChefoTrack Documentation", description: "Guides, how-tos and troubleshooting for ChefoTrack.", url: `${SITE}/docs`, siteName: "ChefoTrack", type: "website" },
};

const START = [
  "getting-started/what-is-chefotrack",
  "getting-started/onboarding-checklist",
  "employees/add-and-invite-employees",
  "attendance/check-in-check-out",
  "zones/create-work-zone",
  "location/live-tracking",
];
const POPULAR = [
  "quotations/create-quotation",
  "invoices/create-invoice",
  "payments/record-payment",
  "leaves/approve-leave",
  "attendance/corrections",
  "pdf-templates/customize-template",
];

export default async function DocsHome() {
  const all = await allArticles();
  const bySlug = new Map(all.map((a) => [a.slug, a]));
  const pick = (slugs: string[], fallbackCat: string) => {
    const found = slugs.map((s) => bySlug.get(s)).filter((a): a is NonNullable<typeof a> => !!a);
    if (found.length >= 4) return found.slice(0, 6);
    return [...found, ...all.filter((a) => a.category === fallbackCat && !found.includes(a))].slice(0, 6);
  };
  const start = pick(START, "getting-started");
  const popular = pick(POPULAR, "quotations");
  const counts = new Map<string, number>();
  for (const a of all) counts.set(a.category, (counts.get(a.category) ?? 0) + 1);
  const groups = [...new Set(CATEGORIES.map((c) => c.group))];
  const troubleshooting = all.filter((a) => a.category === "troubleshooting").slice(0, 8);

  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", "@id": `${SITE}/#org`, name: "ChefoTech", url: SITE, logo: `${SITE}/chefotech-logo.png`, contactPoint: { "@type": "ContactPoint", telephone: "+91-99381-79834", contactType: "customer support", areaServed: "IN", availableLanguage: ["en", "hi", "or"] } },
      { "@type": "SoftwareApplication", name: "ChefoTrack", applicationCategory: "BusinessApplication", operatingSystem: "Web, Android", publisher: { "@id": `${SITE}/#org` }, url: SITE, offers: { "@type": "Offer", price: "99", priceCurrency: "INR", description: "Per active employee per month, prorated by day; 14-day free trial" } },
      { "@type": "WebSite", "@id": `${SITE}/docs#site`, name: "ChefoTrack Documentation", url: `${SITE}/docs`, publisher: { "@id": `${SITE}/#org` }, potentialAction: { "@type": "SearchAction", target: `${SITE}/docs/search?q={search_term_string}`, "query-input": "required name=search_term_string" } },
    ],
  };

  return (
    <main id="doc-main">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(ld)} />
      <section className="border-b border-line bg-gradient-to-b from-brand-50 to-white">
        <div className="mx-auto max-w-3xl px-4 py-14 text-center sm:py-20">
          <p className="text-sm font-semibold uppercase tracking-wider text-brand-600">ChefoTrack Help Centre</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-5xl">How can we help?</h1>
          <p className="mx-auto mt-4 max-w-xl text-muted sm:text-lg">
            Step-by-step guides for the Owner Portal and the ChefoTrack Field app — from your first check-in to your first GST invoice.
          </p>
          <div className="mx-auto mt-8 max-w-xl">
            <SearchTrigger large />
          </div>
          <p className="mt-3 text-xs text-muted">{all.length} articles · works on your phone · press Ctrl K anywhere to search</p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-14 px-4 py-12 sm:px-6">
        <section aria-labelledby="start">
          <div className="flex items-end justify-between gap-4">
            <h2 id="start" className="text-xl font-bold">
              New to ChefoTrack? Start here
            </h2>
            <Link href="/docs/getting-started" className="hidden text-sm font-medium text-brand-600 hover:underline sm:block">
              All getting-started guides
            </Link>
          </div>
          <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {start.map((a, i) => (
              <li key={a.slug}>
                <Link href={`/docs/${a.slug}`} className="group flex h-full gap-3 rounded-2xl border border-line p-4 transition hover:border-brand-300 hover:shadow-sm">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-500 text-sm font-bold text-white">{i + 1}</span>
                  <span>
                    <span className="font-semibold text-ink group-hover:text-brand-700">{a.title}</span>
                    <span className="mt-1 line-clamp-2 block text-sm text-muted">{a.description}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>

        {groups.map((g) => {
          const cats = CATEGORIES.filter((c) => c.group === g && counts.get(c.key));
          if (!cats.length) return null;
          return (
            <section key={g} aria-label={g}>
              <h2 className="text-xl font-bold">{g}</h2>
              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {cats.map((c) => (
                  <Link key={c.key} href={`/docs/${c.key}`} className="group flex gap-4 rounded-2xl border border-line p-5 transition hover:border-brand-300 hover:shadow-sm">
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600 group-hover:bg-brand-500 group-hover:text-white">
                      <CategoryIcon name={c.icon} className="size-5" />
                    </span>
                    <span>
                      <span className="font-semibold text-ink">{c.title}</span>
                      <span className="mt-1 block text-sm text-muted">{c.description}</span>
                      <span className="mt-2 block text-xs font-medium text-brand-600">
                        {counts.get(c.key)} {counts.get(c.key) === 1 ? "article" : "articles"}
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}

        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-line p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <ArrowRight className="size-5 text-brand-500" /> Popular guides
            </h2>
            <ul className="mt-4 divide-y divide-line">
              {popular.map((a) => (
                <li key={a.slug}>
                  <Link href={`/docs/${a.slug}`} className="flex items-center justify-between gap-3 py-2.5 text-sm hover:text-brand-700">
                    {a.title}
                    <ArrowRight className="size-4 shrink-0 text-muted" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-line p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <Wrench className="size-5 text-brand-500" /> Something not working?
            </h2>
            <ul className="mt-4 divide-y divide-line">
              {troubleshooting.map((a) => (
                <li key={a.slug}>
                  <Link href={`/docs/${a.slug}`} className="flex items-center justify-between gap-3 py-2.5 text-sm hover:text-brand-700">
                    {a.title}
                    <ArrowRight className="size-4 shrink-0 text-muted" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="flex flex-col items-start gap-4 rounded-2xl bg-brand-800 p-6 text-white sm:flex-row sm:items-center sm:p-8">
          <Smartphone className="size-10 shrink-0 text-accent-400" />
          <div className="flex-1">
            <h2 className="text-lg font-bold">Your employees use the ChefoTrack Field app</h2>
            <p className="mt-1 text-sm text-white/80">Check in, breaks, leave, tasks and SOPs — on Android. Send them this guide when they install it.</p>
          </div>
          <Link href="/docs/field-app" className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-brand-800 hover:bg-brand-50">
            Field app guide
          </Link>
        </section>
      </div>
    </main>
  );
}
