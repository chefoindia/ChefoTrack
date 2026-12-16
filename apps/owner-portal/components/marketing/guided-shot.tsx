"use client";

/*
 * A real screenshot played like a short screen-recording: it opens on the
 * whole screen, then glides to each important area, frames it with a
 * spotlight (everything else dims) and says what it is, and loops. The zoom
 * stops where the whole area still fits, so nothing in it is cut off. Only one
 * transform transition per step (GPU); paused when off screen; a still
 * overview with every caption listed under prefers-reduced-motion.
 */

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import type { Lang } from "./copy";
import { SHOT_H, SHOT_W, type TourStop } from "./tours";

const OVERVIEW_MS = 2000;
const STOP_MS = 3800;
const MAX_ZOOM = 2.2;
const PAD = 0.035; // breathing room around a box, as a share of the screen

export function GuidedShot({ src, alt, stops, lang }: { src: string; alt: string; stops: TourStop[]; lang: Lang }) {
  const box = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(-1); // -1 = whole screen
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || reduced) return;
    const t = setTimeout(() => setI((n) => (n + 1 >= stops.length ? -1 : n + 1)), i < 0 ? OVERVIEW_MS : STOP_MS);
    return () => clearTimeout(t);
  }, [i, visible, reduced, stops.length]);

  const s = i >= 0 ? stops[i] : null;
  let z = 1;
  let cx = 0.5;
  let cy = 0.5;
  let spot: { l: number; t: number; w: number; h: number } | null = null;
  if (s) {
    const x0 = Math.max(0, s.box[0] / SHOT_W - PAD);
    const y0 = Math.max(0, s.box[1] / SHOT_H - PAD);
    const x1 = Math.min(1, s.box[2] / SHOT_W + PAD);
    const y1 = Math.min(1, s.box[3] / SHOT_H + PAD);
    z = Math.max(1, Math.min(MAX_ZOOM, 1 / (x1 - x0), 1 / (y1 - y0)));
    const half = 0.5 / z;
    cx = Math.min(1 - half, Math.max(half, (x0 + x1) / 2));
    cy = Math.min(1 - half, Math.max(half, (y0 + y1) / 2));
    const sx = (v: number) => 0.5 + (v - cx) * z;
    const sy = (v: number) => 0.5 + (v - cy) * z;
    spot = { l: sx(x0), t: sy(y0), w: sx(x1) - sx(x0), h: sy(y1) - sy(y0) };
  }
  // Keep the caption off the framed area.
  const captionTop = !!spot && spot.t + spot.h > 0.7 && spot.t > 0.2;

  return (
    <div>
      <div ref={box} className="relative aspect-[16/10] overflow-hidden rounded-t-md bg-surface">
        {failed ? (
          <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-brand-50 via-white to-accent-50">
            <span className="px-6 text-center text-sm font-semibold text-brand-700">{alt}</span>
          </div>
        ) : (
          <div
            className="absolute inset-0 will-change-transform"
            style={{
              transform: `scale(${z.toFixed(3)}) translate(${((0.5 - cx) * 100).toFixed(2)}%, ${((0.5 - cy) * 100).toFixed(2)}%)`,
              transition: "transform 1.1s cubic-bezier(.65,0,.35,1)",
            }}
          >
            <Image src={src} alt={alt} fill sizes="(max-width: 1024px) 200vw, 1700px" quality={85} className="object-cover object-top" onError={() => setFailed(true)} />
          </div>
        )}

        {/* spotlight: the framed area stays bright, the rest dims */}
        {spot && !failed && (
          <div
            key={`s-${i}`}
            className="gs-spot pointer-events-none absolute rounded-lg ring-[3px] ring-accent-400"
            style={{ left: `${spot.l * 100}%`, top: `${spot.t * 100}%`, width: `${spot.w * 100}%`, height: `${spot.h * 100}%` }}
          />
        )}

        {/* caption, like a subtitle */}
        {s && (
          <div
            key={`c-${i}-${lang}`}
            className={cn(
              "demo-in absolute inset-x-3 flex items-center gap-2.5 rounded-xl bg-[#0f1b33]/95 px-3.5 py-2.5 text-white shadow-lg sm:inset-x-5",
              captionTop ? "top-3 sm:top-5" : "bottom-3 sm:bottom-5",
            )}
            style={{ animationDelay: ".7s" }}
          >
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-accent-500 text-xs font-bold text-ink">{i + 1}</span>
            <span className="text-[13px] font-semibold leading-snug sm:text-[15px]">{s.t[lang]}</span>
          </div>
        )}

        {!reduced && (
          <div className={cn("absolute right-3 flex gap-1 rounded-full bg-[#0f1b33]/70 px-2 py-1.5", captionTop ? "bottom-3" : "top-3")}>
            {stops.map((_, k) => (
              <span key={k} className={cn("h-1.5 rounded-full transition-all duration-500", k === i ? "w-4 bg-accent-400" : "w-1.5 bg-white/50")} />
            ))}
          </div>
        )}
      </div>

      {reduced && (
        <ol className="mt-3 space-y-1.5 text-[15px] text-muted">
          {stops.map((st, k) => (
            <li key={k}>
              <b className="text-ink">{k + 1}.</b> {st.t[lang]}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
