"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { AlertTriangle, Bell, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Kind = "success" | "error" | "info" | "notification";
interface ToastItem {
  id: number;
  kind: Kind;
  title: ReactNode;
  description?: ReactNode;
}

let items: ToastItem[] = [];
let seq = 0;
const subs = new Set<() => void>();
const emit = () => subs.forEach((s) => s());

function push(kind: Kind, title: ReactNode, description?: ReactNode, ms = 4500) {
  const id = ++seq;
  items = [...items.slice(-4), { id, kind, title, description }];
  emit();
  setTimeout(() => dismiss(id), ms);
  return id;
}
function dismiss(id: number) {
  items = items.filter((t) => t.id !== id);
  emit();
}

export const toast = {
  success: (title: ReactNode, description?: ReactNode) => push("success", title, description),
  error: (title: ReactNode, description?: ReactNode) => push("error", title, description, 7000),
  info: (title: ReactNode, description?: ReactNode) => push("info", title, description),
  notification: (title: ReactNode, description?: ReactNode) => push("notification", title, description, 6000),
  dismiss,
};

const icons = {
  success: <CheckCircle2 className="size-5 text-emerald-600" />,
  error: <AlertTriangle className="size-5 text-danger-500" />,
  info: <Info className="size-5 text-brand-500" />,
  notification: <Bell className="size-5 text-accent-600" />,
};

export function Toaster() {
  const list = useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => {
        subs.delete(cb);
      };
    },
    () => items,
    () => items,
  );
  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-[2000] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2">
      {list.map((t) => (
        <div
          key={t.id}
          role={t.kind === "error" ? "alert" : "status"}
          className={cn("pointer-events-auto flex items-start gap-3 rounded-xl border bg-white p-3.5 shadow-lg", t.kind === "error" ? "border-danger-100" : "border-line")}
        >
          <span className="mt-0.5">{icons[t.kind]}</span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-ink">{t.title}</p>
            {t.description && <p className="mt-0.5 text-xs text-muted">{t.description}</p>}
          </div>
          <button type="button" onClick={() => dismiss(t.id)} className="rounded p-0.5 text-muted hover:text-ink" aria-label="Dismiss">
            <X className="size-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
