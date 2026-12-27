"use client";

import { Bell, Camera, Check, ClipboardList, MapPin, RotateCcw, Sparkles, type LucideIcon } from "lucide-react";
import { COPY, PHONE_DISPLAY, PHONE_TEL, type Lang } from "./copy";

const STEP_ICONS: LucideIcon[] = [ClipboardList, Bell, Camera, Check];

/**
 * The Task assign spotlight: the newest module, shown on its own band so it stands out from the
 * feature list. The pictures are drawn here (not screenshots) so they read the same in all three languages.
 */
export function TasksSpotlight({ lang }: { lang: Lang }) {
  const t = COPY[lang].tasks;
  return (
    <section id="tasks" className="relative scroll-mt-20 overflow-hidden bg-gradient-to-b from-[#fff8e1] via-white to-white py-16 sm:py-24">
      <div aria-hidden className="absolute -right-40 -top-40 size-[34rem] rounded-full bg-accent-100/70 blur-3xl" />
      <div aria-hidden className="absolute -left-40 bottom-0 size-[30rem] rounded-full bg-brand-100/60 blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        <div>
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-500 px-3 py-1 text-sm font-bold uppercase tracking-wide text-ink shadow-sm">
                <Sparkles className="size-4" /> {t.badge}
              </span>
              <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-sm font-semibold text-brand-700">
                <ClipboardList className="size-4" /> {t.tag}
              </span>
            </div>
            <h2 className="mt-5 text-3xl font-bold leading-tight tracking-tight sm:text-[2.6rem]">{t.title}</h2>
            <p className="mt-4 text-[17px] leading-relaxed text-muted">{t.sub}</p>
          </div>

            <ol className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {t.steps.map((s, i) => {
                const Icon = STEP_ICONS[i] ?? Check;
                return (
                  <li key={s.title} className="relative rounded-2xl border border-line bg-white p-4 shadow-sm">
                    <div className="flex items-center gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-600 text-white">
                        <Icon className="size-5" />
                      </span>
                      <p className="text-[17px] font-semibold leading-snug">
                        <span className="mr-1.5 text-brand-600">{i + 1}.</span>
                        {s.title}
                      </p>
                    </div>
                    <p className="mt-2.5 text-[15px] leading-relaxed text-muted">{s.text}</p>
                  </li>
                );
              })}
            </ol>

          <div className="mt-12">
            <TaskVisual lang={lang} />
          </div>
        </div>

        <div className="mt-12 rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-8">
          <ul className="grid gap-4 sm:grid-cols-2">
            {t.points.map((p) => (
              <li key={p} className="flex items-start gap-3 text-[16px]">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700">
                  <Check className="size-4" />
                </span>
                {p}
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-6">
            <a href={`tel:${PHONE_TEL}`} className="inline-flex items-center gap-2 rounded-xl bg-accent-500 px-5 py-3 font-bold text-ink hover:bg-accent-400">
              {t.cta} · {PHONE_DISPLAY}
            </a>
            <a href="#quote" className="inline-flex items-center gap-2 rounded-xl border border-line px-5 py-3 font-semibold text-ink hover:border-brand-300">
              {COPY[lang].quote}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- the picture: the same task through all three steps ----------------
   The proof photos are real photographs (crops of the site's banner photo), shown the way the
   owner portal shows them: with the time each was taken. Wording follows the Android app. */

const PROOF = ["/marketing/proof-1.webp", "/marketing/proof-2.webp", "/marketing/site-viewfinder.webp"];
const TIMES = ["4:21 PM", "4:24 PM", "4:29 PM"];
const LABELS: Record<Lang, { title: string; priority: string; high: string }> = {
  en: { title: "Title", priority: "Priority", high: "High" },
  hi: { title: "टास्क का नाम", priority: "प्राथमिकता", high: "ऊँची" },
  or: { title: "ଟାସ୍କର ନାମ", priority: "ପ୍ରାଥମିକତା", high: "ଉଚ୍ଚ" },
};

function TaskVisual({ lang }: { lang: Lang }) {
  const m = COPY[lang].tasks.mock;
  const l = LABELS[lang];
  return (
    <div className="grid items-start gap-6 lg:grid-cols-3 lg:gap-5">
      {/* 1. owner assigns, in the portal */}
      <Panel step={m.step1}>
        <div className="rounded-2xl border border-line bg-white shadow-xl">
          <div className="flex items-center gap-2 border-b border-line px-4 py-2.5 text-[11.5px] text-muted">
            <img src="/chefotech-logo.png" alt="" className="h-4 w-auto" /> {m.portal}
          </div>
          <div className="space-y-3 p-4">
            <p className="text-[15px] font-bold">{m.newTask}</p>
            <Field label={l.title} value={m.taskTitle} />
            <Field label={m.assignTo} value={m.person} avatar="RS" />
            <div className="grid grid-cols-2 gap-2">
              <Field label={m.deadline} value={m.due} />
              <Field label={l.priority} value={l.high} />
            </div>
            <div className="rounded-lg bg-brand-50 px-3 py-2 text-[12px] font-medium text-brand-700">
              <Camera className="mr-1 inline size-3.5" /> {m.proofRule}
            </div>
            <div className="rounded-xl bg-brand-600 py-2 text-center text-[13px] font-semibold text-white">{m.assignBtn}</div>
          </div>
        </div>
      </Panel>

      {/* 2. at the site: the phone held up to the finished panel */}
      <Panel step={m.step2}>
        <div className="relative overflow-hidden rounded-3xl shadow-2xl ring-1 ring-black/5">
          <img src="/marketing/site-panel.webp" alt="" className="absolute inset-0 size-full scale-105 object-cover blur-[2px] brightness-[.8]" />
          <div className="relative flex min-h-[470px] flex-col items-center px-4 pb-6 pt-4">
            {/* the alert that started it */}
            <div className="motion-safe:animate-[ct-drop_0.7s_ease-out_both] w-full max-w-[290px] rounded-2xl bg-white/95 p-2.5 shadow-lg backdrop-blur">
              <div className="flex items-center gap-1.5 text-[10.5px] text-muted">
                <img src="/chefotech-logo.png" alt="" className="h-3 w-auto" /> ChefoTrack Field · 10:15 AM
              </div>
              <p className="mt-1 line-clamp-2 text-[12px] font-bold leading-snug text-ink">{m.notifTitle}</p>
              <p className="text-[10.5px] text-danger-600">{m.notifBody}</p>
            </div>

            {/* phone in hand, camera open */}
            <div className="mt-4 w-[230px] -rotate-[4deg] rounded-[2rem] border-[8px] border-[#1b2433] bg-black shadow-[0_30px_60px_-15px_rgba(0,0,0,.6)]">
              <div className="relative overflow-hidden rounded-[1.5rem]">
                <div className="flex items-center justify-between bg-black px-3 pb-1.5 pt-3 text-[10px] font-semibold text-white">
                  <span className="truncate pr-2">{m.photos}</span>
                  <Camera className="size-3.5 shrink-0" />
                </div>
                <div className="relative aspect-[3/4]">
                  <img src="/marketing/site-viewfinder.webp" alt="" className="absolute inset-0 size-full object-cover" />
                  <div className="absolute inset-0 grid grid-cols-3 grid-rows-3">
                    {Array.from({ length: 9 }).map((_, i) => (
                      <span key={i} className="border-[0.5px] border-white/25" />
                    ))}
                  </div>
                  <div className="absolute left-1/2 top-1/2 size-14 -translate-x-1/2 -translate-y-1/2 motion-safe:animate-[ct-focus_2.4s_ease-in-out_infinite] rounded border-2 border-amber-300/90" />
                  <div className="absolute bottom-1.5 left-1.5 rounded bg-black/55 px-1.5 py-1 text-[8.5px] leading-tight text-white">
                    <p>27 Dec 2026 · 4:29 PM</p>
                    <p>{m.place.split(" · ")[0]}</p>
                  </div>
                  <div className="pointer-events-none absolute inset-0 bg-white opacity-0 motion-safe:animate-[ct-flash_2.4s_ease-out_infinite]" />
                </div>
                <div className="flex items-center justify-between bg-black px-3 py-2.5">
                  <div className="flex gap-1">
                    {[PROOF[0], PROOF[1]].map((src) => (
                      <img key={src} src={src} alt="" className="size-7 rounded-md border border-white/40 object-cover" />
                    ))}
                  </div>
                  <span className="grid size-10 place-items-center rounded-full border-[3px] border-white">
                    <span className="size-7 rounded-full bg-white" />
                  </span>
                  <span className="w-[58px] text-right text-[9.5px] font-semibold leading-tight text-white/90">{m.submit} ›</span>
                </div>
              </div>
            </div>
            <p className="mt-4 rounded-full bg-black/55 px-3 py-1 text-center text-[11px] font-medium text-white">{m.camera}</p>
          </div>
        </div>
      </Panel>

      {/* 3. owner reviews */}
      <Panel step={m.step3}>
        <div className="rounded-2xl border border-line bg-white p-4 shadow-xl">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
              <span className="size-1.5 rounded-full bg-amber-500" /> {m.review}
            </span>
            <span className="font-mono text-[11px] text-muted">TSK-0007</span>
          </div>
          <p className="mt-2 text-[14px] font-semibold leading-snug">{m.taskTitle}</p>
          <p className="mt-0.5 text-[11.5px] text-muted">{m.submitted}</p>
          <div className="mt-2.5 grid grid-cols-3 gap-1.5">
            {PROOF.map((src, i) => (
              <div key={src} className="relative overflow-hidden rounded-lg">
                <img src={src} alt="" className="aspect-square w-full object-cover" />
                <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1 text-[9px] font-medium text-white">{TIMES[i]}</span>
              </div>
            ))}
          </div>
          <p className="mt-2 flex items-center gap-1 text-[11.5px] text-muted">
            <MapPin className="size-3.5 shrink-0 text-brand-600" /> {m.place}
          </p>
          <p className="mt-2 rounded-lg bg-surface px-2.5 py-2 text-[12px] italic text-ink">{m.note}</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <span className="inline-flex items-center justify-center gap-1 rounded-lg border border-line py-1.5 text-[12.5px] font-semibold text-ink">
              <RotateCcw className="size-3.5" /> {m.sendBack}
            </span>
            <span className="inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-600 py-1.5 text-[12.5px] font-semibold text-white">
              <Check className="size-3.5" /> {m.approve}
            </span>
          </div>
        </div>
      </Panel>
      <style>{`@keyframes ct-drop{from{opacity:0;transform:translateY(-14px)}to{opacity:1;transform:none}}@keyframes ct-focus{0%,60%{transform:translate(-50%,-50%) scale(1.25);opacity:.4}75%,100%{transform:translate(-50%,-50%) scale(1);opacity:1}}@keyframes ct-flash{0%,84%{opacity:0}88%{opacity:.85}100%{opacity:0}}`}</style>
    </div>
  );
}

function Panel({ step, children }: { step: string; children: React.ReactNode }) {
  return (
    <div aria-hidden>
      <p className="mb-3 text-center text-[13px] font-bold uppercase tracking-wide text-brand-700">{step}</p>
      {children}
    </div>
  );
}

function Field({ label, value, avatar }: { label: string; value: string; avatar?: string }) {
  return (
    <div>
      <p className="text-[10.5px] font-medium text-muted">{label}</p>
      <div className="mt-0.5 flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-[12.5px]">
        {avatar && <span className="grid size-5 place-items-center rounded-full bg-brand-100 text-[9px] font-bold text-brand-700">{avatar}</span>}
        <span className="truncate">{value}</span>
      </div>
    </div>
  );
}
