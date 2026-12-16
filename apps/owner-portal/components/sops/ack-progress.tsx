import { cn } from "@/lib/utils";

/** "12 / 30" with a thin bar; "Not required" when the SOP does not ask for acknowledgement. */
export function AckProgress({ sop, className }: { sop: { requireAck: boolean; ackCount: number; audienceCount: number }; className?: string }) {
  if (!sop.requireAck) return <span className={cn("text-xs text-muted", className)}>Not required</span>;
  const total = Math.max(0, sop.audienceCount ?? 0);
  const done = Math.min(total, Math.max(0, sop.ackCount ?? 0));
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <span className={cn("flex min-w-32 items-center gap-2", className)}>
      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} aria-label="Acknowledged">
        <span className={cn("block h-full rounded-full", pct === 100 ? "bg-emerald-500" : "bg-brand-500")} style={{ width: `${pct}%` }} />
      </span>
      <span className="whitespace-nowrap text-xs tabular-nums text-muted">
        <b className="font-semibold text-ink">{done}</b> / {total}
      </span>
    </span>
  );
}
