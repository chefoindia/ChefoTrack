"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Send, Save } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { applyServerErrors, useSettings } from "@/lib/queries";
import type { Sop, SopInput } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/input";
import { MultiSelect } from "@/components/ui/multi-select";
import { SwitchRow } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { FormAlert } from "@/components/auth-ui";

export const SOP_BODY_MAX = 20_000;

const schema = z
  .object({
    title: z.string().trim().min(3, "At least 3 characters").max(160, "At most 160 characters"),
    category: z.string().trim().max(60, "At most 60 characters"),
    body: z.string().max(SOP_BODY_MAX, `At most ${SOP_BODY_MAX.toLocaleString("en-IN")} characters`),
    audienceAll: z.boolean(),
    departmentIds: z.array(z.string()),
    requireAck: z.boolean(),
  })
  .refine((d) => d.audienceAll || d.departmentIds.length > 0, { message: "Pick at least one department, or address all employees", path: ["departmentIds"] });
type Values = z.infer<typeof schema>;

export function useSopCategories() {
  return useQuery({
    queryKey: ["sops", "categories"],
    queryFn: () => api.get<{ items: string[] }>("/sops/categories"),
    staleTime: 60_000,
    select: (d) => d.items,
  });
}

/* The SOP editor — create (sop = null) or edit. Publishing from here creates/saves first, then publishes. */
export function SopEditor({ sop, onSaved, onCancel }: { sop: Sop | null; onSaved: (s: Sop) => void; onCancel?: () => void }) {
  const settings = useSettings();
  const categories = useSopCategories();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"draft" | "publish" | null>(null);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: sop?.title ?? "",
      category: sop?.category ?? "",
      body: sop?.body ?? "",
      audienceAll: sop?.audience.all ?? true,
      departmentIds: sop?.audience.departmentIds ?? [],
      requireAck: sop?.requireAck ?? true,
    },
  });
  const { register, control, watch, formState: { errors } } = form;
  const body = watch("body");
  const audienceAll = watch("audienceAll");
  const status = sop?.status ?? "draft";
  const published = status === "published";
  const depts = (settings.data?.departments ?? []).map((d) => ({ value: d._id, label: d.name }));

  const save = (publish: boolean) =>
    form.handleSubmit(async (v) => {
      setError(null);
      if (publish && !v.body.trim() && !sop?.attachments.length) {
        form.setError("body", { type: "manual", message: "Write the procedure (or attach a file) before publishing." });
        return;
      }
      setBusy(publish ? "publish" : "draft");
      const payload: SopInput = {
        title: v.title,
        category: v.category || undefined,
        body: v.body,
        audience: { all: v.audienceAll, departmentIds: v.audienceAll ? [] : v.departmentIds },
        requireAck: v.requireAck,
      };
      try {
        let saved: Sop;
        if (!sop) {
          saved = (await api.post<{ sop: Sop }>("/sops", { ...payload, publish })).sop;
        } else {
          saved = (await api.patch<{ sop: Sop }>(`/sops/${sop._id}`, payload)).sop;
          if (publish && saved.status !== "published") saved = (await api.post<{ sop: Sop }>(`/sops/${sop._id}/publish`)).sop;
        }
        toast.success(
          publish && !published ? "SOP published" : sop ? "Changes saved" : "Draft saved",
          publish && !published ? "Employees it is addressed to were notified." : undefined,
        );
        onSaved(saved);
      } catch (e) {
        if (!applyServerErrors(e, form.setError, ["title", "category", "body", "requireAck"])) setError(errorMessage(e));
      } finally {
        setBusy(null);
      }
    })();

  const len = body.length;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save(published);
      }}
      noValidate
    >
      <Card>
        <CardBody className="space-y-5">
          {published && (
            <FormAlert tone="warning">
              This SOP is published. Changing its title or text makes it a new version (v{(sop?.version ?? 1) + 1}), and everyone it is addressed to will be
              asked to acknowledge it again.
            </FormAlert>
          )}
          {error && <FormAlert>{error}</FormAlert>}
          <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_16rem]">
            <Field label="Title" htmlFor="sop-title" required error={errors.title?.message}>
              <Input id="sop-title" maxLength={160} autoFocus={!sop} placeholder="e.g. Handling customer cash" aria-invalid={!!errors.title} {...register("title")} />
            </Field>
            <Field label="Category" htmlFor="sop-category" error={errors.category?.message} hint='Empty means "General".'>
              <Input id="sop-category" list="sop-categories" maxLength={60} placeholder="Safety, HR policy…" autoComplete="off" {...register("category")} />
              <datalist id="sop-categories">
                {(categories.data ?? []).map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </Field>
          </div>
          <Field
            label="Procedure"
            htmlFor="sop-body"
            required
            error={errors.body?.message}
            hint="Plain text. Line breaks are kept as you type them."
          >
            <Textarea
              id="sop-body"
              rows={16}
              maxLength={SOP_BODY_MAX}
              className="min-h-72 resize-y font-sans leading-relaxed"
              placeholder={"1. …\n2. …\n3. …"}
              aria-invalid={!!errors.body}
              {...register("body")}
            />
            <p className={cn("-mt-0.5 text-right text-xs tabular-nums", len > SOP_BODY_MAX * 0.95 ? "text-danger-600" : "text-muted")}>
              {len.toLocaleString("en-IN")} / {SOP_BODY_MAX.toLocaleString("en-IN")}
            </p>
          </Field>

          <div className="rounded-xl border border-line px-4 py-2">
            <Controller
              control={control}
              name="audienceAll"
              render={({ field }) => (
                <SwitchRow id="sop-all" label="All employees" hint="Address this SOP to everyone in the company." checked={field.value} onCheckedChange={field.onChange} />
              )}
            />
            {!audienceAll && (
              <Field label="Departments" htmlFor="sop-depts" className="pb-3 pt-1" error={errors.departmentIds?.message}>
                <Controller
                  control={control}
                  name="departmentIds"
                  render={({ field }) => (
                    <MultiSelect
                      id="sop-depts"
                      options={depts}
                      value={field.value}
                      onChange={field.onChange}
                      placeholder={settings.isLoading ? "Loading departments…" : "Choose departments"}
                      emptyText="No departments yet — add them in Settings."
                    />
                  )}
                />
              </Field>
            )}
            <div className="border-t border-line">
              <Controller
                control={control}
                name="requireAck"
                render={({ field }) => (
                  <SwitchRow
                    id="sop-ack"
                    label="Employees must acknowledge"
                    hint='They tap "I have read this" in the app, and you see who has.'
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
            </div>
          </div>
        </CardBody>
        <div className="flex flex-col-reverse gap-2 border-t border-line px-5 py-3 sm:flex-row sm:justify-end">
          {onCancel && (
            <Button variant="ghost" onClick={onCancel} disabled={!!busy}>
              Cancel
            </Button>
          )}
          {published ? (
            <Button type="submit" loading={busy === "publish"}>
              <Save /> Save changes
            </Button>
          ) : (
            <>
              <Button variant="outline" onClick={() => void save(false)} loading={busy === "draft"} disabled={!!busy}>
                <Save /> Save draft
              </Button>
              <Button onClick={() => void save(true)} loading={busy === "publish"} disabled={!!busy}>
                <Send /> {sop ? "Save & publish" : "Publish"}
              </Button>
            </>
          )}
        </div>
      </Card>
    </form>
  );
}
