"use client";

/*
 * The hero "video": one field employee's working day in six steps, drawn in
 * code. Left: the employee out in the field (checks in, rides to the customer,
 * works, takes a tea break, rides back, checks out). Right: the owner's screen
 * tracking every one of those moments. Drawn rather than recorded so it is
 * sharp at every size, loads instantly, and its captions follow the language.
 *
 * Performance: one requestAnimationFrame clock. React re-renders only when the
 * step changes; the moving map marker, the drawn trail and the km counters are
 * written straight to the DOM through refs, and the field scene's motion
 * (scenery, wheels, steam) is CSS transform animation. The clock stops when the
 * demo is off screen, when paused, and under prefers-reduced-motion (then the
 * steps are click-through).
 */

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { BatteryFull, Bell, Check, Clock3, Coffee, LogOut, MapPin, Navigation, Pause, Play, Signal, Wifi } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Lang } from "./copy";
import { DEMO } from "./demo-copy";

const W = 800;
const H = 462;
const SCENE_MS = 4200;
const N = 6;
const ROUTE = "M70 282 L70 200 L182 200 Q192 200 192 190 L192 122 L298 122 L330 88";
const CLOCK = ["9:02 AM", "9:40 AM", "10:02 AM", "12:30 PM", "5:45 PM", "6:10 PM"];
const KM = 9.3;
const BRAND = "#1f5faf";
const AMBER = "#d99f00";

const ease = (p: number) => (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Where the marker is along the route (0 = office, 1 = Patia site). */
function posFor(s: number, p: number) {
  if (s === 1) return ease(p);
  if (s === 2 || s === 3) return 1;
  if (s === 4) return 1 - ease(p);
  return 0;
}
/** How much of the trail is drawn. */
function trailFor(s: number, p: number) {
  if (s === 0) return 0;
  if (s === 1) return ease(p);
  return 1;
}
function kmFor(s: number, p: number) {
  if (s === 1) return KM * ease(p);
  if (s === 2 || s === 3) return KM;
  if (s === 4) return KM + KM * ease(p);
  if (s === 5) return KM * 2;
  return 0;
}

export function HeroDemo({ lang }: { lang: Lang }) {
  const d = DEMO[lang];
  const wrap = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [scene, setScene] = useState(0);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(true);
  const [reduced, setReduced] = useState(false);
  const [seek, setSeek] = useState(0);
  const elapsed = useRef(0);
  const sceneRef = useRef(0);
  const measure = useRef<SVGPathElement>(null);
  const marker = useRef<SVGGElement>(null);
  const trail = useRef<SVGPathElement>(null);
  const kms = useRef<Set<HTMLElement>>(new Set());
  const kmRef = useCallback((el: HTMLElement | null) => {
    if (el) kms.current.add(el);
  }, []);

  const apply = useCallback((s: number, p: number) => {
    const path = measure.current;
    if (!path) return;
    const len = path.getTotalLength();
    const pt = path.getPointAtLength(len * posFor(s, p));
    marker.current?.setAttribute("transform", `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
    if (trail.current) {
      trail.current.setAttribute("stroke-dasharray", `${len}`);
      trail.current.setAttribute("stroke-dashoffset", `${(len * (1 - trailFor(s, p))).toFixed(1)}`);
    }
    const km = `${kmFor(s, p).toFixed(1)} km`;
    for (const el of kms.current) {
      if (!el.isConnected) kms.current.delete(el);
      else el.textContent = km;
    }
  }, []);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(el.clientWidth / W));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const running = !paused && visible && !reduced;
  useEffect(() => {
    if (!running) {
      apply(sceneRef.current, reduced ? 1 : (elapsed.current % SCENE_MS) / SCENE_MS);
      return;
    }
    let raf = 0;
    const start = performance.now() - elapsed.current;
    const T = N * SCENE_MS;
    const tick = (now: number) => {
      // rAF timestamps are frame-start times and can sit a few ms before `start`.
      const e = (((now - start) % T) + T) % T;
      elapsed.current = e;
      const s = Math.min(N - 1, Math.floor(e / SCENE_MS));
      if (s !== sceneRef.current) {
        sceneRef.current = s;
        setScene(s);
      }
      apply(s, (e % SCENE_MS) / SCENE_MS);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, reduced, seek, apply]);

  // Newly mounted km labels need a value at once.
  useEffect(() => {
    apply(sceneRef.current, reduced || !running ? 1 : (elapsed.current % SCENE_MS) / SCENE_MS);
  }, [scene, apply, reduced, running]);

  const jump = (i: number) => {
    elapsed.current = i * SCENE_MS;
    sceneRef.current = i;
    setScene(i);
    setSeek((n) => n + 1);
  };

  const sc = clamp(scene, 0, N - 1);
  const step = d.steps[sc];
  return (
    <div className="w-full">
      <div ref={wrap} className="relative w-full select-none" style={{ height: scale ? H * scale : undefined, aspectRatio: scale ? undefined : `${W}/${H}` }} aria-hidden>
        {scale > 0 && (
          <div className="absolute left-0 top-0 origin-top-left" style={{ width: W, height: H, transform: `scale(${scale})` }}>
            <OwnerScreen scene={sc} label={d.owner} measure={measure} markerRef={marker} trailRef={trail} kmRef={kmRef} />
            <FieldView scene={sc} label={d.field} moving={running} />
          </div>
        )}
      </div>

      <div className="relative mt-4 rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-accent-400">{d.watch}</p>
          {!reduced && (
            <button
              type="button"
              onClick={() => setPaused((v) => !v)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white hover:bg-white/20"
            >
              {paused ? <Play className="size-3.5" /> : <Pause className="size-3.5" />} {paused ? d.play : d.pause}
            </button>
          )}
        </div>
        <div key={`${sc}-${lang}`} className="demo-in mt-2 min-h-[4.5rem]">
          <p className="text-lg font-bold leading-snug text-white sm:text-xl">
            <span className="mr-2 text-accent-400">{sc + 1}.</span>
            {step.title}
          </p>
          <p className="mt-1 text-[15px] text-white/75">{step.text}</p>
        </div>
        <div className="mt-3 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${N}, minmax(0, 1fr))` }} role="tablist" aria-label={d.watch}>
          {d.steps.map((s, i) => (
            <button key={i} type="button" role="tab" aria-selected={i === sc} aria-label={`${i + 1}. ${s.title}`} onClick={() => jump(i)} className="py-2">
              <span className="block h-1.5 overflow-hidden rounded-full bg-white/15">
                <span
                  key={i === sc ? `on-${seek}-${sc}` : "off"}
                  className={cn("block h-full rounded-full bg-accent-400", i < sc && "w-full", i > sc && "w-0", i === sc && (running ? "demo-fill" : "w-full"))}
                  style={i === sc && running ? { animationDuration: `${SCENE_MS}ms` } : undefined}
                />
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================== the field ============================== */

const SKY = ["#cfe6fb", "#cfe6fb", "#bfe0ff", "#bfe0ff", "#ffd9ad", "#f9b98a"];
const SUN = [
  [44, 70],
  [70, 52],
  [150, 36],
  [182, 34],
  [236, 66],
  [252, 104],
];
const SKIN = "#b97a52";
const NAVY = "#1e3a5f";

const BUBBLES: { icon: typeof Check; tone: string; text: string }[] = [
  { icon: Check, tone: "bg-emerald-600", text: "Checked in · 9:02 AM" },
  { icon: Navigation, tone: "bg-[#1f5faf]", text: "On the way to Patia site" },
  { icon: MapPin, tone: "bg-[#b7791f]", text: "Reached Patia site · 10:02 AM" },
  { icon: Coffee, tone: "bg-[#b7791f]", text: "Tea break · 12:30 PM" },
  { icon: Navigation, tone: "bg-[#1f5faf]", text: "Heading back to office" },
  { icon: LogOut, tone: "bg-slate-700", text: "Checked out · tracking stopped" },
];

/**
 * Optional media per step: put a portrait .mp4 path (without extension, with a
 * matching .jpg poster) here to replace the drawn scene. All null = drawn scenes.
 */
const FOOTAGE: (string | null)[] = [null, null, null, null, null, null];

function FieldView({ scene, label, moving }: { scene: number; label: string; moving: boolean }) {
  const riding = scene === 1 || scene === 4;
  const back = scene === 4;
  const onDuty = scene < 5;
  const b = BUBBLES[scene];
  const BIcon = b.icon;
  const media = FOOTAGE[scene];
  return (
    <div className="absolute z-10" style={{ left: 8, top: 30, width: 210 }}>
      <Chip className="absolute -top-7 left-1">{label}</Chip>
      {/* the handset: side buttons, bezel, punch-hole camera */}
      <span className="absolute -right-[3px] top-[92px] h-[46px] w-[3px] rounded-r bg-[#2a3140]" />
      <span className="absolute -right-[3px] top-[150px] h-[28px] w-[3px] rounded-r bg-[#2a3140]" />
      <div className="relative h-[428px] rounded-[34px] bg-[#0b0f16] p-[7px] shadow-[0_30px_60px_-10px_rgba(0,0,0,.65)] ring-1 ring-white/20">
        <div className={cn("relative h-full overflow-hidden rounded-[27px] bg-black", !moving && "fv-still")}>
          {media ? (
            <FieldFootage scene={scene} playing={moving} />
          ) : (
            <svg viewBox="0 -150 264 540" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice">
              <rect y="-150" width="264" height="400" fill={SKY[scene]} style={{ transition: "fill 1.2s" }} />
              <g style={{ transform: `translate(${SUN[scene][0]}px, ${SUN[scene][1] - 60}px)`, transition: "transform 1.4s ease-in-out" }}>
                <circle r="22" fill={scene >= 4 ? "#fb923c" : "#fde68a"} opacity=".35" />
                <circle r="13" fill={scene >= 4 ? "#f97316" : "#fbbf24"} />
              </g>
              <Clouds riding={riding} back={back} />
              <g className={cn(riding && "fv-scroll", back && "fv-rev")}>
                <City x={0} />
                <City x={264} />
              </g>
              <rect y="226" width="264" height="10" fill="#cfd6df" />
              <rect y="236" width="264" height="160" fill="#5b6573" />
              <line x1="-40" y1="270" x2="320" y2="270" stroke="#e5e7eb" strokeWidth="3" strokeDasharray="18 14" className={cn(riding && "fv-dash", back && "fv-rev")} />
              <g key={`place-${scene}`} className="fv-fade">
                {(scene === 0 || scene === 5) && <Office />}
                {scene === 2 && <Site />}
                {scene === 3 && <TeaStall />}
              </g>
              <g key={`man-${scene}`} className="fv-fade">
                {(scene === 0 || scene === 5) && (
                  <>
                    <Scooter x={14} y={262} />
                    <StandingWithPhone x={124} y={262} glow={scene === 0} />
                  </>
                )}
                {riding && (
                  <g transform={back ? "translate(178 0) scale(-1 1)" : "translate(86 0)"}>
                    <g className="fv-bob">
                      <Scooter x={0} y={262} rider spinning />
                    </g>
                  </g>
                )}
                {scene === 2 && <Working x={150} y={262} />}
                {scene === 3 && <Sitting x={58} y={250} />}
              </g>
            </svg>
          )}

          {/* Android status bar */}
          <div className="absolute inset-x-0 top-0 flex h-[26px] items-center justify-between bg-gradient-to-b from-black/45 to-transparent px-4 text-[10.5px] font-semibold text-white">
            <span>{CLOCK[scene].replace(/ (AM|PM)/, "")}</span>
            <span className="absolute left-1/2 top-[7px] size-[11px] -translate-x-1/2 rounded-full bg-black ring-1 ring-white/10" />
            <span className="flex items-center gap-1">
              {onDuty && <MapPin className="size-[10px]" strokeWidth={2.8} />}
              <Signal className="size-[10px]" strokeWidth={2.8} />
              <Wifi className="size-[10px]" strokeWidth={2.8} />
              <BatteryFull className="size-[12px]" strokeWidth={2.4} />
            </span>
          </div>

          {/* heads-up notification from the ChefoTrack app */}
          <div key={`b-${scene}`} className="demo-drop absolute left-2 right-2 top-[30px] rounded-2xl bg-white/95 px-2.5 py-2 shadow-lg backdrop-blur">
            <p className="flex items-center gap-1 text-[8.5px] font-semibold text-[#64748b]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/chefotech-logo.png" alt="" className="h-[10px] w-auto" /> ChefoTrack · now
            </p>
            <p className="mt-1 flex items-center gap-1.5">
              <span className={cn("grid size-[20px] shrink-0 place-items-center rounded-full text-white", b.tone)}>
                <BIcon className="size-3" strokeWidth={2.6} />
              </span>
              <span className="text-[11px] font-bold leading-tight text-[#0f1b33]">{b.text}</span>
            </p>
          </div>

          {/* who this is, and whether location is being shared */}
          <div className="absolute inset-x-2 bottom-[16px] flex items-center gap-2 rounded-xl bg-black/55 px-2.5 py-1.5 text-white backdrop-blur">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={FACE.R} alt="" className="size-[22px] shrink-0 rounded-full object-cover ring-1 ring-white/40" />
            <span className="min-w-0 leading-tight">
              <span className="block text-[10.5px] font-bold">Ranjit Behera</span>
              <span className={cn("block text-[9px] font-semibold", onDuty ? "text-emerald-300" : "text-white/60")}>
                {onDuty ? "On duty · sharing location" : "Off duty · not shared"}
              </span>
            </span>
          </div>
          <span className="absolute bottom-[6px] left-1/2 h-[3px] w-[64px] -translate-x-1/2 rounded-full bg-white/70" />
        </div>
      </div>
    </div>
  );
}

/** All clips stay mounted (they are small) so a step change is a cross-fade, never a blank frame. */
function FieldFootage({ scene, playing }: { scene: number; playing: boolean }) {
  const refs = useRef<(HTMLVideoElement | null)[]>([]);
  useEffect(() => {
    refs.current.forEach((v, i) => {
      if (!v) return;
      if (i === scene && playing) {
        v.currentTime = 0;
        void v.play().catch(() => {});
      } else if (i !== scene) v.pause();
      else v.pause();
    });
  }, [scene, playing]);
  return (
    <>
      {FOOTAGE.map((src, i) =>
        src ? (
          <video
            key={src}
            ref={(el) => {
              refs.current[i] = el;
            }}
            src={`${src}.mp4`}
            poster={`${src}.jpg`}
            muted
            loop
            playsInline
            preload="auto"
            className="absolute inset-0 h-full w-full object-cover transition-opacity duration-700"
            style={{ opacity: i === scene ? 1 : 0 }}
          />
        ) : null,
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/45" />
    </>
  );
}

function City({ x }: { x: number }) {
  const blocks = [
    [0, 150, 30, "#b9c8da"],
    [34, 120, 26, "#c7d4e4"],
    [64, 166, 34, "#b3c3d6"],
    [102, 134, 22, "#c7d4e4"],
    [128, 112, 36, "#b9c8da"],
    [168, 158, 28, "#c2d0e1"],
    [200, 140, 30, "#b3c3d6"],
    [234, 124, 30, "#c7d4e4"],
  ] as const;
  return (
    <g transform={`translate(${x} 0)`}>
      {blocks.map(([bx, by, bw, c], i) => (
        <g key={i}>
          <rect x={bx} y={by} width={bw} height={226 - by} fill={c} />
          {Array.from({ length: Math.floor((226 - by - 14) / 14) }).map((_, r) => (
            <g key={r}>
              <rect x={bx + 5} y={by + 8 + r * 14} width="5" height="6" fill="#eef3f9" opacity=".8" />
              <rect x={bx + bw - 10} y={by + 8 + r * 14} width="5" height="6" fill="#eef3f9" opacity=".8" />
            </g>
          ))}
        </g>
      ))}
      {[18, 96, 186, 246].map((tx) => (
        <g key={tx}>
          <rect x={tx - 1.5} y="208" width="3" height="18" fill="#7c6a55" />
          <circle cx={tx} cy="204" r="10" fill="#6fae73" />
        </g>
      ))}
    </g>
  );
}

function Clouds({ riding, back }: { riding: boolean; back: boolean }) {
  return (
    <g className={cn(riding && "fv-scroll-slow", back && "fv-rev")} opacity=".9">
      {[0, 264].map((ox) => (
        <g key={ox} transform={`translate(${ox} 0)`} fill="#fff">
          <ellipse cx="60" cy="96" rx="22" ry="7" />
          <ellipse cx="72" cy="91" rx="12" ry="7" />
          <ellipse cx="200" cy="74" rx="18" ry="6" />
          <ellipse cx="210" cy="70" rx="10" ry="6" />
        </g>
      ))}
    </g>
  );
}

function Office() {
  return (
    <g>
      <rect x="150" y="104" width="108" height="122" fill="#e2e8f0" stroke="#cbd5e1" />
      {[0, 1, 2, 3].map((r) =>
        [0, 1, 2, 3].map((c) => <rect key={`${r}-${c}`} x={160 + c * 24} y={136 + r * 18} width="14" height="10" fill="#93c5fd" opacity=".85" />),
      )}
      <rect x="150" y="104" width="108" height="22" fill={BRAND} />
      <text x="204" y="119" textAnchor="middle" fontSize="10" fontWeight="800" fill="#fff" fontFamily="Inter, system-ui, sans-serif" letterSpacing=".6">
        OFFICE
      </text>
      <rect x="190" y="200" width="26" height="26" fill="#475569" />
    </g>
  );
}

function Site() {
  return (
    <g>
      <rect x="132" y="120" width="128" height="106" fill="#f1e7da" stroke="#e2d3bf" />
      <rect x="132" y="120" width="128" height="22" fill="#b7791f" />
      <text x="196" y="135" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#fff" fontFamily="Inter, system-ui, sans-serif" letterSpacing=".4">
        PATIA · CUSTOMER SITE
      </text>
      <rect x="200" y="160" width="52" height="66" fill="#94a3b8" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <line key={i} x1="200" x2="252" y1={166 + i * 10} y2={166 + i * 10} stroke="#7b8aa0" strokeWidth="2" />
      ))}
      <rect x="150" y="166" width="40" height="30" rx="3" fill="#f8fafc" stroke="#cbd5e1" />
      <circle cx="170" cy="181" r="10" fill="#e2e8f0" stroke="#94a3b8" />
      <g className="fv-spin" style={{ transformOrigin: "170px 181px" }}>
        <path d="M170 172 L172 181 L170 190 L168 181 Z M161 181 L170 179 L179 181 L170 183 Z" fill="#94a3b8" />
      </g>
      <rect x="112" y="252" width="22" height="12" rx="2" fill="#d7263d" />
      <rect x="119" y="248" width="8" height="5" rx="2" fill="none" stroke="#7f1d1d" strokeWidth="2" />
    </g>
  );
}

function TeaStall() {
  return (
    <g>
      <rect x="146" y="150" width="108" height="76" fill="#fef3c7" stroke="#fcd34d" />
      <path d="M140 150 L260 150 L252 132 L148 132 Z" fill="#d7263d" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <path key={i} d={`M${150 + i * 18} 150 L${158 + i * 18} 132`} stroke="#fff" strokeWidth="5" opacity=".9" />
      ))}
      <rect x="168" y="160" width="64" height="18" rx="3" fill="#7c2d12" />
      <text x="200" y="173" textAnchor="middle" fontSize="11" fontWeight="900" fill="#fde68a" fontFamily="Inter, system-ui, sans-serif" letterSpacing="1.2">
        CHAI
      </text>
      <rect x="146" y="196" width="108" height="30" fill="#b45309" />
      <ellipse cx="226" cy="190" rx="10" ry="8" fill="#9ca3af" />
      <path d="M234 188 L242 182" stroke="#9ca3af" strokeWidth="3" strokeLinecap="round" />
      <rect x="42" y="238" width="72" height="6" rx="2" fill="#92400e" />
      <rect x="48" y="244" width="5" height="18" fill="#78350f" />
      <rect x="104" y="244" width="5" height="18" fill="#78350f" />
    </g>
  );
}

function Head({ x, y, helmet }: { x: number; y: number; helmet?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r="8" fill={SKIN} />
      {helmet ? (
        <>
          <path d="M-9.5 1 A9.5 9.5 0 0 1 9.5 1 Z" fill="#f8fafc" stroke="#cbd5e1" />
          <path d="M-5 -6 L5 -6" stroke={BRAND} strokeWidth="3" strokeLinecap="round" />
        </>
      ) : (
        <path d="M-8 -1 Q-8 -10 0 -10 Q8 -10 8 -2 Q3 -6 -8 -1 Z" fill="#1f2937" />
      )}
      <circle cx="4" cy="1" r="1.1" fill="#1f2937" />
    </g>
  );
}

function Scooter({ x, y, rider, spinning }: { x: number; y: number; rider?: boolean; spinning?: boolean }) {
  // Wheels touch the ground at (x, y); about 100 wide.
  return (
    <g transform={`translate(${x} ${y - 80})`}>
      {[22, 82].map((wx) => (
        <g key={wx}>
          <circle cx={wx} cy="70" r="10" fill="#111827" />
          <circle cx={wx} cy="70" r="4" fill="#9ca3af" />
          <g className={cn(spinning && "fv-spin")} style={{ transformOrigin: `${wx}px 70px` }}>
            <line x1={wx - 6} y1="70" x2={wx + 6} y2="70" stroke="#4b5563" strokeWidth="1.5" />
            <line x1={wx} y1="64" x2={wx} y2="76" stroke="#4b5563" strokeWidth="1.5" />
          </g>
        </g>
      ))}
      <path d="M12 64 Q12 50 28 50 L56 50 Q62 50 64 57 L70 66 L34 66 Q28 66 26 64 Z" fill="#d7263d" />
      <path d="M64 66 L72 40 L80 40 L74 66 Z" fill="#d7263d" />
      <line x1="78" y1="42" x2="82" y2="70" stroke="#374151" strokeWidth="3" />
      <line x1="70" y1="38" x2="84" y2="36" stroke="#1f2937" strokeWidth="3" strokeLinecap="round" />
      <circle cx="81" cy="45" r="2.6" fill="#fde68a" />
      <rect x="26" y="44" width="28" height="7" rx="3.5" fill="#1f2937" />
      {rider && (
        <g>
          <rect x="22" y="12" width="14" height="20" rx="3" fill="#f2b705" />
          <line x1="40" y1="40" x2="60" y2="46" stroke={NAVY} strokeWidth="8" strokeLinecap="round" />
          <line x1="60" y1="46" x2="62" y2="62" stroke={NAVY} strokeWidth="6" strokeLinecap="round" />
          <ellipse cx="65" cy="64" rx="5" ry="2.6" fill="#111827" />
          <line x1="40" y1="38" x2="46" y2="16" stroke={BRAND} strokeWidth="14" strokeLinecap="round" />
          <line x1="47" y1="19" x2="72" y2="36" stroke={BRAND} strokeWidth="5" strokeLinecap="round" />
          <circle cx="73" cy="37" r="3" fill={SKIN} />
          <Head x={50} y={3} helmet />
        </g>
      )}
    </g>
  );
}

function Legs() {
  return (
    <g>
      <line x1="-4" y1="-32" x2="-5" y2="-2" stroke={NAVY} strokeWidth="6.5" strokeLinecap="round" />
      <line x1="4" y1="-32" x2="6" y2="-2" stroke={NAVY} strokeWidth="6.5" strokeLinecap="round" />
      <ellipse cx="-3" cy="0" rx="5" ry="2.4" fill="#111827" />
      <ellipse cx="9" cy="0" rx="5" ry="2.4" fill="#111827" />
    </g>
  );
}

function StandingWithPhone({ x, y, glow }: { x: number; y: number; glow?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <Legs />
      <line x1="0" y1="-34" x2="0" y2="-54" stroke={BRAND} strokeWidth="15" strokeLinecap="round" />
      <line x1="-5" y1="-50" x2="-7" y2="-32" stroke={BRAND} strokeWidth="5" strokeLinecap="round" />
      <line x1="5" y1="-50" x2="12" y2="-40" stroke={BRAND} strokeWidth="5" strokeLinecap="round" />
      <g transform="translate(13 -50)">
        {glow && <circle cx="3.5" cy="6" r="9" fill="#34d399" className="demo-pulse" />}
        <rect width="7" height="12" rx="1.5" fill="#111827" />
        <rect x="1" y="1.5" width="5" height="8" rx="1" fill={glow ? "#34d399" : "#94a3b8"} />
      </g>
      <circle cx="13" cy="-40" r="3" fill={SKIN} />
      <Head x={1} y={-64} />
    </g>
  );
}

function Working({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <Legs />
      <line x1="0" y1="-34" x2="2" y2="-54" stroke={BRAND} strokeWidth="15" strokeLinecap="round" />
      <line x1="-4" y1="-50" x2="-6" y2="-32" stroke={BRAND} strokeWidth="5" strokeLinecap="round" />
      <g className="fv-wrench" style={{ transformOrigin: "6px -50px" }}>
        <line x1="6" y1="-50" x2="18" y2="-66" stroke={BRAND} strokeWidth="5" strokeLinecap="round" />
        <circle cx="19" cy="-67" r="3" fill={SKIN} />
        <path d="M19 -67 L26 -78 M24 -81 L28 -76" stroke="#6b7280" strokeWidth="3" strokeLinecap="round" />
      </g>
      <Head x={3} y={-64} />
    </g>
  );
}

function Sitting({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <line x1="0" y1="-14" x2="18" y2="-14" stroke={NAVY} strokeWidth="7" strokeLinecap="round" />
      <line x1="18" y1="-14" x2="20" y2="10" stroke={NAVY} strokeWidth="6" strokeLinecap="round" />
      <ellipse cx="23" cy="12" rx="5" ry="2.4" fill="#111827" />
      <line x1="0" y1="-16" x2="-2" y2="-38" stroke={BRAND} strokeWidth="15" strokeLinecap="round" />
      <line x1="2" y1="-34" x2="14" y2="-26" stroke={BRAND} strokeWidth="5" strokeLinecap="round" />
      <circle cx="15" cy="-26" r="3" fill={SKIN} />
      <rect x="14" y="-34" width="7" height="8" rx="1.5" fill="#fff" stroke="#d6d3d1" />
      <g fill="none" stroke="#94a3b8" strokeWidth="1.6" strokeLinecap="round">
        <path className="fv-steam" d="M16 -38 Q14 -42 16 -46" />
        <path className="fv-steam fv-steam2" d="M19.5 -38 Q21.5 -42 19.5 -46" />
      </g>
      <Head x={-1} y={-48} />
    </g>
  );
}

/* ============================== owner screen ============================== */

function CityMap({
  scene,
  markerRef,
  trailRef,
  measure,
}: {
  scene: number;
  markerRef: React.RefObject<SVGGElement | null>;
  trailRef: React.RefObject<SVGPathElement | null>;
  measure: React.RefObject<SVGPathElement | null>;
}) {
  const atSite = scene === 2 || scene === 3;
  const off = scene === 5;
  const dot = off ? "#475569" : scene === 3 ? AMBER : BRAND;
  return (
    <>
      <rect width="400" height="350" fill="#e9eef2" />
      {[
        [8, 8, 54, 26], [82, 8, 100, 26], [202, 8, 88, 26], [308, 8, 84, 26],
        [8, 52, 54, 60], [82, 52, 100, 60], [202, 52, 88, 60], [308, 52, 84, 22],
        [8, 132, 54, 58], [82, 132, 100, 58], [202, 132, 88, 58], [308, 132, 84, 58],
        [8, 210, 54, 62], [82, 210, 100, 62], [202, 210, 88, 20], [308, 210, 84, 62],
      ].map(([x, y, w, h], i) => (
        <rect key={i} x={x} y={y} width={w} height={h} rx="3" fill="#dde4ea" />
      ))}
      <rect x="206" y="236" width="82" height="38" rx="8" fill="#cfe6cc" />
      <rect x="312" y="56" width="76" height="20" rx="6" fill="#cfe6cc" />
      <path d="M-10 318 C 90 296, 160 342, 262 312 S 370 298, 410 326" fill="none" stroke="#b9d7ef" strokeWidth="22" />
      <path d="M0 40 H400 M0 122 H400 M0 200 H400 M0 282 H400 M70 0 V350 M192 0 V350 M298 0 V350" stroke="#fff" strokeWidth="7" strokeLinecap="round" fill="none" />
      <path d="M0 165 C 120 150, 250 182, 400 158" fill="none" stroke="#f3d27a" strokeWidth="11" strokeLinecap="round" />
      <path d="M0 165 C 120 150, 250 182, 400 158" fill="none" stroke="#fde9a8" strokeWidth="7" strokeLinecap="round" />
      <g fill="#8794a3" fontSize="8.5" fontWeight="600" fontFamily="Inter, system-ui, sans-serif" letterSpacing=".4">
        <text x="96" y="100">SAHEED NAGAR</text>
        <text x="214" y="100">PATIA</text>
        <text x="94" y="256">KANAN VIHAR</text>
        <text x="236" y="190">NH 16</text>
      </g>
      <circle cx="70" cy="282" r="26" fill={BRAND} fillOpacity=".12" stroke={BRAND} strokeOpacity=".55" strokeDasharray="4 3" strokeWidth="1.5" />
      <circle cx="330" cy="88" r="26" fill="#f2b705" fillOpacity={atSite ? 0.28 : 0.14} stroke="#d99f00" strokeWidth={atSite ? 2.5 : 1.5} strokeDasharray={atSite ? undefined : "4 3"} />
      {scene === 2 && <circle cx="330" cy="88" r="26" fill="none" stroke="#f2b705" strokeWidth="3" className="demo-pulse" />}
      <ZoneLabel x={70} y={318} text="Office" />
      <ZoneLabel x={330} y={52} text="Patia site" amber />
      <path ref={measure} d={ROUTE} fill="none" stroke="none" />
      <path ref={trailRef} d={ROUTE} fill="none" stroke={BRAND} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1000" strokeDashoffset="1000" opacity=".85" />
      <g transform="translate(128 88)"><Pin i="S" name="Sasmita" color="#16a34a" photo={FACE.S} /></g>
      <g transform="translate(262 232)"><Pin i="A" name="Abhishek" color="#2563eb" photo={FACE.A} moving /></g>
      <g transform="translate(330 300)"><Pin i="K" name="Kiran" color="#16a34a" photo={FACE.K} /></g>
      <g ref={markerRef} transform="translate(70 282)">
        <Pin i="R" name="Ranjit" color={dot} photo={FACE.R} moving={!off} selected />
      </g>
    </>
  );
}

function ZoneLabel({ x, y, text, amber }: { x: number; y: number; text: string; amber?: boolean }) {
  const w = text.length * 5.6 + 14;
  return (
    <g transform={`translate(${x - w / 2} ${y - 9})`}>
      <rect width={w} height="16" rx="8" fill="#fff" stroke={amber ? "#f2b705" : "#b8c9e3"} />
      <text x={w / 2} y="11.2" textAnchor="middle" fontSize="9" fontWeight="700" fill={amber ? "#8a5a00" : "#1a4a8a"} fontFamily="Inter, system-ui, sans-serif">
        {text}
      </text>
    </g>
  );
}

/**
 * A person on the demo map, drawn like the real live map's pin: a name tag, a round head with
 * their initial, and a tail whose tip (0,0) is the exact spot.
 */
/** Stock portraits of models (public/demo-staff, see CREDITS.txt), standing in for the demo team. */
const FACE: Record<string, string> = {
  R: "/demo-staff/kfs005.jpg",
  S: "/demo-staff/kfs010.jpg",
  A: "/demo-staff/kfs008.jpg",
  K: "/demo-staff/kfs013.jpg",
  M: "/demo-staff/kfs011.jpg",
};

function Pin({ i, name, color, moving, selected, photo }: { i: string; name: string; color: string; moving?: boolean; selected?: boolean; photo?: string }) {
  const w = name.length * 5.4 + 22;
  const clip = `pin-face-${i}`;
  return (
    <g>
      <ellipse rx="6" ry="2.2" fill="#0f1b33" opacity=".22" />
      {moving && <circle r="7" fill={color} className="demo-pulse" />}
      <path d="M-5.5 -10 L0 0 L5.5 -10 Z" fill={color} style={{ transition: "fill .4s" }} />
      <circle cy="-19" r="12.5" fill={color} style={{ transition: "fill .4s" }} />
      {photo ? (
        <>
          <clipPath id={clip}>
            <circle cy="-19" r="10" />
          </clipPath>
          <circle cy="-19" r="10.6" fill="#fff" />
          <image href={photo} x="-10" y="-29" width="20" height="20" clipPath={`url(#${clip})`} preserveAspectRatio="xMidYMid slice" />
        </>
      ) : (
        <text y="-15.2" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#fff" fontFamily="Inter, system-ui, sans-serif">
          {i}
        </text>
      )}
      <g transform="translate(0 -44)">
        <rect x={-w / 2} y="-9" width={w} height="18" rx="9" fill={selected ? "#0f1b33" : "#fff"} stroke={selected ? "none" : "#d7dee8"} />
        <circle cx={-w / 2 + 9} r="3" fill={color} style={{ transition: "fill .4s" }} />
        <text x={-w / 2 + 16} y="3.4" fontSize="9.5" fontWeight="700" fill={selected ? "#fff" : "#0f1b33"} fontFamily="Inter, system-ui, sans-serif">
          {name}
        </text>
      </g>
    </g>
  );
}

const TEAM = [
  { i: "S", name: "Sasmita Panda", status: "At Saheed Nagar", dot: "#16a34a" },
  { i: "A", name: "Abhishek Mishra", status: "Moving · 12.1 km", dot: "#2563eb" },
  { i: "K", name: "Kiran Das", status: "At Kanan Vihar shop", dot: "#16a34a" },
  { i: "M", name: "Manas Rout", status: "Late · not checked in", dot: "#d7263d" },
];

function OwnerScreen({
  scene,
  label,
  measure,
  markerRef,
  trailRef,
  kmRef,
}: {
  scene: number;
  label: string;
  measure: React.RefObject<SVGPathElement | null>;
  markerRef: React.RefObject<SVGGElement | null>;
  trailRef: React.RefObject<SVGPathElement | null>;
  kmRef: (el: HTMLElement | null) => void;
}) {
  return (
    <div className="absolute" style={{ left: 262, top: 30, width: 538 }}>
      <Chip className="absolute -top-7 right-3">{label}</Chip>
      <div className="rounded-t-[16px] bg-[#1b2433] p-[10px] pb-0 shadow-[0_30px_60px_-15px_rgba(0,0,0,.55)] ring-1 ring-white/10">
        <div className="relative h-[390px] overflow-hidden rounded-t-[6px] bg-[#f5f7fa] font-sans text-[#0f1b33]">
          <div className="flex h-[38px] items-center gap-2 border-b border-[#e3e8ef] bg-white px-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/chefotech-logo.png" alt="" className="h-[20px] w-auto" />
            <span className="text-[12.5px] font-bold">
              Chefo<span className="text-[#1f5faf]">Track</span>
            </span>
            <div className="ml-3 flex gap-0.5 text-[11px] font-semibold">
              <span className="rounded-md bg-[#e8f0fb] px-2 py-1 text-[#1a4a8a]">Live map</span>
              <span className="px-2 py-1 text-[#64748b]">Attendance</span>
            </div>
            <span className="ml-auto flex items-center gap-1 text-[11px] font-semibold text-[#64748b]">
              <Clock3 className="size-3.5" /> Today · {CLOCK[scene]}
            </span>
            <span className="grid size-[22px] place-items-center rounded-full bg-[#0f1b33] text-[10px] font-bold text-white">O</span>
          </div>
          <div className="flex h-[352px]">
            <div className="relative h-full w-[330px] overflow-hidden">
              <svg viewBox="0 0 400 350" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
                <CityMap scene={scene} markerRef={markerRef} trailRef={trailRef} measure={measure} />
              </svg>
              <OwnerToast scene={scene} kmRef={kmRef} />
            </div>
            <div className="flex h-full flex-1 flex-col border-l border-[#e3e8ef] bg-white">
              <div className="flex items-center justify-between px-3 pb-2 pt-3">
                <span className="text-[12px] font-bold">Team today</span>
                <span className="rounded-full bg-[#dcfce7] px-2 py-0.5 text-[10.5px] font-bold text-[#166534]">On duty {scene === 5 ? 3 : 4} of 5</span>
              </div>
              <RanjitRow scene={scene} kmRef={kmRef} />
              {TEAM.map((p) => (
                <Row key={p.i} i={p.i} name={p.name} status={p.status} dot={p.dot} />
              ))}
              <div className="mt-auto border-t border-[#eef1f5] px-3 py-2.5 text-[10.5px] text-[#64748b]">
                <span className="font-semibold text-[#0f1b33]">Alerts:</span> 1 late · 0 outside zone
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="mx-[-22px] h-[14px] rounded-b-[14px] bg-gradient-to-b from-[#d4d8df] to-[#9aa1ae] shadow-lg" />
    </div>
  );
}

function Row({ i, name, status, dot, children, hi }: { i: string; name: string; status?: string; dot: string; children?: ReactNode; hi?: boolean }) {
  return (
    <div className={cn("mx-2 mb-1 flex items-center gap-2.5 rounded-lg px-2 py-[7px] transition-colors duration-500", hi && "bg-[#eaf2fd] ring-1 ring-[#bcd3f2]")}>
      {FACE[i] ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={FACE[i]} alt="" className="size-[26px] shrink-0 rounded-full object-cover" />
      ) : (
        <span className="grid size-[26px] shrink-0 place-items-center rounded-full text-[11px] font-bold text-white" style={{ background: dot === "#d7263d" || dot === "#94a3b8" ? "#64748b" : BRAND }}>
          {i}
        </span>
      )}
      <div className="min-w-0">
        <p className="truncate text-[11.5px] font-semibold leading-tight">{name}</p>
        <p className="mt-0.5 flex items-center gap-1 truncate text-[10.5px] leading-tight text-[#64748b]">
          <span className="size-[6px] shrink-0 rounded-full" style={{ background: dot }} />
          {children ?? status}
        </p>
      </div>
    </div>
  );
}

function RanjitRow({ scene, kmRef }: { scene: number; kmRef: (el: HTMLElement | null) => void }) {
  const s = [
    { dot: "#16a34a", body: <>Checked in 9:02 · <b className="text-[#166534]">On time</b></> },
    { dot: "#2563eb", body: <>Moving · <span ref={kmRef}>0.0 km</span></> },
    { dot: AMBER, body: <>At Patia site since 10:02</> },
    { dot: AMBER, body: <>On break · tea · since 12:30</> },
    { dot: "#2563eb", body: <>Moving · <span ref={kmRef}>0.0 km</span></> },
    { dot: "#94a3b8", body: <>Checked out · 9h 08m · 18.6 km</> },
  ][scene];
  return (
    <div key={scene} className="demo-flash">
      <Row i="R" name="Ranjit Behera" dot={s.dot} hi>
        {s.body}
      </Row>
    </div>
  );
}

function OwnerToast({ scene, kmRef }: { scene: number; kmRef: (el: HTMLElement | null) => void }) {
  const t = [
    { icon: Check, dark: false, ic: "bg-[#dcfce7] text-[#16a34a]", a: "Ranjit checked in · 9:02 AM", b: "At Office · on time" },
    { icon: Navigation, dark: false, ic: "bg-[#dbeafe] text-[#2563eb]", a: "Ranjit is on the move", b: null },
    { icon: MapPin, dark: false, ic: "bg-[#fef3c7] text-[#b45309]", a: "Ranjit reached Patia site", b: "10:02 AM · site visit started" },
    { icon: Coffee, dark: false, ic: "bg-[#fef3c7] text-[#b45309]", a: "Ranjit started a tea break", b: "12:30 PM · at Patia site" },
    { icon: Navigation, dark: false, ic: "bg-[#dbeafe] text-[#2563eb]", a: "Ranjit left Patia site", b: null },
    { icon: Bell, dark: true, ic: "bg-white/15 text-[#f2b705]", a: "Day report ready · Ranjit", b: "9h 08m · 18.6 km · 1 site visit" },
  ][scene];
  const Icon = t.icon;
  return (
    <div
      key={scene}
      className={cn(
        "demo-drop absolute left-3 right-3 top-3 flex items-center gap-2.5 rounded-xl px-3 py-2.5 shadow-[0_8px_24px_-6px_rgba(15,27,51,.35)]",
        t.dark ? "bg-[#0f1b33] text-white" : "bg-white text-[#0f1b33]",
      )}
    >
      <span className={cn("grid size-[30px] shrink-0 place-items-center rounded-full", t.ic)}>
        <Icon className="size-4" />
      </span>
      <div className="min-w-0">
        <p className="text-[12px] font-bold leading-tight">{t.a}</p>
        <p className="mt-0.5 text-[10.5px] leading-tight opacity-70">
          {t.b ?? (
            <>
              {scene === 4 ? "5:45 PM · heading back · " : "Live location · "}
              <span ref={kmRef}>0.0 km</span> today
            </>
          )}
        </p>
      </div>
    </div>
  );
}

function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("whitespace-nowrap rounded-full bg-white/12 px-2.5 py-1 text-[12px] font-semibold text-white/90 ring-1 ring-white/15 backdrop-blur", className)}>{children}</span>;
}
