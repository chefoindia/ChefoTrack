import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const tones = {
  brand: "bg-brand-50 text-brand-600",
  success: "bg-emerald-50 text-emerald-600",
  warning: "bg-amber-50 text-amber-600",
  danger: "bg-danger-50 text-danger-500",
  accent: "bg-accent-50 text-accent-600",
  neutral: "bg-slate-100 text-slate-600",
  info: "bg-sky-50 text-sky-600",
};

export function StatCard({
  label,
  value,
  icon,
  tone = "brand",
  hint,
  href,
  loading,
}: {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  tone?: keyof typeof tones;
  hint?: ReactNode;
  href?: string;
  loading?: boolean;
}) {
  const body = (
    <div className={cn("group flex h-full items-start gap-3 rounded-xl border border-line bg-white p-4 shadow-xs transition-colors", href && "hover:border-brand-200 hover:bg-brand-50/30")}>
      {icon && <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg [&_svg]:size-[18px]", tones[tone])}>{icon}</span>}
      <div className="min-w-0">
        <p className="text-xs font-medium leading-tight text-muted">{label}</p>
        {loading ? (
          <span className="mt-1.5 block h-6 w-12 animate-pulse rounded bg-slate-200/70" />
        ) : (
          <p className="mt-0.5 text-2xl font-semibold tabular-nums tracking-tight text-ink">{value}</p>
        )}
        {hint && <p className="mt-0.5 truncate text-xs text-muted">{hint}</p>}
      </div>
    </div>
  );
  return href ? (
    <Link href={href} className="block rounded-xl">
      {body}
    </Link>
  ) : (
    body
  );
}
