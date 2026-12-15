import { CheckCircle2, MapPin, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/brand";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <aside className="relative hidden overflow-hidden bg-brand-800 p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-brand-500/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 size-96 rounded-full bg-accent-500/20 blur-3xl" />
        <Logo invert subtitle="by ChefoTech" />
        <div className="relative max-w-md">
          <h2 className="text-3xl font-semibold leading-tight tracking-tight">Know who is at work, where it matters — and nothing more.</h2>
          <ul className="mt-8 space-y-4 text-sm text-white/85">
            <li className="flex gap-3">
              <MapPin className="mt-0.5 size-5 shrink-0 text-accent-400" /> Geofenced check-in with the server&apos;s clock, not the phone&apos;s.
            </li>
            <li className="flex gap-3">
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-accent-400" /> Live locations that say how fresh they are — never a stale dot passed off as live.
            </li>
            <li className="flex gap-3">
              <ShieldCheck className="mt-0.5 size-5 shrink-0 text-accent-400" /> Tracking only during working time, with your team&apos;s consent.
            </li>
          </ul>
        </div>
        <p className="relative text-xs text-white/60">© {new Date().getFullYear()} ChefoTech · Bhubaneswar, Odisha</p>
      </aside>
      <main className="flex flex-col px-5 py-8 sm:px-10">
        <div className="lg:hidden">
          <Logo subtitle="by ChefoTech" />
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </main>
    </div>
  );
}
