"use client";

import { useAuth } from "@/lib/auth";
import type { AuditEntry } from "@/lib/types";
import { Sheet } from "@/components/ui/dialog";

function Json({ label, value }: { label: string; value: unknown }) {
  if (value == null || (typeof value === "object" && !Object.keys(value as object).length)) return null;
  return (
    <div>
      <p className="mb-1 text-xs font-medium text-muted">{label}</p>
      <pre className="max-h-72 overflow-auto rounded-lg bg-surface p-3 text-[11px] leading-relaxed text-ink">{JSON.stringify(value, null, 2)}</pre>
    </div>
  );
}

export function AuditDetail({ entry, onClose }: { entry: (AuditEntry & { companyId?: unknown }) | null; onClose: () => void }) {
  const { fmt } = useAuth();
  return (
    <Sheet open={!!entry} onOpenChange={(o) => !o && onClose()} title={entry?.action ?? ""} description={entry ? `${fmt.dateTime(entry.createdAt)} · ${entry.actorName ?? "System"}` : undefined}>
      {entry && (
        <div className="space-y-4 p-5 text-sm">
          <dl className="grid grid-cols-2 gap-3">
            <div>
              <dt className="text-xs text-muted">Record</dt>
              <dd>{entry.entity}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Record id</dt>
              <dd className="break-all font-mono text-xs">{entry.entityId ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">IP</dt>
              <dd>{entry.ip ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Role</dt>
              <dd>{entry.actorRole ?? "—"}</dd>
            </div>
          </dl>
          <Json label="Before" value={entry.before} />
          <Json label="After" value={entry.after} />
          <Json label="Details" value={entry.meta} />
        </div>
      )}
    </Sheet>
  );
}
