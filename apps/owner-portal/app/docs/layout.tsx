import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT, LegalLinks } from "@/components/legal";
import { DocsHeader } from "@/components/docs/header";
import { allArticles, SITE } from "@/lib/docs/content";
import { navGroups } from "@/lib/docs/nav";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "ChefoTrack Documentation", template: "%s · ChefoTrack Docs" },
  description: "Official ChefoTrack help: set up your company, add employees, attendance, live tracking, zones, leave, tasks, quotations, invoices and payments — step by step.",
  alternates: { types: { "text/plain": "/llms.txt" } },
};

export default async function DocsLayout({ children }: { children: React.ReactNode }) {
  const groups = navGroups(await allArticles());
  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <a href="#doc-main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:shadow">
        Skip to content
      </a>
      <DocsHeader groups={groups} />
      <div className="flex-1">{children}</div>
      <footer className="border-t border-line bg-surface/50 py-8 doc-noprint">
        <div className="mx-auto grid max-w-[1400px] gap-6 px-4 text-sm text-muted sm:px-6 md:grid-cols-3">
          <div>
            <p className="font-semibold text-ink">Still need help?</p>
            <p className="mt-1">
              Call or WhatsApp <a className="text-brand-600 hover:underline" href={CONTACT.phoneHref}>{CONTACT.phone}</a>
              <br />
              E-mail <a className="text-brand-600 hover:underline" href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
            </p>
          </div>
          <div>
            <p className="font-semibold text-ink">For tools and AI assistants</p>
            <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
              <Link className="hover:text-ink" href="/llms.txt">llms.txt</Link>
              <Link className="hover:text-ink" href="/docs/index.json">index.json</Link>
              <Link className="hover:text-ink" href="/docs/api">Docs API</Link>
              <Link className="hover:text-ink" href="/sitemap.xml">Sitemap</Link>
            </p>
          </div>
          <div className="md:text-right">
            <p>© 2026 {CONTACT.company}, Bhubaneswar</p>
            <LegalLinks className="mt-1 flex flex-wrap gap-4 md:justify-end" />
          </div>
        </div>
      </footer>
    </div>
  );
}
