import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand";

/* Shared, plain layout for the public legal pages (/privacy, /terms, /delete-account). Server components, no auth. */

export const LEGAL_UPDATED = "15 December 2026";

export const CONTACT = {
  company: "ChefoTech",
  person: "Rakesh Biswal",
  phone: "+91 99381 79834",
  phoneHref: "tel:+919938179834",
  phone2: "+91 97777 05759",
  phone2Href: "tel:+919777705759",
  email: "chefoindia25@gmail.com",
  address: "Kanan Vihar Phase 2, KIIT Square, Bhubaneswar, Odisha, India",
};

export function LegalPage({ title, intro, children }: { title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-surface/40">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-4 px-5">
          <Logo subtitle="by ChefoTech" />
          <Link href="/login" className="text-sm font-medium text-brand-600 hover:underline">
            Sign in
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-10 sm:py-14">
        <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">{title}</h1>
        <p className="mt-2 text-sm text-muted">Last updated: {LEGAL_UPDATED}</p>
        {intro && <div className="mt-6 text-[15px] leading-relaxed text-ink">{intro}</div>}
        <div className="mt-8 space-y-8 rounded-2xl border border-line bg-white p-5 shadow-xs sm:p-8">{children}</div>
      </main>
      <LegalFooter />
    </div>
  );
}

export function LegalSection({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20">
      <h2 className="text-lg font-semibold text-ink">{title}</h2>
      <div className="mt-2 space-y-3 text-[15px] leading-relaxed text-slate-700 [&_a]:font-medium [&_a]:text-brand-600 [&_a:hover]:underline [&_b]:text-ink [&_li]:pl-1 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
        {children}
      </div>
    </section>
  );
}

export function ContactBlock() {
  return (
    <address className="not-italic">
      <b>{CONTACT.company}</b> — {CONTACT.person}
      <br />
      Phone: <a href={CONTACT.phoneHref}>{CONTACT.phone}</a> / <a href={CONTACT.phone2Href}>{CONTACT.phone2}</a>
      <br />
      E-mail: <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
      <br />
      {CONTACT.address}
    </address>
  );
}

/** Links to the legal pages — used in the landing and auth footers. */
export function LegalLinks({ className }: { className?: string }) {
  return (
    <nav aria-label="Legal" className={className}>
      <Link href="/privacy" className="hover:text-ink">
        Privacy
      </Link>
      <Link href="/terms" className="hover:text-ink">
        Terms
      </Link>
      <Link href="/delete-account" className="hover:text-ink">
        Delete account
      </Link>
    </nav>
  );
}

function LegalFooter() {
  return (
    <footer className="border-t border-line bg-white py-6">
      <div className="mx-auto flex max-w-3xl flex-col items-center justify-between gap-3 px-5 text-sm text-muted sm:flex-row">
        <p>© 2026 ChefoTech, Bhubaneswar</p>
        <LegalLinks className="flex flex-wrap justify-center gap-4" />
      </div>
    </footer>
  );
}
