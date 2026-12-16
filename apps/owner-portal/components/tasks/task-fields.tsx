"use client";

import { Paperclip, FileText, X } from "lucide-react";
import type { TaskAnswer, TaskFieldDef, TaskFile } from "@/lib/types";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";

/** One owner-defined input, rendered by type. Used by the task form. */
export function CustomFieldInput({ def, value, onChange }: { def: TaskFieldDef; value: unknown; onChange: (v: unknown) => void }) {
  const id = `cf-${def.key}`;
  const v = value as string | number | boolean | undefined;
  let control: React.ReactNode;
  switch (def.type) {
    case "textarea":
      control = <Textarea id={id} rows={3} value={(v as string) ?? ""} onChange={(e) => onChange(e.target.value)} />;
      break;
    case "number":
      control = <Input id={id} type="number" value={v === undefined || v === "" ? "" : String(v)} onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))} />;
      break;
    case "date":
      control = <Input id={id} type="date" value={(v as string) ?? ""} onChange={(e) => onChange(e.target.value)} />;
      break;
    case "select":
      control = (
        <Select id={id} value={(v as string) ?? ""} onChange={(e) => onChange(e.target.value)}>
          <option value="">Choose…</option>
          {def.options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </Select>
      );
      break;
    case "yes_no":
      control = (
        <div className="flex items-center gap-2 py-1.5">
          <Switch id={id} checked={v === true} onCheckedChange={(c) => onChange(c)} />
          <span className="text-sm text-muted">{v === true ? "Yes" : "No"}</span>
        </div>
      );
      break;
    default:
      control = <Input id={id} value={(v as string) ?? ""} onChange={(e) => onChange(e.target.value)} />;
  }
  return (
    <Field label={def.label} htmlFor={id} required={def.required} hint={def.hint || undefined}>
      {control}
    </Field>
  );
}

/** "Yes", "12", "3 Jan 2027" … for an answer on a detail screen. */
export function answerText(a: TaskAnswer) {
  if (a.type === "yes_no") return a.value ? "Yes" : "No";
  return String(a.value);
}

export function fileSize(n: number) {
  if (!n) return "";
  return n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export const isImage = (f: { mime?: string; url: string }) => (f.mime ?? "").startsWith("image/") || /\.(png|jpe?g|webp|gif)$/i.test(f.url);

/** A task file as a chip (thumbnail for photos), opening in a new tab. */
export function FileChip({ file, onRemove }: { file: TaskFile; onRemove?: () => void }) {
  return (
    <span className="group inline-flex max-w-full items-center gap-2 rounded-lg border border-line bg-white py-1 pl-1 pr-2 text-sm">
      {isImage(file) ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={file.url} alt="" className="size-8 rounded object-cover" />
      ) : (
        <span className="grid size-8 place-items-center rounded bg-brand-50 text-brand-600">
          <FileText className="size-4" />
        </span>
      )}
      <a href={file.url} target="_blank" rel="noreferrer" className="min-w-0 truncate text-ink hover:underline">
        {file.name}
      </a>
      {file.size ? <span className="shrink-0 text-xs text-muted">{fileSize(file.size)}</span> : null}
      {onRemove && (
        <button type="button" onClick={onRemove} className="rounded p-0.5 text-muted hover:bg-surface hover:text-danger-600" aria-label={`Remove ${file.name}`}>
          <X className="size-3.5" />
        </button>
      )}
    </span>
  );
}

export const AttachIcon = Paperclip;
