"use client";

import { Bell, Camera, Check, ClipboardList, MapPin, Package, Receipt, RotateCcw, Send, Sparkles, Store, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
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
        <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
          <div>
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

            <ol className="mt-8 grid gap-3 sm:grid-cols-2">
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
          </div>

          <TaskVisual lang={lang} />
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

/* ---------------- the picture: phone with the alert and task list, and the owner's review card ---------------- */

const PHOTOS: { icon: LucideIcon; from: string; to: string }[] = [
  { icon: Store, from: "#cfe0f7", to: "#8fb4e6" },
  { icon: Package, from: "#f8e3b4", to: "#e8b75a" },
  { icon: Receipt, from: "#d6efe2", to: "#86c9a5" },
];

function TaskVisual({ lang }: { lang: Lang }) {
  const m = COPY[lang].tasks.mock;
  return (
    <div className="relative mx-auto w-full max-w-[560px] pb-24 sm:pb-10">
      {/* phone */}
      <div className="relative ml-0 w-[78%] max-w-[330px] rounded-[2.6rem] border-[10px] border-[#1b2433] bg-[#f4f7fb] shadow-2xl sm:ml-4">
        <div className="absolute left-1/2 top-2 h-5 w-24 -translate-x-1/2 rounded-full bg-[#1b2433]" />
        <div className="overflow-hidden rounded-[2rem] px-3 pb-5 pt-10">
          {/* heads-up notification */}
          <div className="motion-safe:animate-[ct-drop_0.7s_ease-out_both] rounded-2xl border border-brand-200 bg-white p-3 shadow-lg shadow-brand-900/10">
            <div className="flex items-center gap-2 text-[11px] text-muted">
              <span className="grid size-5 place-items-center rounded-md bg-brand-600 text-white">
                <ClipboardList className="size-3" />
              </span>
              ChefoTrack Field · now
            </div>
            <p className="mt-1.5 text-[13.5px] font-bold leading-snug text-ink">{m.notifTitle}</p>
            <p className="text-[12px] text-danger-600">{m.notifBody}</p>
            <span className="mt-2 inline-block rounded-lg bg-brand-50 px-2.5 py-1 text-[12px] font-semibold text-brand-700">{m.viewTask}</span>
          </div>

          <p className="mt-5 px-1 text-[15px] font-bold text-ink">{m.appTitle}</p>
          <div className="mt-2 space-y-2.5">
            <PhoneTask title={m.taskTitle} due={m.due} fresh label={m.newBadge} view={m.view} />
            <PhoneTask title={m.task2} due={m.due2} view={m.view} />
          </div>

          <div className="mt-3 rounded-2xl border border-line bg-white p-3">
            <div className="flex items-center justify-between">
              <p className="text-[12.5px] font-semibold text-ink">{m.photos}</p>
              <span className="inline-flex items-center gap-1 rounded-full bg-ink px-2 py-0.5 text-[10.5px] font-semibold text-white">
                <Camera className="size-3" /> {m.camera}
              </span>
            </div>
            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {PHOTOS.map((p, i) => (
                <ProofTile key={i} {...p} small />
              ))}
              <div className="grid aspect-square place-items-center rounded-lg border-2 border-dashed border-brand-300 text-brand-600">
                <Camera className="size-4" />
              </div>
            </div>
            <div className="mt-2.5 rounded-xl bg-brand-600 py-2 text-center text-[13px] font-semibold text-white">{m.submit}</div>
          </div>
        </div>
      </div>

      {/* owner's review card */}
      <div className="absolute bottom-0 right-0 w-[66%] max-w-[330px] rounded-2xl border border-line bg-white p-4 shadow-2xl sm:bottom-6">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
            <span className="size-1.5 rounded-full bg-amber-500" /> {m.review}
          </span>
          <span className="font-mono text-[11px] text-muted">T-0007</span>
        </div>
        <p className="mt-2 line-clamp-2 text-[14px] font-semibold leading-snug">{m.taskTitle}</p>
        <div className="mt-2.5 grid grid-cols-3 gap-1.5">
          {PHOTOS.map((p, i) => (
            <ProofTile key={i} {...p} time={`4:3${i + 1} PM`} />
          ))}
        </div>
        <p className="mt-2 flex items-center gap-1 text-[11.5px] text-muted">
          <MapPin className="size-3.5 text-brand-600" /> {m.place}
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <span className="inline-flex items-center justify-center gap-1 rounded-lg border border-line py-1.5 text-[12.5px] font-semibold text-ink">
            <RotateCcw className="size-3.5" /> {m.sendBack}
          </span>
          <span className="inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-600 py-1.5 text-[12.5px] font-semibold text-white">
            <Check className="size-3.5" /> {m.approve}
          </span>
        </div>
      </div>
      <style>{`@keyframes ct-drop{from{opacity:0;transform:translateY(-14px)}to{opacity:1;transform:none}}`}</style>
    </div>
  );
}

function PhoneTask({ title, due, fresh, label, view }: { title: string; due: string; fresh?: boolean; label?: string; view: string }) {
  return (
    <div className={cn("flex items-center gap-2 rounded-2xl border bg-white p-2.5", fresh ? "border-brand-500 ring-2 ring-brand-100" : "border-line")}>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          {fresh && <span className="rounded bg-brand-600 px-1.5 py-px text-[9.5px] font-bold text-white">{label}</span>}
          <p className="truncate text-[12.5px] font-semibold text-ink">{title}</p>
        </div>
        <p className={cn("mt-0.5 text-[11px]", fresh ? "font-semibold text-danger-600" : "text-muted")}>{due}</p>
      </div>
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-[11.5px] font-semibold text-brand-700">
        {view} <Send className="size-3" />
      </span>
    </div>
  );
}

function ProofTile({ icon: Icon, from, to, time, small }: { icon: LucideIcon; from: string; to: string; time?: string; small?: boolean }) {
  return (
    <div className="relative aspect-square overflow-hidden rounded-lg" style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}>
      <Icon className={cn("absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-white/90", small ? "size-5" : "size-7")} strokeWidth={1.6} />
      {time && <span className="absolute bottom-1 left-1 rounded bg-black/55 px-1 text-[9px] font-medium text-white">{time}</span>}
    </div>
  );
}
