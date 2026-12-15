"use client";

import type { ReactNode } from "react";
import { Lock } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApiMutation } from "@/lib/queries";
import type { SettingsResponse } from "@/lib/types";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function Section({ title, description, children, footer, actions }: { title: ReactNode; description?: ReactNode; children: ReactNode; footer?: ReactNode; actions?: ReactNode }) {
  return (
    <Card>
      <CardHeader title={title} description={description} actions={actions} />
      <CardBody>{children}</CardBody>
      {footer && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-3">{footer}</div>}
    </Card>
  );
}

export function ReadOnlyNote() {
  const { can } = useAuth();
  if (can("settings.manage")) return null;
  return (
    <p className="mb-4 flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-xs text-muted">
      <Lock className="size-3.5" /> You can view these settings. Changing them needs the “Change company settings” permission.
    </p>
  );
}

export function SaveBar({ dirty, saving, onReset, label = "Save changes" }: { dirty: boolean; saving: boolean; onReset: () => void; label?: string }) {
  const { can } = useAuth();
  if (!can("settings.manage")) return null;
  return (
    <>
      {dirty && <span className="mr-auto text-xs text-muted">Unsaved changes</span>}
      <Button variant="ghost" onClick={onReset} disabled={!dirty || saving}>
        Discard
      </Button>
      <Button type="submit" loading={saving} disabled={!dirty}>
        {label}
      </Button>
    </>
  );
}

/** PATCH /settings/<section> and refresh the settings cache. */
export function useSaveSection(section: string, success = "Settings saved") {
  const qc = useQueryClient();
  return useApiMutation((body: unknown) => api.patch<{ settings: SettingsResponse["settings"] }>(`/settings/${section}`, body), {
    success,
    onSuccess: (r) => {
      qc.setQueryData<SettingsResponse>(["settings"], (old) => (old ? { ...old, settings: r.settings } : old));
      qc.invalidateQueries({ queryKey: ["settings"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

/** A labelled number input row with a unit, for rule forms. */
export function NumberRow({
  id,
  label,
  hint,
  unit,
  error,
  input,
}: {
  id: string;
  label: string;
  hint?: string;
  unit?: string;
  error?: string;
  input: ReactNode;
}) {
  return (
    <div className="grid gap-2 py-3 sm:grid-cols-[minmax(0,1fr)_180px] sm:items-center">
      <label htmlFor={id} className="min-w-0">
        <span className="block text-sm font-medium text-ink">{label}</span>
        {hint && <span className="mt-0.5 block text-xs text-muted">{hint}</span>}
        {error && (
          <span role="alert" className="mt-0.5 block text-xs text-danger-600">
            {error}
          </span>
        )}
      </label>
      <div className="flex items-center gap-2">
        {input}
        {unit && <span className="w-12 shrink-0 text-xs text-muted">{unit}</span>}
      </div>
    </div>
  );
}
