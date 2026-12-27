"use client";

/*
 * The staff app on a phone, played as a short "screen recording" for each
 * feature that happens on the employee's side: the screens are built in code
 * (sharp at any size, no real person's location on a public page), a finger
 * tap lands on the button that moves the story on, and a caption says what is
 * happening. Steps change on a timer only while the phone is on screen.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";
import { BatteryFull, Bell, BookOpenCheck, Check, CheckCircle2, ChevronRight, Lock, LogOut, MapPin, RotateCcw, Signal, Volume2, Wifi } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Lang } from "./copy";

export type PhoneFeature = "checkin" | "alarm" | "leaves" | "recheck" | "sops" | "honest";

const STEP_MS = 3800;
const BRAND = "#1f5faf";

type Step = { time: string; cap: Record<Lang, string>; screen: ReactNode; duty?: boolean };

/* ------------------------------ building blocks ------------------------------ */

function AppBar({ title = "ChefoTrack Field" }: { title?: string }) {
  return (
    <div className="flex h-[46px] items-center gap-2 border-b border-[#e8edf3] bg-white px-3.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/chefotech-logo.png" alt="" className="h-[20px] w-auto" />
      <span className="text-[13.5px] font-bold text-[#0f1b33]">{title}</span>
      <span className="ml-auto grid size-[28px] place-items-center rounded-full bg-[#e8f0fb] text-[11px] font-bold text-[#1a4a8a]">AP</span>
    </div>
  );
}

function Tap({ className }: { className?: string }) {
  return <span aria-hidden className={cn("ap-tap pointer-events-none absolute left-1/2 top-1/2 -ml-6 -mt-6 size-12 rounded-full bg-white/80 ring-2 ring-black/10", className)} />;
}

function Btn({ children, tone = "green", tap, outline }: { children: ReactNode; tone?: "green" | "blue" | "red" | "amber"; tap?: boolean; outline?: boolean }) {
  const c = { green: "#15803d", blue: BRAND, red: "#c0262d", amber: "#b45309" }[tone];
  return (
    <div
      className="relative flex h-[50px] items-center justify-center gap-2 overflow-hidden rounded-2xl text-[15px] font-bold"
      style={outline ? { border: `2px solid ${c}`, color: c, background: "#fff" } : { background: c, color: "#fff", boxShadow: `0 8px 18px -8px ${c}` }}
    >
      {children}
      {tap && <Tap />}
    </div>
  );
}

function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("rounded-2xl border border-[#e8edf3] bg-white p-3.5 shadow-[0_2px_8px_-4px_rgba(15,27,51,.15)]", className)}>{children}</div>;
}

function MiniMap({ label = "Head Office – KIIT Square", h = 170 }: { label?: string; h?: number }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#e8edf3]" style={{ height: h }}>
      <svg viewBox="0 0 270 170" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice">
        <rect width="270" height="170" fill="#e9eef2" />
        {[
          [6, 6, 60, 40], [80, 6, 90, 40], [184, 6, 80, 40],
          [6, 60, 60, 50], [80, 60, 90, 50], [184, 60, 80, 50],
          [6, 124, 60, 40], [80, 124, 90, 40], [184, 124, 80, 40],
        ].map(([x, y, w, hh], i) => (
          <rect key={i} x={x} y={y} width={w} height={hh} rx="3" fill={i === 5 ? "#cfe6cc" : "#dde4ea"} />
        ))}
        <path d="M0 53 H270 M0 117 H270 M73 0 V170 M177 0 V170" stroke="#fff" strokeWidth="8" />
        <circle cx="125" cy="85" r="52" fill={BRAND} fillOpacity=".12" stroke={BRAND} strokeOpacity=".6" strokeDasharray="5 4" strokeWidth="1.5" />
        <circle cx="132" cy="90" r="9" fill="#2563eb" className="demo-pulse" />
        <circle cx="132" cy="90" r="7" fill="#2563eb" stroke="#fff" strokeWidth="3" />
      </svg>
      <span className="absolute bottom-2 left-2 flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[10.5px] font-bold text-[#1a4a8a] shadow">
        <MapPin className="size-3" /> {label}
      </span>
    </div>
  );
}

function Voice({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-2.5 rounded-2xl bg-[#0f1b33] p-3 text-white">
      <span className="grid size-[30px] shrink-0 place-items-center rounded-full bg-white/10">
        <Volume2 className="size-4 text-[#f2b705]" />
      </span>
      <div className="min-w-0">
        <span className="flex h-[12px] items-center gap-[3px]">
          {[0, 1, 2, 3, 4, 5, 6].map((k) => (
            <span key={k} className="ap-wave block h-full w-[3px] rounded-full bg-[#f2b705]" style={{ animationDelay: `${k * 0.11}s` }} />
          ))}
        </span>
        <p className="mt-1.5 text-[11.5px] leading-snug text-white/85">“{text}”</p>
      </div>
    </div>
  );
}

function Pill({ children, tone }: { children: ReactNode; tone: "green" | "amber" | "grey" | "blue" | "red" }) {
  const c = {
    green: "bg-[#dcfce7] text-[#166534]",
    amber: "bg-[#fef3c7] text-[#92400e]",
    grey: "bg-[#eef1f5] text-[#475569]",
    blue: "bg-[#e8f0fb] text-[#1a4a8a]",
    red: "bg-[#fde2e2] text-[#9f1239]",
  }[tone];
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold", c)}>{children}</span>;
}

function Done({ title, sub, tone = "green" }: { title: string; sub?: ReactNode; tone?: "green" | "grey" }) {
  return (
    <div className="flex flex-col items-center pt-2 text-center">
      <span className={cn("grid size-[64px] place-items-center rounded-full", tone === "green" ? "bg-[#dcfce7] text-[#15803d]" : "bg-[#eef1f5] text-[#475569]")}>
        {tone === "green" ? <Check className="size-8" strokeWidth={3} /> : <LogOut className="size-7" strokeWidth={2.5} />}
      </span>
      <p className="mt-3 text-[18px] font-bold text-[#0f1b33]">{title}</p>
      {sub && <div className="mt-1.5">{sub}</div>}
    </div>
  );
}

function Greeting({ on, line }: { on: boolean; line: string }) {
  return (
    <Card>
      <div className="flex items-center justify-between">
        <p className="text-[15px] font-bold text-[#0f1b33]">Hello, Ananya</p>
        {on ? <Pill tone="green">● On duty</Pill> : <Pill tone="grey">Off duty</Pill>}
      </div>
      <p className="mt-1 text-[12px] text-[#64748b]">{line}</p>
    </Card>
  );
}

function SheetTitle({ children }: { children: ReactNode }) {
  return (
    <>
      <span className="mx-auto mb-3 block h-1 w-10 rounded-full bg-[#d5dce5]" />
      <p className="text-[16px] font-bold text-[#0f1b33]">{children}</p>
    </>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10.5px] font-semibold uppercase tracking-wide text-[#94a3b8]">{label}</p>
      <p className="mt-1 rounded-xl border border-[#dbe3ec] px-3 py-2 text-[13px] font-medium text-[#0f1b33]">{value}</p>
    </div>
  );
}

function Banner({ icon, title, sub }: { icon: ReactNode; title: string; sub: string }) {
  return (
    <div className="demo-drop absolute inset-x-2 top-[28px] z-10 rounded-2xl bg-white/97 px-3 py-2.5 shadow-[0_12px_30px_-8px_rgba(15,27,51,.45)]" style={{ animationDelay: ".5s" }}>
      <p className="flex items-center gap-1 text-[9.5px] font-semibold text-[#64748b]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/chefotech-logo.png" alt="" className="h-[11px] w-auto" /> ChefoTrack Field · now
      </p>
      <p className="mt-1 flex items-center gap-2">
        {icon}
        <span className="min-w-0 leading-tight">
          <span className="block text-[12.5px] font-bold text-[#0f1b33]">{title}</span>
          <span className="block text-[11px] text-[#475569]">{sub}</span>
        </span>
      </p>
    </div>
  );
}

/* --------------------------------- the stories -------------------------------- */

const CHECKIN_VOICE = "Checked in at 9:02. Your location is now being shared with Kalinga Field Services until you check out.";

const STORIES: Record<PhoneFeature, Step[]> = {
  checkin: [
    {
      time: "9:01",
      cap: { en: "Staff press one big button to check in", hi: "स्टाफ़ एक बड़ा बटन दबाकर चेक-इन करते हैं", or: "କର୍ମଚାରୀ ଗୋଟିଏ ବଡ଼ ବଟନ୍ ଦବାଇ ଚେକ୍-ଇନ୍ କରନ୍ତି" },
      screen: (
        <div className="space-y-3 p-3">
          <Greeting on={false} line="Shift today · 9:00 AM – 6:00 PM" />
          <MiniMap />
          <Pill tone="green">
            <Check className="size-3.5" strokeWidth={3} /> You are inside Head Office
          </Pill>
          <Btn tap>Check in</Btn>
        </div>
      ),
    },
    {
      time: "9:02",
      duty: true,
      cap: { en: "Time and place are saved, and the phone says it aloud", hi: "समय और जगह सेव होती है, फ़ोन बोलकर बताता है", or: "ସମୟ ଓ ସ୍ଥାନ ସେଭ୍ ହୁଏ, ଫୋନ୍ କହି ଜଣାଏ" },
      screen: (
        <div className="space-y-4 p-3">
          <Done
            title="Checked in at 9:02 AM"
            sub={
              <span className="flex flex-col items-center gap-1.5">
                <Pill tone="green">On time</Pill>
                <span className="text-[12px] text-[#64748b]">Head Office – KIIT Square</span>
              </span>
            }
          />
          <Voice text={CHECKIN_VOICE} />
        </div>
      ),
    },
    {
      time: "11:16",
      duty: true,
      cap: { en: "Their screen shows they are on duty", hi: "उनकी स्क्रीन पर दिखता है कि वे ड्यूटी पर हैं", or: "ସେମାନଙ୍କ ସ୍କ୍ରିନରେ ଡ୍ୟୁଟିରେ ଅଛନ୍ତି ବୋଲି ଦେଖାଏ" },
      screen: (
        <div className="space-y-3 p-3">
          <Greeting on line="Checked in 9:02 AM · 2h 14m so far" />
          <MiniMap label="Sharing location while on duty" />
          <div className="grid grid-cols-2 gap-2">
            <Btn tone="amber" outline>
              Start break
            </Btn>
            <Btn tone="red" outline>
              Check out
            </Btn>
          </div>
        </div>
      ),
    },
  ],

  alarm: [
    {
      time: "9:15",
      cap: { en: "Forgot to check in? 15 minutes after shift start, an alarm rings", hi: "चेक-इन भूल गए? शिफ़्ट के 15 मिनट बाद अलार्म बजता है", or: "ଚେକ୍-ଇନ୍ ଭୁଲିଗଲେ? ସିଫ୍ଟର 15 ମିନିଟ୍ ପରେ ଆଲାର୍ମ ବାଜେ" },
      screen: <AlarmScreen />,
    },
    {
      time: "9:16",
      cap: { en: "It speaks the reminder aloud, so they cannot miss it", hi: "यह याद दिलाना बोलकर करता है, ताकि छूटे नहीं", or: "ଏହା କହି ମନେପକାଏ, ଯେପରି ଛାଡ଼ି ନଯାଆନ୍ତି" },
      screen: <AlarmScreen speaking />,
    },
    {
      time: "9:16",
      duty: true,
      cap: { en: "Late minutes are counted for you", hi: "देरी के मिनट अपने आप गिने जाते हैं", or: "ଡେରି ମିନିଟ୍ ନିଜେ ଗଣାହୁଏ" },
      screen: (
        <div className="space-y-4 p-3">
          <Done
            title="Checked in at 9:16 AM"
            sub={
              <span className="flex flex-col items-center gap-1.5">
                <Pill tone="amber">16 min late</Pill>
                <span className="text-[12px] text-[#64748b]">Head Office – KIIT Square</span>
              </span>
            }
          />
          <Card className="text-[12px] text-[#475569]">The alarm stays quiet on weekly offs, holidays and approved leave.</Card>
        </div>
      ),
    },
  ],

  leaves: [
    {
      time: "8:40",
      cap: { en: "Staff ask for leave from the app, with dates and reason", hi: "स्टाफ़ ऐप से छुट्टी माँगते हैं, तारीख़ और कारण के साथ", or: "କର୍ମଚାରୀ ଆପରୁ ତାରିଖ ଓ କାରଣ ସହ ଛୁଟି ମାଗନ୍ତି" },
      screen: (
        <div className="absolute inset-x-0 bottom-0 top-[46px] bg-black/30">
          <div className="absolute inset-x-0 bottom-0 space-y-3 rounded-t-3xl bg-white p-4">
            <SheetTitle>Ask for leave</SheetTitle>
            <div className="flex gap-1.5">
              <Pill tone="blue">✓ Casual</Pill>
              <Pill tone="grey">Sick</Pill>
              <Pill tone="grey">Paid</Pill>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Field label="From" value="19 Dec" />
              <Field label="To" value="21 Dec" />
            </div>
            <Field label="Reason" value="Family function in my village" />
            <p className="text-[11.5px] text-[#64748b]">3 days · Casual leave left: 5 days</p>
            <Btn tone="blue" tap>
              Send request
            </Btn>
          </div>
        </div>
      ),
    },
    {
      time: "8:41",
      cap: { en: "You approve or reject it from your phone or computer", hi: "आप फ़ोन या कंप्यूटर से मंज़ूर या नामंज़ूर करते हैं", or: "ଆପଣ ଫୋନ୍ ବା କମ୍ପ୍ୟୁଟରରୁ ମଞ୍ଜୁର ବା ନାମଞ୍ଜୁର କରନ୍ତି" },
      screen: <LeaveList status="pending" />,
    },
    {
      time: "10:05",
      cap: { en: "They see your answer on their phone", hi: "वे आपका जवाब अपने फ़ोन पर देखते हैं", or: "ସେମାନେ ଆପଣଙ୍କ ଉତ୍ତର ଫୋନରେ ଦେଖନ୍ତି" },
      screen: (
        <>
          <Banner icon={<CheckCircle2 className="size-6 shrink-0 text-[#15803d]" />} title="Leave approved" sub="Casual · 19 – 21 Dec · 3 days" />
          <LeaveList status="approved" />
        </>
      ),
    },
  ],

  recheck: [
    {
      time: "6:35",
      cap: { en: "Checked out, then called back to work?", hi: "चेक-आउट के बाद फिर काम पर बुलाया गया?", or: "ଚେକ୍-ଆଉଟ୍ ପରେ ପୁଣି କାମକୁ ଡକାଗଲା?" },
      screen: (
        <div className="space-y-3 p-3">
          <Greeting on={false} line="Checked out at 5:30 PM · 8h 28m worked today" />
          <MiniMap label="Location not shared" h={150} />
          <Btn tone="blue" tap>
            <RotateCcw className="size-4" /> Check in again
          </Btn>
        </div>
      ),
    },
    {
      time: "6:39",
      cap: { en: "They must choose a reason first", hi: "पहले उन्हें कारण चुनना होता है", or: "ପ୍ରଥମେ ସେମାନଙ୍କୁ କାରଣ ବାଛିବାକୁ ହୁଏ" },
      screen: (
        <div className="absolute inset-x-0 bottom-0 top-[46px] bg-black/30">
          <div className="absolute inset-x-0 bottom-0 space-y-2.5 rounded-t-3xl bg-white p-4">
            <SheetTitle>Why are you checking in again?</SheetTitle>
            {["Customer called me back", "Extra work given", "Travel for work", "Other"].map((r, k) => (
              <div key={r} className={cn("flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-[13px] font-medium", k === 0 ? "border-[#1f5faf] bg-[#eaf2fd] text-[#0f1b33]" : "border-[#e2e8f0] text-[#475569]")}>
                <span className={cn("grid size-4 place-items-center rounded-full border-2", k === 0 ? "border-[#1f5faf]" : "border-[#cbd5e1]")}>{k === 0 && <span className="size-2 rounded-full bg-[#1f5faf]" />}</span>
                {r}
              </div>
            ))}
            <Btn tone="blue" tap>
              Check in again
            </Btn>
          </div>
        </div>
      ),
    },
    {
      time: "6:40",
      duty: true,
      cap: { en: "You get the reason, and the gap is not counted as work", hi: "आपको कारण मिलता है, बीच का समय काम नहीं गिना जाता", or: "ଆପଣ କାରଣ ପାଆନ୍ତି, ମଝି ସମୟ କାମ ଭାବେ ଗଣାଯାଏ ନାହିଁ" },
      screen: (
        <div className="space-y-3 p-3">
          <Done title="Checked in again at 6:40 PM" sub={<Pill tone="blue">Reason sent: Customer called me back</Pill>} />
          <Card className="text-[12px] leading-relaxed text-[#475569]">
            <b className="text-[#0f1b33]">5:30 PM – 6:40 PM</b> is not counted as worked time.
          </Card>
        </div>
      ),
    },
  ],

  sops: [
    {
      time: "9:18",
      duty: true,
      cap: { en: "Your instructions reach every phone", hi: "आपके निर्देश हर फ़ोन तक पहुँचते हैं", or: "ଆପଣଙ୍କ ନିର୍ଦ୍ଦେଶ ପ୍ରତ୍ୟେକ ଫୋନରେ ପହଞ୍ଚେ" },
      screen: (
        <div className="space-y-2.5 p-3">
          <p className="px-1 text-[15px] font-bold text-[#0f1b33]">Instructions (SOPs)</p>
          {[
            { t: "Cash collection at delivery", s: "New · from Owner", fresh: true },
            { t: "Safety at customer site", s: "Read on 2 Dec" },
            { t: "Uniform and ID card", s: "Read on 18 Nov" },
          ].map((r) => (
            <div key={r.t} className={cn("relative flex items-center gap-3 overflow-hidden rounded-2xl border bg-white p-3", r.fresh ? "border-[#bcd3f2]" : "border-[#e8edf3]")}>
              <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", r.fresh ? "bg-[#e8f0fb] text-[#1f5faf]" : "bg-[#eef1f5] text-[#64748b]")}>
                <BookOpenCheck className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-bold text-[#0f1b33]">{r.t}</span>
                <span className={cn("block text-[11px]", r.fresh ? "font-semibold text-[#c2410c]" : "text-[#64748b]")}>{r.s}</span>
              </span>
              <ChevronRight className="size-4 text-[#94a3b8]" />
              {r.fresh && <Tap className="bg-[#1f5faf]/30" />}
            </div>
          ))}
        </div>
      ),
    },
    {
      time: "9:19",
      duty: true,
      cap: { en: "Short, clear steps they can follow", hi: "छोटे, साफ़ कदम जिन्हें वे मान सकें", or: "ଛୋଟ, ସ୍ପଷ୍ଟ ପଦକ୍ଷେପ ଯାହା ସେମାନେ ମାନିପାରିବେ" },
      screen: (
        <div className="space-y-3 p-3">
          <p className="px-1 text-[15px] font-bold leading-snug text-[#0f1b33]">Cash collection at delivery</p>
          <Card className="space-y-2.5">
            {["Count the cash in front of the customer.", "Give the printed receipt every time.", "Never keep cash overnight.", "Deposit at the office before 6 PM."].map((t, k) => (
              <p key={t} className="flex gap-2.5 text-[12.5px] leading-snug text-[#334155]">
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-[#e8f0fb] text-[10.5px] font-bold text-[#1a4a8a]">{k + 1}</span>
                {t}
              </p>
            ))}
          </Card>
          <Btn tone="blue" tap>
            I have read this
          </Btn>
        </div>
      ),
    },
    {
      time: "9:20",
      duty: true,
      cap: { en: "You see who has read it, and when", hi: "आप देखते हैं किसने और कब पढ़ा", or: "କିଏ କେବେ ପଢ଼ିଲେ ଆପଣ ଦେଖନ୍ତି" },
      screen: (
        <div className="space-y-3 p-3">
          <Done title="Marked as read" sub={<Pill tone="green">Acknowledged · 9:20 AM</Pill>} />
          <Card className="text-[12px] text-[#475569]">Your owner can see that you have read “Cash collection at delivery”.</Card>
        </div>
      ),
    },
  ],

  honest: [
    {
      time: "8:55",
      cap: { en: "Off duty, the location is not shared", hi: "ड्यूटी के बाहर लोकेशन शेयर नहीं होती", or: "ଡ୍ୟୁଟି ବାହାରେ ଲୋକେସନ୍ ସେୟାର୍ ହୁଏ ନାହିଁ" },
      screen: (
        <div className="space-y-4 p-3">
          <div className="flex flex-col items-center pt-4 text-center">
            <span className="grid size-[72px] place-items-center rounded-full bg-[#eef1f5] text-[#475569]">
              <Lock className="size-8" />
            </span>
            <p className="mt-3 text-[18px] font-bold text-[#0f1b33]">You are off duty</p>
            <p className="mt-1 text-[12.5px] text-[#64748b]">Your location is not being shared.</p>
          </div>
          <Btn tap>Check in</Btn>
        </div>
      ),
    },
    {
      time: "9:02",
      duty: true,
      cap: { en: "On duty, a notice on their phone always says so", hi: "ड्यूटी पर, फ़ोन पर हमेशा सूचना दिखती है", or: "ଡ୍ୟୁଟିରେ, ଫୋନରେ ସବୁବେଳେ ସୂଚନା ଦେଖାଏ" },
      screen: (
        <>
          <Banner icon={<MapPin className="size-6 shrink-0 text-[#1f5faf]" />} title="Sharing your location" sub="With Kalinga Field Services until you check out" />
          <div className="space-y-3 p-3 pt-[96px]">
            <Greeting on line="Checked in 9:02 AM" />
            <MiniMap h={150} />
          </div>
        </>
      ),
    },
    {
      time: "6:10",
      cap: { en: "Check out, and tracking stops at once", hi: "चेक-आउट करते ही ट्रैकिंग बंद", or: "ଚେକ୍-ଆଉଟ୍ କଲେ ଟ୍ରାକିଂ ତୁରନ୍ତ ବନ୍ଦ" },
      screen: (
        <div className="space-y-4 p-3">
          <Done tone="grey" title="Checked out at 6:10 PM" sub={<Pill tone="grey">Location sharing stopped</Pill>} />
          <Voice text="Checked out. Location sharing has stopped." />
        </div>
      ),
    },
  ],
};

function AlarmScreen({ speaking }: { speaking?: boolean }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center bg-gradient-to-b from-[#1b2b4a] to-[#0b1426] px-4 pb-6 pt-[52px] text-center text-white">
      <p className="text-[44px] font-light leading-none tracking-tight">{speaking ? "9:16" : "9:15"}</p>
      <p className="mt-1 text-[12px] text-white/60">Wednesday, 16 December</p>
      <span className="mt-7 grid size-[84px] place-items-center rounded-full bg-[#f2b705]/20">
        <span className="grid size-[62px] place-items-center rounded-full bg-[#f2b705] text-[#0f1b33]">
          <Bell className="ap-ring size-8" strokeWidth={2.4} />
        </span>
      </span>
      <p className="mt-5 text-[17px] font-bold">You have not checked in</p>
      <p className="mt-1 text-[12.5px] text-white/70">Your shift started at 9:00 AM</p>
      {speaking && (
        <div className="mt-4 flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[11.5px]">
          <Volume2 className="size-4 text-[#f2b705]" />
          <span className="flex h-[12px] items-center gap-[3px]">
            {[0, 1, 2, 3, 4].map((k) => (
              <span key={k} className="ap-wave block h-full w-[3px] rounded-full bg-[#f2b705]" style={{ animationDelay: `${k * 0.12}s` }} />
            ))}
          </span>
          Reminder spoken aloud
        </div>
      )}
      <div className="mt-auto w-full space-y-2">
        <Btn tap={speaking}>Check in now</Btn>
      </div>
    </div>
  );
}

function LeaveList({ status }: { status: "pending" | "approved" }) {
  return (
    <div className="space-y-2.5 p-3 pt-4">
      <p className="px-1 text-[15px] font-bold text-[#0f1b33]">My leaves</p>
      <Card>
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[13.5px] font-bold text-[#0f1b33]">Casual · 19 – 21 Dec</p>
            <p className="mt-0.5 text-[11.5px] text-[#64748b]">3 days · Family function in my village</p>
          </div>
          {status === "pending" ? <Pill tone="amber">Pending</Pill> : <Pill tone="green">Approved</Pill>}
        </div>
        <p className="mt-2.5 border-t border-[#eef1f5] pt-2.5 text-[11.5px] text-[#475569]">{status === "pending" ? "Waiting for your owner's answer" : "Approved by Owner · “Enjoy the function”"}</p>
      </Card>
      <Card className="opacity-70">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[13.5px] font-bold text-[#0f1b33]">Sick · 2 Dec</p>
            <p className="mt-0.5 text-[11.5px] text-[#64748b]">1 day · Fever</p>
          </div>
          <Pill tone="green">Approved</Pill>
        </div>
      </Card>
      <p className="px-1 pt-1 text-[11.5px] text-[#64748b]">Leave left: Casual 5 · Sick 6 · Paid 10</p>
    </div>
  );
}

/* ---------------------------------- the phone --------------------------------- */

export function AppPhone({ feature, lang }: { feature: PhoneFeature; lang: Lang }) {
  const steps = STORIES[feature];
  const ref = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || reduced) return;
    const t = setTimeout(() => setI((n) => (n + 1) % steps.length), STEP_MS);
    return () => clearTimeout(t);
  }, [i, visible, reduced, steps.length]);

  const s = steps[i];
  const dark = feature === "alarm" && i < 2;
  return (
    <div ref={ref} className="mx-auto w-[300px] max-w-full">
      <div className="relative">
        <span className="absolute -right-[3px] top-[120px] h-[56px] w-[3px] rounded-r bg-[#2a3140]" />
        <span className="absolute -right-[3px] top-[190px] h-[34px] w-[3px] rounded-r bg-[#2a3140]" />
        <div className="rounded-[44px] bg-[#0b0f16] p-[8px] shadow-[0_40px_70px_-20px_rgba(15,27,51,.55)] ring-1 ring-black/10">
          <div className="relative h-[600px] overflow-hidden rounded-[36px] bg-[#f4f6f9]">
            {/* status bar */}
            <div className={cn("relative z-20 flex h-[28px] items-center justify-between px-6 text-[11.5px] font-semibold", dark ? "text-white" : "text-[#0f1b33]", dark ? "bg-[#1b2b4a]" : "bg-white")}>
              <span>{s.time}</span>
              <span className="absolute left-1/2 top-[8px] size-[12px] -translate-x-1/2 rounded-full bg-black" />
              <span className="flex items-center gap-1">
                {s.duty && <MapPin className="size-[11px] text-[#1f5faf]" strokeWidth={2.8} />}
                <Signal className="size-[11px]" strokeWidth={2.8} />
                <Wifi className="size-[11px]" strokeWidth={2.8} />
                <BatteryFull className="size-[13px]" strokeWidth={2.4} />
              </span>
            </div>
            <div key={`${feature}-${i}`} className="demo-in absolute inset-x-0 bottom-0 top-[28px]">
              {!dark && <AppBar />}
              <div className={cn(!dark && "relative h-[calc(100%-46px)]")}>{s.screen}</div>
            </div>
            <span className={cn("absolute bottom-[7px] left-1/2 z-20 h-[4px] w-[96px] -translate-x-1/2 rounded-full", dark ? "bg-white/70" : "bg-[#0f1b33]/60")} />
          </div>
        </div>
      </div>

      {/* caption */}
      <div key={`c-${feature}-${i}-${lang}`} className="demo-in mt-5 flex min-h-[52px] items-center gap-2.5 rounded-xl bg-[#0f1b33] px-3.5 py-2.5 text-white shadow-lg">
        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-accent-500 text-xs font-bold text-ink">{i + 1}</span>
        <span className="text-[14px] font-semibold leading-snug">{s.cap[lang]}</span>
      </div>
      <div className="mt-3 flex justify-center gap-1.5">
        {steps.map((_, k) => (
          <button key={k} type="button" aria-label={`${k + 1}. ${steps[k].cap[lang]}`} onClick={() => setI(k)} className="p-1">
            <span className={cn("block h-1.5 rounded-full transition-all duration-500", k === i ? "w-5 bg-accent-500" : "w-1.5 bg-[#cbd5e1]")} />
          </button>
        ))}
      </div>
    </div>
  );
}

/* ------------------------- real ChefoTrack Field screenshots ------------------------- */

type Cap = Record<Lang, string>;
/** Real screenshots of ChefoTrack Field (the Play Store listing, documentation/play-store), used where they exist. */
export const REAL_SCREENS: Partial<Record<PhoneFeature, { src: string; cap: Cap }[]>> = {
  checkin: [
    { src: "/marketing/app/off-duty.webp", cap: { en: "Off duty: nothing is shared until they check in", hi: "ड्यूटी से बाहर: चेक-इन तक कुछ भी शेयर नहीं होता", or: "ଡ୍ୟୁଟି ବାହାରେ: ଚେକ୍-ଇନ୍ ପର୍ଯ୍ୟନ୍ତ କିଛି ସେୟାର୍ ହୁଏ ନାହିଁ" } },
    { src: "/marketing/app/checked-in.webp", cap: { en: "Checked in: time and place saved, hours counting", hi: "चेक-इन: समय और जगह सेव, घंटे गिने जा रहे हैं", or: "ଚେକ୍-ଇନ୍: ସମୟ ଓ ସ୍ଥାନ ସେଭ୍, ଘଣ୍ଟା ଗଣାଯାଉଛି" } },
  ],
  leaves: [
    { src: "/marketing/app/leave-balance.webp", cap: { en: "Leave balance on their phone", hi: "फ़ोन पर छुट्टी का बैलेंस", or: "ଫୋନ୍‌ରେ ଛୁଟି ବାଲାନ୍ସ" } },
    { src: "/marketing/app/apply-leave.webp", cap: { en: "Apply with dates and a reason; you approve", hi: "तारीख और कारण के साथ आवेदन; आप मंज़ूर करें", or: "ତାରିଖ ଓ କାରଣ ସହ ଆବେଦନ; ଆପଣ ମଞ୍ଜୁର କରନ୍ତୁ" } },
  ],
  honest: [
    { src: "/marketing/app/location-notice.webp", cap: { en: "A clear notice before the first check-in", hi: "पहले चेक-इन से पहले साफ़ सूचना", or: "ପ୍ରଥମ ଚେକ୍-ଇନ୍ ଆଗରୁ ସ୍ପଷ୍ଟ ସୂଚନା" } },
    { src: "/marketing/app/off-duty.webp", cap: { en: "Off duty, the location is not shared", hi: "ड्यूटी से बाहर, लोकेशन शेयर नहीं होती", or: "ଡ୍ୟୁଟି ବାହାରେ, ଲୋକେସନ୍ ସେୟାର୍ ହୁଏ ନାହିଁ" } },
  ],
};

export function RealPhone({ feature, lang }: { feature: PhoneFeature; lang: Lang }) {
  const shots = REAL_SCREENS[feature] ?? [];
  const [i, setI] = useState(0);
  useEffect(() => {
    if (shots.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setI((n) => (n + 1) % shots.length), STEP_MS);
    return () => clearTimeout(t);
  }, [i, shots.length]);
  const s = shots[i];
  if (!s) return null;
  return (
    <div className="mx-auto w-[300px] max-w-full">
      <div className="rounded-[44px] bg-[#0b0f16] p-[8px] shadow-[0_40px_70px_-20px_rgba(15,27,51,.55)] ring-1 ring-black/10">
        <div className="relative overflow-hidden rounded-[36px] bg-[#f4f6f9]">
          {shots.map((x, k) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={x.src + k}
              src={x.src}
              alt={x.cap.en}
              width={684}
              height={1520}
              className={cn("block h-auto w-full transition-opacity duration-500", k === i ? "relative opacity-100" : "absolute inset-0 opacity-0")}
            />
          ))}
        </div>
      </div>
      <div key={`c-${feature}-${i}-${lang}`} className="demo-in mt-5 flex min-h-[52px] items-center gap-2.5 rounded-xl bg-[#0f1b33] px-3.5 py-2.5 text-white shadow-lg">
        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-accent-500 text-xs font-bold text-ink">{i + 1}</span>
        <span className="text-[14px] font-semibold leading-snug">{s.cap[lang]}</span>
      </div>
      {shots.length > 1 && (
        <div className="mt-3 flex justify-center gap-1.5">
          {shots.map((x, k) => (
            <button key={k} type="button" aria-label={`${k + 1}. ${x.cap[lang]}`} onClick={() => setI(k)} className="p-1">
              <span className={cn("block h-1.5 rounded-full transition-all duration-500", k === i ? "w-5 bg-accent-500" : "w-1.5 bg-[#cbd5e1]")} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
