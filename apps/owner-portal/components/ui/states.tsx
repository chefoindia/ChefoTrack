"use client";

import type { ReactNode } from "react";
import { AlertTriangle, Inbox, Loader2, Lock, RotateCw } from "lucide-react";
import { ApiError, errorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Button } from "./button";

export function EmptyState({ icon, title, description, action, className }: { icon?: ReactNode; title: ReactNode; description?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-12 text-center", className)}>
      <div className="mb-3 flex size-11 items-center justify-center rounded-xl bg-brand-50 text-brand-500 [&_svg]:size-5">{icon ?? <Inbox />}</div>
      <p className="text-sm font-semibold text-ink">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry, className }: { error: unknown; onRetry?: () => void; className?: string }) {
  const forbidden = error instanceof ApiError && error.status === 403;
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-12 text-center", className)} role="alert">
      <div className={cn("mb-3 flex size-11 items-center justify-center rounded-xl", forbidden ? "bg-amber-50 text-amber-700" : "bg-danger-50 text-danger-500")}>
        {forbidden ? <Lock className="size-5" /> : <AlertTriangle className="size-5" />}
      </div>
      <p className="text-sm font-semibold text-ink">{forbidden ? "You don't have access to this" : "Couldn't load this"}</p>
      <p className="mt-1 max-w-md text-sm text-muted">
        {forbidden ? `${errorMessage(error)} Ask your company owner if you need it.` : errorMessage(error)}
      </p>
      {onRetry && !forbidden && (
        <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
          <RotateCw /> Try again
        </Button>
      )}
    </div>
  );
}

export function Spinner({ className, label = "Loading" }: { className?: string; label?: string }) {
  return (
    <span role="status" aria-label={label} className={cn("inline-flex", className)}>
      <Loader2 className="size-5 animate-spin text-brand-500" />
    </span>
  );
}

export function FullPageSpinner() {
  return (
    <div className="flex min-h-dvh items-center justify-center">
      <Spinner />
    </div>
  );
}
