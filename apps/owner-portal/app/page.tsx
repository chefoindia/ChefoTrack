import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BellRing,
  CalendarCheck2,
  Check,
  Coffee,
  EyeOff,
  MessageCircle,
  MapPin,
  MapPinned,
  Phone,
  Radio,
  ShieldCheck,
  Smartphone,
  UsersRound,
} from "lucide-react";
import { Logo } from "@/components/brand";
import { Button } from "@/components/ui/button";

const features = [
  {
    icon: Radio,
    title: "Live tracking that tells the truth",
    text: "See your field team on a live map. Every position shows how fresh it is — live, delayed or last known — and why tracking stopped if it did.",
  },
  {
    icon: MapPinned,
    title: "Geofenced attendance",
    text: "Check-in and check-out are stamped with the server's clock and checked against your offices, sites and customer zones.",
  },
  {
    icon: Coffee,
    title: "Breaks and leaves",
    text: "Lunch and tea breaks with allowances, leave requests with balances, approvals in one click, holidays and weekly offs built in.",
  },
  {
    icon: BarChart3,
    title: "Reports you can hand over",
    text: "Attendance registers, late arrivals, overtime, zone visits and distance — preview on screen, export to CSV, Excel or PDF.",
  },
  {
    icon: ShieldCheck,
    title: "Privacy-first, honest tracking",
    text: "Location is recorded only between check-in and check-out, after the employee accepts a clear notice. Nothing hidden, nothing after hours.",
  },
  {
    icon: Smartphone,
    title: "Android app for your team",
    text: "ChefoTrack Field works on everyday Android phones, keeps points offline when the network drops and uploads them when it returns.",
  },
];

const steps = [
  { title: "Register your company", text: "Add your company, working hours and time zone. Your 14-day trial starts right away." },
  { title: "Add zones and people", text: "Draw your office and site zones on the map, add employees and share their invitation link on WhatsApp." },
  { title: "Your team checks in", text: "Employees install ChefoTrack Field, accept the tracking notice and check in from their phones." },
  { title: "You see the day as it happens", text: "Live map, attendance register, alerts and reports — for owners, admins and supervisors." },
];

const faqs = [
  {
    q: "Does ChefoTrack track employees all the time?",
    a: "No. Location is recorded only during working time — from check-in to check-out — and only after the employee accepts the tracking notice in the app. Breaks follow your company setting.",
  },
  {
    q: "What happens when a phone has no network?",
    a: "ChefoTrack Field keeps location points on the phone and uploads them when the network returns. They show as delayed, never as live, so you always know what you are looking at.",
  },
  {
    q: "Can someone fake their check-in time or location?",
    a: "The server's clock decides the time, not the phone's. Mock locations, poor accuracy and check-ins outside the zone are flagged on the attendance record.",
  },
  {
    q: "Which phones are supported?",
    a: "ChefoTrack Field runs on Android. Owners, admins and supervisors use this web portal from any modern browser.",
  },
  {
    q: "How much does it cost?",
    a: "There are plans for every team size, from small teams to large organisations. Contact us and we'll suggest the right one — every company starts with a free trial.",
  },
];

export default function LandingPage() {
  return (
    <div className="bg-white">
      <header className="sticky top-0 z-30 border-b border-line/70 bg-white/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5">
          <Logo subtitle="by ChefoTech" />
          <nav className="ml-auto hidden items-center gap-6 text-sm text-muted md:flex" aria-label="Sections">
            <a href="#features" className="hover:text-ink">
              Features
            </a>
            <a href="#how" className="hover:text-ink">
              How it works
            </a>
            <a href="#faq" className="hover:text-ink">
              FAQ
            </a>
            <a href="#contact" className="hover:text-ink">
              Contact
            </a>
          </nav>
          <div className="ml-auto flex items-center gap-2 md:ml-0">
            <Button asChild variant="ghost" size="sm">
              <Link href="/login">Sign in</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/register">Start free trial</Link>
            </Button>
          </div>
        </div>
      </header>

      <main>
        {/* hero */}
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute -top-40 right-[-10%] size-[36rem] rounded-full bg-brand-100/70 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-40 left-[-10%] size-[30rem] rounded-full bg-accent-100/60 blur-3xl" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 md:py-24 lg:grid-cols-2">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-brand-100 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700">
                <MapPin className="size-3.5" /> Attendance & field tracking for Indian teams
              </span>
              <h1 className="mt-5 text-4xl font-semibold leading-[1.1] tracking-tight text-ink sm:text-5xl">
                Know who&apos;s at work, <span className="text-brand-500">where it matters</span>.
              </h1>
              <p className="mt-5 max-w-xl text-lg text-muted">
                ChefoTrack gives owners a live, honest view of their field team — geofenced attendance, breaks, leaves and reports — while tracking
                only during working hours.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild size="lg">
                  <Link href="/register">
                    Register your company <ArrowRight />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <a href="#contact">Talk to us</a>
                </Button>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
                {["14-day free trial", "No hidden tracking", "Android app included"].map((t) => (
                  <li key={t} className="flex items-center gap-1.5">
                    <Check className="size-4 text-emerald-600" /> {t}
                  </li>
                ))}
              </ul>
            </div>
            <HeroPreview />
          </div>
        </section>

        {/* features */}
        <section id="features" className="border-t border-line bg-surface/60 py-20">
          <div className="mx-auto max-w-6xl px-5">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-brand-600">Features</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-ink">Everything a field team needs, nothing it doesn&apos;t</h2>
            </div>
            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((f) => (
                <div key={f.title} className="rounded-xl border border-line bg-white p-6 shadow-xs">
                  <span className="flex size-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                    <f.icon className="size-5" />
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-ink">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{f.text}</p>
                </div>
              ))}
            </div>
            <div className="mt-10 grid gap-5 rounded-2xl bg-brand-800 p-8 text-white md:grid-cols-3">
              <div className="flex gap-3">
                <EyeOff className="size-5 shrink-0 text-accent-400" />
                <p className="text-sm text-white/85">No tracking before check-in or after check-out.</p>
              </div>
              <div className="flex gap-3">
                <BellRing className="size-5 shrink-0 text-accent-400" />
                <p className="text-sm text-white/85">If GPS or permission is switched off, you see that — with the reason.</p>
              </div>
              <div className="flex gap-3">
                <UsersRound className="size-5 shrink-0 text-accent-400" />
                <p className="text-sm text-white/85">Supervisors see only their own people and zones.</p>
              </div>
            </div>
          </div>
        </section>

        {/* how it works */}
        <section id="how" className="py-20">
          <div className="mx-auto max-w-6xl px-5">
            <p className="text-sm font-semibold text-brand-600">How it works</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-ink">Up and running in an afternoon</h2>
            <ol className="mt-12 grid gap-6 md:grid-cols-4">
              {steps.map((s, i) => (
                <li key={s.title} className="relative">
                  <span className="flex size-9 items-center justify-center rounded-full bg-accent-500 text-sm font-bold text-ink">{i + 1}</span>
                  <h3 className="mt-4 text-base font-semibold text-ink">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* pricing note */}
        <section className="border-y border-line bg-surface/60 py-16">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-5 md:flex-row md:items-center">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight text-ink">Plans for every team size — contact us</h2>
              <p className="mt-2 max-w-2xl text-muted">
                From a handful of sales reps to hundreds of site workers. Tell us about your team and we&apos;ll set you up on the right plan.
              </p>
            </div>
            <div className="flex gap-3">
              <Button asChild size="lg" variant="accent">
                <a href="#contact">Contact us</a>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/register">Start free trial</Link>
              </Button>
            </div>
          </div>
        </section>

        {/* faq */}
        <section id="faq" className="py-20">
          <div className="mx-auto max-w-3xl px-5">
            <p className="text-sm font-semibold text-brand-600">FAQ</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-ink">Questions owners ask us</h2>
            <div className="mt-10 divide-y divide-line rounded-xl border border-line">
              {faqs.map((f) => (
                <details key={f.q} className="group px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-ink">
                    {f.q}
                    <span className="text-xl leading-none text-muted transition-transform group-open:rotate-45" aria-hidden>
                      +
                    </span>
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-muted">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* contact */}
        <section id="contact" className="pb-24">
          <div className="mx-auto max-w-6xl px-5">
            <div className="grid gap-10 overflow-hidden rounded-2xl border border-line bg-white p-8 shadow-xs md:grid-cols-2 md:p-12">
              <div>
                <p className="text-sm font-semibold text-brand-600">Contact</p>
                <h2 className="mt-2 text-3xl font-semibold tracking-tight text-ink">Let&apos;s talk about your team</h2>
                <p className="mt-3 text-muted">Questions, a demo, or the right plan for your company — reach out directly.</p>
                <Button asChild size="lg" className="mt-8">
                  <Link href="/register">
                    Register your company <ArrowRight />
                  </Link>
                </Button>
              </div>
              <address className="space-y-5 not-italic">
                <div>
                  <p className="text-lg font-semibold text-ink">ChefoTech</p>
                  <p className="text-sm text-muted">Rakesh Biswal</p>
                </div>
                <a href="tel:+919938179834" className="flex items-center gap-3 text-sm text-ink hover:text-brand-600">
                  <span className="flex size-9 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                    <Phone className="size-4" />
                  </span>
                  +91 99381 79834
                </a>
                <div className="flex items-start gap-3 text-sm text-ink">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                    <MapPin className="size-4" />
                  </span>
                  <span>
                    Kanan Vihar Phase 2, KIIT Square
                    <br />
                    Bhubaneswar, Odisha
                  </span>
                </div>
                <a href="https://wa.me/919938179834" target="_blank" rel="noreferrer" className="flex items-center gap-3 text-sm text-ink hover:text-brand-600">
                  <span className="flex size-9 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                    <MessageCircle className="size-4" />
                  </span>
                  Message us on WhatsApp
                </a>
              </address>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 text-sm text-muted sm:flex-row">
          <Logo subtitle="by ChefoTech" />
          <p>© {new Date().getFullYear()} ChefoTech, Bhubaneswar. All rights reserved.</p>
          <div className="flex gap-4">
            <Link href="/login" className="hover:text-ink">
              Sign in
            </Link>
            <Link href="/register" className="hover:text-ink">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

/** A static illustration of the product (no fake numbers presented as real data). */
function HeroPreview() {
  const people = [
    { n: "AK", c: "#16a34a", x: "28%", y: "38%", pulse: true },
    { n: "SR", c: "#16a34a", x: "62%", y: "30%", pulse: true },
    { n: "MP", c: "#f59e0b", x: "70%", y: "66%", label: "6 min ago" },
    { n: "DB", c: "#8a94a6", x: "35%", y: "72%", label: "2 h ago" },
  ];
  return (
    <div className="relative" aria-hidden>
      <div className="rounded-2xl border border-line bg-white p-3 shadow-2xl shadow-brand-900/10">
        <div className="flex items-center gap-1.5 px-2 pb-3">
          <span className="size-2.5 rounded-full bg-danger-500/70" />
          <span className="size-2.5 rounded-full bg-accent-500/80" />
          <span className="size-2.5 rounded-full bg-emerald-500/70" />
          <span className="ml-3 text-xs text-muted">ChefoTrack · Live map</span>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-[#e9eef5]">
          <svg className="absolute inset-0 size-full" viewBox="0 0 400 300" preserveAspectRatio="none">
            <path d="M0 210 C 90 190, 150 240, 230 200 S 360 150, 400 170" stroke="#fff" strokeWidth="14" fill="none" />
            <path d="M120 0 C 130 90, 90 170, 140 300" stroke="#fff" strokeWidth="10" fill="none" />
            <path d="M300 0 C 280 80, 330 180, 290 300" stroke="#fff" strokeWidth="8" fill="none" />
            <circle cx="115" cy="115" r="55" fill="#1F5FAF" fillOpacity="0.1" stroke="#1F5FAF" strokeWidth="2" />
            <circle cx="255" cy="90" r="40" fill="#1F5FAF" fillOpacity="0.1" stroke="#1F5FAF" strokeWidth="2" />
          </svg>
          {people.map((p) => (
            <div key={p.n} className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center" style={{ left: p.x, top: p.y }}>
              <span className="relative flex size-8 items-center justify-center rounded-full border-2 border-white text-[11px] font-semibold text-white shadow" style={{ background: p.c }}>
                {p.pulse && <span className="absolute inset-0 animate-pulse-ring rounded-full" style={{ background: p.c }} />}
                <span className="relative">{p.n}</span>
              </span>
              {p.label && <span className="mt-1 rounded bg-ink/80 px-1.5 text-[10px] text-white">{p.label}</span>}
            </div>
          ))}
        </div>
      </div>
      <div className="absolute -bottom-6 -left-4 hidden w-56 rounded-xl border border-line bg-white p-4 shadow-xl sm:block">
        <p className="flex items-center gap-2 text-xs font-medium text-muted">
          <CalendarCheck2 className="size-4 text-brand-500" /> Today
        </p>
        <div className="mt-3 space-y-2 text-xs">
          <p className="flex items-center justify-between">
            <span className="text-muted">Checked in</span>
            <span className="h-1.5 w-20 rounded-full bg-emerald-500" />
          </p>
          <p className="flex items-center justify-between">
            <span className="text-muted">On break</span>
            <span className="h-1.5 w-8 rounded-full bg-accent-500" />
          </p>
          <p className="flex items-center justify-between">
            <span className="text-muted">Late</span>
            <span className="h-1.5 w-5 rounded-full bg-danger-500" />
          </p>
        </div>
      </div>
    </div>
  );
}
