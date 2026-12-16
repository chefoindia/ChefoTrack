"use client";

import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlarmClock,
  ArrowRight,
  BadgeCheck,
  Building2,
  CalendarCheck2,
  Check,
  ChevronDown,
  ClipboardCheck,
  ClipboardList,
  Coins,
  Download,
  FileSpreadsheet,
  HardHat,
  HeartPulse,
  Languages,
  Loader2,
  LogIn,
  Mail,
  MapPin,
  MapPinned,
  MessageCircle,
  Navigation,
  Phone,
  Radio,
  RotateCcw,
  Route,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Smartphone,
  Truck,
  UserCheck,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { API_BASE } from "@/lib/api";
import { FIELD_APP } from "@/lib/field-app";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/brand";
import { HeroDemo } from "./hero-demo";
import { GuidedShot } from "./guided-shot";
import { TOURS, type LaptopFeature, type Tour } from "./tours";
import { AppPhone, type PhoneFeature } from "./app-phone";
import { TasksSpotlight } from "./tasks-spotlight";
import { ADDRESS, COPY, LANGS, PHONE2_DISPLAY, PHONE2_TEL, PHONE_DISPLAY, PHONE_TEL, SUPPORT_EMAIL, WHATSAPP, type Copy, type FeatureKey, type Lang } from "./copy";

const SHOT = "/marketing/screens";

/* Every feature plays as a guided tour over a real owner-portal screenshot (see tours.ts). */
const FEATURE_ORDER: ({ key: LaptopFeature; icon: LucideIcon; device: "laptop" } | { key: PhoneFeature; icon: LucideIcon; device: "phone" })[] = [
  { key: "live", icon: Radio, device: "laptop" },
  { key: "checkin", icon: UserCheck, device: "phone" },
  { key: "zones", icon: MapPinned, device: "laptop" },
  { key: "alarm", icon: AlarmClock, device: "phone" },
  { key: "route", icon: Route, device: "laptop" },
  { key: "leaves", icon: ClipboardCheck, device: "phone" },
  { key: "register", icon: CalendarCheck2, device: "laptop" },
  { key: "recheck", icon: RotateCcw, device: "phone" },
  { key: "reports", icon: FileSpreadsheet, device: "laptop" },
  { key: "sops", icon: BadgeCheck, device: "phone" },
  { key: "control", icon: SlidersHorizontal, device: "laptop" },
  { key: "honest", icon: ShieldCheck, device: "phone" },
];

const WHO_ICONS: LucideIcon[] = [ShoppingBag, Wrench, Truck, Coins, ShieldCheck, HardHat, HeartPulse, Navigation];
const APP_ICONS: LucideIcon[] = [UserCheck, ShieldCheck, ClipboardCheck, Route];
const TEAM_SIZES = ["1-10", "11-25", "26-50", "51-100", "100+"] as const;
const INTERESTS = ["live_tracking", "attendance", "tasks", "zones", "leaves", "breaks", "reports", "sops", "alerts"] as const;

const FONT: Record<Lang, string> = { en: "", hi: "font-hi", or: "font-or" };

export function Landing() {
  const [lang, setLang] = useState<Lang>("en");
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("lang");
    const saved = (fromUrl || localStorage.getItem("ct_lang")) as Lang | null;
    if (saved && saved in COPY) setLang(saved);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang === "or" ? "or" : lang;
    localStorage.setItem("ct_lang", lang);
  }, [lang]);
  const t = COPY[lang];

  return (
    <div className={cn("overflow-x-clip bg-white pb-20 text-ink md:pb-0", FONT[lang])}>
      {/* ---------- top bar ---------- */}
      <header className="sticky top-0 z-40 border-b border-line/70 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-3 sm:gap-4 sm:px-6">
          <Logo subtitle="by ChefoTech" className="shrink-0" />
          <nav className="ml-4 hidden items-center gap-4 whitespace-nowrap text-[15px] text-muted xl:flex" aria-label="Sections">
            <a href="#tasks" className="inline-flex items-center gap-1.5 font-semibold text-ink hover:text-brand-700">
              {t.nav.tasks}
              <span className="rounded-full bg-accent-500 px-1.5 py-px text-[11px] font-bold uppercase text-ink">{t.tasks.badge}</span>
            </a>
            <a href="#features" className="hover:text-ink">{t.nav.features}</a>
            <a href="#how" className="hover:text-ink">{t.nav.how}</a>
            <a href="#app" className="hover:text-ink">{t.nav.app}</a>
            <a href="#price" className="hover:text-ink">{t.nav.price}</a>
            <a href="#faq" className="hidden hover:text-ink 2xl:inline">{t.nav.faq}</a>
          </nav>
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <LangSwitch lang={lang} onChange={setLang} />
            <a href={`tel:${PHONE_TEL}`} className="hidden items-center gap-2 whitespace-nowrap rounded-full px-3 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50 lg:flex xl:hidden 2xl:flex">
              <Phone className="size-4" /> {PHONE_DISPLAY}
            </a>
            <Link
              href="/get-app"
              aria-label={t.download.nav}
              title={t.download.nav}
              className="grid size-8 shrink-0 place-items-center rounded-full border border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100 sm:size-9 lg:hidden"
            >
              <Download className="size-4" />
            </Link>
            <Link
              href="/get-app"
              className="hidden items-center gap-1.5 whitespace-nowrap rounded-full border border-brand-200 bg-brand-50 px-3 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-100 lg:flex"
            >
              <Download className="size-4" /> {t.download.nav}
            </Link>
            <Link
              href="/login"
              aria-label={t.nav.signIn}
              className="grid size-8 shrink-0 place-items-center rounded-full border border-line bg-white text-ink shadow-xs hover:border-brand-300 hover:text-brand-700 sm:hidden"
            >
              <LogIn className="size-4" />
            </Link>
            <Link
              href="/login"
              className="hidden items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-ink shadow-xs hover:border-brand-300 hover:text-brand-700 sm:flex"
            >
              <LogIn className="size-4" /> {t.nav.signIn}
            </Link>
            <a href="#quote" className="hidden whitespace-nowrap rounded-full bg-accent-500 px-4 py-2 text-sm font-semibold text-ink shadow-sm hover:bg-accent-400 md:block">
              {t.quote}
            </a>
          </div>
        </div>
      </header>

      <main>
        {/* ---------- hero ---------- */}
        <section className="relative overflow-hidden bg-[#0b1f3f] text-white">
          <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(31,95,175,0.55),transparent_60%),radial-gradient(ellipse_at_bottom_left,rgba(242,183,5,0.12),transparent_55%)]" />
          <div aria-hidden className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(rgba(255,255,255,.6)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.6)_1px,transparent_1px)] [background-size:44px_44px]" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pb-24 lg:pt-20">
            <div>
              {/* The newest module, announced first. */}
              <a href="#tasks" className="group mb-4 flex w-fit items-center gap-2 rounded-full bg-accent-500/15 py-1 pl-1 pr-3 text-sm font-semibold text-accent-400 ring-1 ring-accent-500/40 hover:bg-accent-500/25">
                <span className="rounded-full bg-accent-500 px-2 py-0.5 text-xs font-bold uppercase text-ink">{t.tasks.badge}</span>
                {t.tasks.title}
                <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
              </a>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-sm text-white/85">
                <MapPin className="size-4 text-accent-400" /> {t.hero.badge}
              </span>
              <h1 className="mt-5 text-[2.1rem] font-bold leading-[1.15] tracking-tight sm:text-5xl lg:text-[3.4rem]">
                {t.hero.title} <span className="text-accent-400">{t.hero.highlight}</span>
              </h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/80">{t.hero.sub}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href={`tel:${PHONE_TEL}`} className="inline-flex items-center gap-2 rounded-xl bg-accent-500 px-6 py-3.5 text-base font-bold text-ink shadow-lg shadow-black/20 hover:bg-accent-400">
                  <Phone className="size-5" /> {t.call}
                </a>
                <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-[#25D366] px-6 py-3.5 text-base font-bold text-white shadow-lg shadow-black/20 hover:brightness-105">
                  <MessageCircle className="size-5" /> {t.whatsapp}
                </a>
                <a href="#quote" className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-6 py-3.5 text-base font-semibold text-white hover:bg-white/10">
                  {t.quote} <ArrowRight className="size-5" />
                </a>
              </div>
              <ul className="mt-8 grid gap-2.5 text-[15px] text-white/85 sm:grid-cols-2">
                {t.hero.trust.map((x) => (
                  <li key={x} className="flex items-center gap-2">
                    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-emerald-400/20 text-emerald-300">
                      <Check className="size-3.5" />
                    </span>
                    {x}
                  </li>
                ))}
              </ul>
            </div>
            <div className="relative mx-auto w-full max-w-[660px]">
              <HeroDemo lang={lang} />
            </div>
          </div>
        </section>

        {/* ---------- numbers ---------- */}
        <section className="border-b border-line bg-white">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-px bg-line px-0 sm:px-6 lg:grid-cols-4">
            {t.numbers.map((n) => (
              <div key={n.label} className="bg-white px-5 py-6 text-center">
                <p className="text-3xl font-bold text-brand-600">{n.value}</p>
                <p className="mt-1 text-sm text-muted">{n.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ---------- problems ---------- */}
        <section className="bg-surface py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <SectionHead title={t.problems.title} sub={t.problems.sub} />
            <div className="mt-10 grid gap-4 md:grid-cols-2">
              {t.problems.items.map((p) => (
                <div key={p.q} className="flex gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-danger-50 text-xl">😟</span>
                  <div>
                    <p className="text-lg font-semibold leading-snug">{p.q}</p>
                    <p className="mt-2 flex items-start gap-2 text-[15px] text-emerald-800">
                      <Check className="mt-0.5 size-5 shrink-0 text-emerald-600" /> {p.a}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- NEW: task assign ---------- */}
        <TasksSpotlight lang={lang} />

        {/* ---------- features ---------- */}
        <section id="features" className="scroll-mt-20 py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <SectionHead title={t.featuresTitle} sub={t.featuresSub} />
            <FeatureIndex t={t} />
            <div className="mt-6 space-y-20 sm:space-y-28">
              {FEATURE_ORDER.map((f, i) => {
                const c = t.features[f.key];
                const flip = i % 2 === 1;
                return (
                  <article key={f.key} id={`f-${f.key}`} className="grid scroll-mt-24 items-center gap-10 lg:grid-cols-2 lg:gap-16">
                    <div className={cn(flip && "lg:order-2")}>
                      <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-sm font-semibold text-brand-700">
                        <f.icon className="size-4" /> {c.tag}
                      </span>
                      <h3 className="mt-4 text-2xl font-bold leading-tight sm:text-3xl">{c.title}</h3>
                      <p className="mt-4 text-[17px] leading-relaxed text-muted">{c.text}</p>
                      <ul className="mt-6 space-y-3">
                        {c.points.map((p) => (
                          <li key={p} className="flex items-start gap-3 text-[16px]">
                            <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700">
                              <Check className="size-4" />
                            </span>
                            {p}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className={cn("relative", flip && "lg:order-1")}>
                      <div aria-hidden className="absolute inset-4 -z-10 rounded-[2rem] bg-gradient-to-br from-brand-100 via-brand-50 to-accent-50 blur-2xl" />
                      {f.device === "laptop" ? <TourLaptop tour={TOURS[f.key]} alt={c.title} lang={lang} /> : <AppPhone feature={f.key} lang={lang} />}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* ---------- how it works ---------- */}
        <section id="how" className="scroll-mt-20 bg-[#0b1f3f] py-16 text-white sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <SectionHead title={t.how.title} sub={t.how.sub} dark />
            <ol className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {t.how.steps.map((s, i) => {
                const Icon = [Phone, UserCheck, Smartphone, MapPinned][i];
                return (
                  <li key={s.title} className="relative rounded-2xl border border-white/10 bg-white/5 p-6">
                    <span className="absolute -top-4 left-6 grid size-8 place-items-center rounded-full bg-accent-500 text-sm font-bold text-ink">{i + 1}</span>
                    <Icon className="size-9 text-accent-400" />
                    <p className="mt-4 text-xl font-semibold">{s.title}</p>
                    <p className="mt-2 text-[15px] leading-relaxed text-white/75">{s.text}</p>
                  </li>
                );
              })}
            </ol>
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              <a href={`tel:${PHONE_TEL}`} className="inline-flex items-center gap-2 rounded-xl bg-accent-500 px-6 py-3.5 font-bold text-ink hover:bg-accent-400">
                <Phone className="size-5" /> {t.call} · {PHONE_DISPLAY}
              </a>
              <Link href="/register" className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-6 py-3.5 font-semibold hover:bg-white/10">
                {lang === "en" ? "Start free trial" : t.quote} <ArrowRight className="size-5" />
              </Link>
            </div>
          </div>
        </section>

        {/* ---------- staff app ---------- */}
        <section id="app" className="scroll-mt-20 py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <SectionHead title={t.app.title} sub={t.app.sub} />
            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {t.app.shots.map((s, i) => {
                const Icon = APP_ICONS[i];
                return (
                  <div key={s.title} className="rounded-2xl border border-line bg-white p-6 shadow-sm">
                    <span className="grid size-12 place-items-center rounded-xl bg-brand-50 text-brand-600">
                      <Icon className="size-6" />
                    </span>
                    <p className="mt-4 text-lg font-semibold">{s.title}</p>
                    <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{s.text}</p>
                  </div>
                );
              })}
            </div>
            <DownloadPanel t={t} />
          </div>
        </section>

        {/* ---------- who it is for ---------- */}
        <section className="bg-surface py-16 sm:py-24">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
            <div>
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{t.who.title}</h2>
              <p className="mt-3 text-lg text-muted">{t.who.sub}</p>
              <ul className="mt-8 grid grid-cols-2 gap-3">
                {t.who.items.map((w, i) => {
                  const Icon = WHO_ICONS[i] ?? Building2;
                  return (
                    <li key={w} className="flex items-center gap-3 rounded-xl border border-line bg-white px-4 py-3.5 text-[15px] font-medium shadow-sm">
                      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600">
                        <Icon className="size-5" />
                      </span>
                      {w}
                    </li>
                  );
                })}
              </ul>
            </div>
            <div className="relative overflow-hidden rounded-3xl shadow-2xl ring-1 ring-black/5">
              <Image src="/marketing/hero-banner.webp" alt="A ChefoTrack field technician at work, and the owner tracking panel" width={1024} height={1024} className="h-auto w-full" />
            </div>
          </div>
        </section>

        {/* ---------- price ---------- */}
        <section id="price" className="scroll-mt-20 py-16 sm:py-24">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 to-[#0b1f3f] p-8 text-white shadow-xl sm:p-12">
              <div className="grid gap-10 md:grid-cols-[1.3fr_1fr] md:items-center">
                <div>
                  <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{t.price.title}</h2>
                  <p className="mt-4 text-lg leading-relaxed text-white/85">{t.price.sub}</p>
                  <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                    {t.price.points.map((p) => (
                      <li key={p} className="flex items-center gap-2 text-[15px]">
                        <Check className="size-5 text-accent-400" /> {p}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-3">
                  <a href="#quote" className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent-500 px-6 py-4 text-lg font-bold text-ink hover:bg-accent-400">
                    {t.price.cta} <ArrowRight className="size-5" />
                  </a>
                  <a href={`tel:${PHONE_TEL}`} className="flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-6 py-4 text-lg font-semibold hover:bg-white/15">
                    <Phone className="size-5" /> {PHONE_DISPLAY}
                  </a>
                  <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noreferrer" className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-6 py-4 text-lg font-semibold hover:brightness-105">
                    <MessageCircle className="size-5" /> {t.whatsapp}
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ---------- quotation form ---------- */}
        <section id="quote" className="scroll-mt-20 bg-surface py-16 sm:py-24">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_1.2fr]">
            <div>
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{t.form.title}</h2>
              <p className="mt-3 text-lg text-muted">{t.form.sub}</p>
              <div className="mt-8 space-y-4">
                <ContactRow icon={Phone} label={t.call} value={PHONE_DISPLAY} href={`tel:${PHONE_TEL}`} />
                <ContactRow icon={Phone} label={t.callAlt} value={PHONE2_DISPLAY} href={`tel:${PHONE2_TEL}`} />
                <ContactRow icon={MessageCircle} label={t.whatsapp} value={PHONE_DISPLAY} href={`https://wa.me/${WHATSAPP}`} external />
                <ContactRow icon={Mail} label={t.email} value={SUPPORT_EMAIL} href={`mailto:${SUPPORT_EMAIL}`} />
                <ContactRow icon={MapPin} label={t.footer.office} value={ADDRESS} href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("Kanan Vihar Phase 2, KIIT Square, Bhubaneswar")}`} external />
              </div>
            </div>
            <QuoteForm lang={lang} />
          </div>
        </section>

        {/* ---------- FAQ ---------- */}
        <section id="faq" className="scroll-mt-20 py-16 sm:py-24">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <SectionHead title={t.faq.title} />
            <div className="mt-10 divide-y divide-line rounded-2xl border border-line bg-white">
              {t.faq.items.map((f) => (
                <details key={f.q} className="group px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[17px] font-semibold">
                    {f.q}
                    <ChevronDown className="size-5 shrink-0 text-muted transition group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 text-[16px] leading-relaxed text-muted">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* ---------- footer ---------- */}
      <footer className="bg-[#0b1f3f] text-white/80">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Logo invert subtitle="by ChefoTech" />
            <p className="mt-4 max-w-sm text-[15px]">{t.footer.tagline}</p>
            <p className="mt-4 flex items-start gap-2 text-[15px]">
              <MapPin className="mt-0.5 size-4 shrink-0 text-accent-400" /> {ADDRESS}
            </p>
            <a href={`tel:${PHONE_TEL}`} className="mt-2 flex items-center gap-2 text-[15px] hover:text-white">
              <Phone className="size-4 text-accent-400" /> {PHONE_DISPLAY}
            </a>
            <a href={`tel:${PHONE2_TEL}`} className="mt-2 flex items-center gap-2 text-[15px] hover:text-white">
              <Phone className="size-4 text-accent-400" /> {PHONE2_DISPLAY}
            </a>
            <a href={`mailto:${SUPPORT_EMAIL}`} className="mt-2 flex items-center gap-2 text-[15px] hover:text-white">
              <Mail className="size-4 text-accent-400" /> {SUPPORT_EMAIL}
            </a>
          </div>
          <div>
            <p className="font-semibold text-white">{t.footer.product}</p>
            <ul className="mt-3 space-y-2 text-[15px]">
              <li><a href="#features" className="hover:text-white">{t.nav.features}</a></li>
              <li><a href="#app" className="hover:text-white">{t.nav.app}</a></li>
              <li><Link href="/get-app" className="hover:text-white">{t.download.button}</Link></li>
              <li><a href="#price" className="hover:text-white">{t.nav.price}</a></li>
              <li><Link href="/login" className="hover:text-white">{t.nav.signIn}</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-semibold text-white">{t.footer.legal}</p>
            <ul className="mt-3 space-y-2 text-[15px]">
              <li><Link href="/privacy" className="hover:text-white">Privacy policy</Link></li>
              <li><Link href="/terms" className="hover:text-white">Terms of service</Link></li>
              <li><Link href="/delete-account" className="hover:text-white">Delete account</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10 py-5 text-center text-sm text-white/60">
          © {new Date().getFullYear()} ChefoTech. {t.footer.rights}
        </div>
      </footer>

      {/* ---------- sticky contact bar on phones ---------- */}
      <div className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 gap-px border-t border-line bg-line shadow-[0_-6px_20px_rgba(0,0,0,0.08)] md:hidden">
        <a href={`tel:${PHONE_TEL}`} className="flex flex-col items-center gap-0.5 bg-white py-2.5 text-sm font-semibold text-brand-700">
          <Phone className="size-5" /> {t.call}
        </a>
        <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noreferrer" className="flex flex-col items-center gap-0.5 bg-white py-2.5 text-sm font-semibold text-[#128C7E]">
          <MessageCircle className="size-5" /> {t.whatsapp}
        </a>
        <a href="#quote" className="flex flex-col items-center gap-0.5 bg-accent-500 py-2.5 text-sm font-bold text-ink">
          <FileSpreadsheet className="size-5" /> {t.stickyQuote}
        </a>
      </div>
    </div>
  );
}

/* ---------------- pieces ---------------- */

function LangSwitch({ lang, onChange }: { lang: Lang; onChange: (l: Lang) => void }) {
  return (
    <div className="flex items-center rounded-full border border-line bg-white p-0.5" role="group" aria-label="Language">
      <Languages className="ml-2 mr-1 size-4 text-muted" />
      {LANGS.map((l) => (
        <button
          key={l.code}
          type="button"
          onClick={() => onChange(l.code)}
          aria-pressed={lang === l.code}
          title={l.label}
          className={cn(
            "rounded-full px-2.5 py-1 text-sm font-semibold transition",
            lang === l.code ? "bg-brand-600 text-white" : "text-muted hover:text-ink",
          )}
        >
          <span className="2xl:hidden">{l.short}</span>
          <span className="hidden 2xl:inline">{l.label}</span>
        </button>
      ))}
    </div>
  );
}

function SectionHead({ title, sub, dark }: { title: string; sub?: string; dark?: boolean }) {
  return (
    <div className="mx-auto max-w-3xl text-center">
      <h2 className={cn("text-3xl font-bold tracking-tight sm:text-4xl", dark ? "text-white" : "text-ink")}>{title}</h2>
      {sub && <p className={cn("mt-3 text-lg", dark ? "text-white/75" : "text-muted")}>{sub}</p>}
    </div>
  );
}

function FeatureIndex({ t }: { t: (typeof COPY)["en"] }) {
  return (
    <div className="mt-10 flex flex-wrap justify-center gap-2">
      <a href="#tasks" className="inline-flex items-center gap-2 rounded-full border border-accent-500 bg-accent-50 px-3.5 py-2 text-sm font-semibold text-ink shadow-sm hover:bg-accent-100">
        <ClipboardList className="size-4 text-brand-600" /> {t.tasks.tag}
        <span className="rounded-full bg-accent-500 px-1.5 py-px text-[11px] font-bold uppercase">{t.tasks.badge}</span>
      </a>
      {FEATURE_ORDER.map((f) => (
        <a key={f.key} href={`#f-${f.key}`} className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-2 text-sm font-medium text-ink shadow-sm hover:border-brand-300 hover:text-brand-700">
          <f.icon className="size-4 text-brand-600" /> {t.features[f.key].tag}
        </a>
      ))}
    </div>
  );
}

function TourLaptop({ tour, alt, lang }: { tour: Tour; alt: string; lang: Lang }) {
  return (
    <div className="relative">
      <div className="rounded-t-[14px] border border-black/10 bg-[#1b2433] p-[1.6%] pb-0 shadow-2xl">
        <div className="mb-[1%] flex items-center gap-1.5 px-1">
          <span className="size-2 rounded-full bg-[#ff5f57]" />
          <span className="size-2 rounded-full bg-[#febc2e]" />
          <span className="size-2 rounded-full bg-[#28c840]" />
        </div>
        <GuidedShot src={`${SHOT}/${tour.shot}`} alt={alt} stops={tour.stops} lang={lang} />
      </div>
      <div className="mx-[-4%] h-3 rounded-b-xl bg-gradient-to-b from-[#c9ced8] to-[#9aa1ae] shadow-lg" />
    </div>
  );
}

function ContactRow({ icon: Icon, label, value, href, external }: { icon: LucideIcon; label: string; value: string; href: string; external?: boolean }) {
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noreferrer" : undefined}
      className="flex items-center gap-4 rounded-2xl border border-line bg-white p-4 shadow-sm hover:border-brand-300"
    >
      <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
        <Icon className="size-6" />
      </span>
      <span>
        <span className="block text-sm text-muted">{label}</span>
        <span className="block text-[17px] font-semibold text-ink">{value}</span>
      </span>
    </a>
  );
}

function QuoteForm({ lang }: { lang: Lang }) {
  const t = COPY[lang].form;
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [city, setCity] = useState("");
  const [teamSize, setTeamSize] = useState<string>("");
  const [interest, setInterest] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [errors, setErrors] = useState<{ name?: boolean; phone?: boolean }>({});

  const digits = phone.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = { name: name.trim().length < 2, phone: !/^[6-9]\d{9}$/.test(digits) };
    setErrors(err);
    if (err.name || err.phone) return;
    setState("sending");
    try {
      const res = await fetch(`${API_BASE}/leads`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: digits,
          company: company.trim(),
          city: city.trim(),
          teamSize: teamSize || undefined,
          interest,
          message: message.trim(),
          language: lang,
          source: "website",
          website,
        }),
      });
      setState(res.ok ? "done" : "error");
    } catch {
      setState("error");
    }
  };

  if (state === "done") {
    return (
      <div className="flex flex-col items-center justify-center rounded-3xl border border-line bg-white p-10 text-center shadow-sm">
        <span className="grid size-16 place-items-center rounded-full bg-emerald-100 text-emerald-600">
          <Check className="size-9" />
        </span>
        <p className="mt-5 text-2xl font-bold">{t.okTitle}</p>
        <p className="mt-2 text-lg text-muted">{t.okText}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <a href={`tel:${PHONE_TEL}`} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 font-semibold text-white">
            <Phone className="size-5" /> {PHONE_DISPLAY}
          </a>
          <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-[#25D366] px-5 py-3 font-semibold text-white">
            <MessageCircle className="size-5" /> WhatsApp
          </a>
        </div>
      </div>
    );
  }

  const field = "w-full rounded-xl border border-line bg-white px-4 py-3 text-[16px] outline-none transition focus:border-brand-400 focus:ring-4 focus:ring-brand-100";
  return (
    <form onSubmit={submit} noValidate className="rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <Labeled label={t.name} error={errors.name}>
          <input className={cn(field, errors.name && "border-danger-500")} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} />
        </Labeled>
        <Labeled label={t.phone} hint={t.phoneHint} error={errors.phone}>
          <div className={cn("flex items-center rounded-xl border border-line bg-white focus-within:border-brand-400 focus-within:ring-4 focus-within:ring-brand-100", errors.phone && "border-danger-500")}>
            <span className="pl-4 pr-2 text-[16px] text-muted">+91</span>
            <input className="w-full rounded-xl bg-transparent py-3 pr-4 text-[16px] outline-none" inputMode="numeric" autoComplete="tel-national" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={14} placeholder="98765 43210" />
          </div>
        </Labeled>
        <Labeled label={t.company}>
          <input className={field} value={company} onChange={(e) => setCompany(e.target.value)} autoComplete="organization" maxLength={120} />
        </Labeled>
        <Labeled label={t.city}>
          <input className={field} value={city} onChange={(e) => setCity(e.target.value)} autoComplete="address-level2" maxLength={80} />
        </Labeled>
      </div>

      <p className="mt-6 text-[15px] font-semibold">{t.teamSize}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {TEAM_SIZES.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setTeamSize(teamSize === s ? "" : s)}
            aria-pressed={teamSize === s}
            className={cn(
              "rounded-xl border px-4 py-2.5 text-[15px] font-semibold transition",
              teamSize === s ? "border-brand-600 bg-brand-600 text-white" : "border-line bg-white hover:border-brand-300",
            )}
          >
            {s}
          </button>
        ))}
      </div>

      <p className="mt-6 text-[15px] font-semibold">{t.interest}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {INTERESTS.map((k) => {
          const on = interest.includes(k);
          return (
            <button
              key={k}
              type="button"
              onClick={() => setInterest(on ? interest.filter((x) => x !== k) : [...interest, k])}
              aria-pressed={on}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium transition",
                on ? "border-brand-600 bg-brand-50 text-brand-700" : "border-line bg-white hover:border-brand-300",
              )}
            >
              {on && <Check className="size-4" />} {t.interests[k]}
            </button>
          );
        })}
      </div>

      <Labeled label={t.message} className="mt-6">
        <textarea className={cn(field, "min-h-24")} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={1000} placeholder={t.messagePh} />
      </Labeled>

      {/* Honeypot: hidden from people, bots fill it. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} className="absolute -left-[9999px] size-px opacity-0" aria-hidden />

      {state === "error" && <p className="mt-4 rounded-xl bg-danger-50 px-4 py-3 text-[15px] text-danger-600">{t.error}</p>}
      <button type="submit" disabled={state === "sending"} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-accent-500 px-6 py-4 text-lg font-bold text-ink shadow-sm hover:bg-accent-400 disabled:opacity-70">
        {state === "sending" ? <Loader2 className="size-5 animate-spin" /> : <Phone className="size-5" />}
        {state === "sending" ? t.sending : t.send}
      </button>
      <p className="mt-3 text-center text-sm text-muted">{t.privacy}</p>
    </form>
  );
}

function Labeled({ label, hint, error, className, children }: { label: string; hint?: string; error?: boolean; className?: string; children: ReactNode }) {
  return (
    <label className={cn("block", className)}>
      <span className={cn("mb-1.5 block text-[15px] font-semibold", error && "text-danger-600")}>{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}


/* The employee app download, on the page itself: owners can install it to try, and staff who lost the
   owner's WhatsApp message can still find it. The APK lives in public/downloads (see lib/field-app.ts). */
function DownloadPanel({ t }: { t: Copy }) {
  return (
    <div id="download" className="relative mt-12 scroll-mt-24 overflow-hidden rounded-3xl bg-[#0b1f3f] p-6 text-white shadow-lg sm:p-10">
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(31,95,175,0.55),transparent_60%)]" />
      <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-5">
          <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-white p-2.5 shadow-md">
            <img src="/chefotech-logo.png" alt="" className="h-auto w-full" />
          </span>
          <div>
            <h3 className="text-2xl font-bold tracking-tight sm:text-3xl">{t.download.title}</h3>
            <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-white/80 sm:text-base">{t.download.sub}</p>
            <p className="mt-3 inline-flex items-center gap-2 text-sm text-white/65">
              <Smartphone className="size-4 text-accent-400" /> ChefoTrack Field {FIELD_APP.version} · {FIELD_APP.sizeMb} MB · {t.download.meta}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-col gap-3 sm:flex-row lg:flex-col">
          <a
            href={FIELD_APP.file}
            download
            className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-accent-500 px-7 py-4 text-lg font-bold text-ink shadow-lg shadow-black/20 hover:bg-accent-400"
          >
            <Download className="size-5" /> {t.download.button}
          </a>
          <Link href="/get-app" className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 px-6 py-3 font-semibold hover:bg-white/10">
            {t.download.help} <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
