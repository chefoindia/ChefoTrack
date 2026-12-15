import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import type { Tone } from "@/lib/labels";

const tones: Record<Tone, string> = {
  neutral: "bg-slate-100 text-slate-700 ring-slate-200",
  brand: "bg-brand-50 text-brand-700 ring-brand-100",
  info: "bg-sky-50 text-sky-700 ring-sky-100",
  success: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  warning: "bg-amber-50 text-amber-800 ring-amber-200",
  danger: "bg-danger-50 text-danger-600 ring-danger-100",
  accent: "bg-accent-50 text-amber-800 ring-accent-100",
};

export function Badge({ tone = "neutral", dot, className, children, ...props }: HTMLAttributes<HTMLSpanElement> & { tone?: Tone; dot?: boolean }) {
  return (
    <span
      className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset", tones[tone], className)}
      {...props}
    >
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden />}
      {children}
    </span>
  );
}

/** Badge from a label map entry, with a fallback for unknown keys. */
export function StatusBadge({ map, value, dot }: { map: Record<string, { label: string; tone: Tone }>; value?: string | null; dot?: boolean }) {
  if (!value) return <span className="text-muted">—</span>;
  const m = map[value] ?? { label: value.replace(/_/g, " "), tone: "neutral" as Tone };
  return (
    <Badge tone={m.tone} dot={dot}>
      {m.label}
    </Badge>
  );
}
