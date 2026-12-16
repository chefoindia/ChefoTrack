"use client";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Camera, Plus, Trash2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import type { SettingsResponse, TaskFieldDef, TaskFieldType, TaskSettings } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Switch, SwitchRow } from "@/components/ui/switch";
import { NumberRow, ReadOnlyNote, SaveBar, Section, useSaveSection } from "./common";

export const TASK_DEFAULTS: TaskSettings = {
  requireDeadline: true,
  usePriority: true,
  allowKeyPoints: true,
  allowAttachments: true,
  createFields: [],
  proofPhotosMin: 1,
  proofPhotosMax: 5,
  cameraOnly: true,
  proofNote: "optional",
  submitFields: [],
  requireApproval: true,
  allowLateSubmission: true,
  reminderMinutes: 60,
};

const TYPES: { value: TaskFieldType; label: string }[] = [
  { value: "text", label: "Short text" },
  { value: "textarea", label: "Long text" },
  { value: "number", label: "Number" },
  { value: "date", label: "Date" },
  { value: "select", label: "Choice list" },
  { value: "yes_no", label: "Yes / No" },
];

const CREATE_PRESETS: Omit<TaskFieldDef, "key">[] = [
  { label: "Customer name", type: "text", required: false, options: [], hint: "" },
  { label: "Site address", type: "textarea", required: false, options: [], hint: "" },
  { label: "Customer phone", type: "text", required: false, options: [], hint: "" },
  { label: "Task type", type: "select", required: false, options: ["Visit", "Delivery", "Installation", "Collection"], hint: "" },
];
const SUBMIT_PRESETS: Omit<TaskFieldDef, "key">[] = [
  { label: "Amount collected (₹)", type: "number", required: false, options: [], hint: "" },
  { label: "Customer was available", type: "yes_no", required: false, options: [], hint: "" },
  { label: "Outcome", type: "select", required: false, options: ["Done", "Partly done", "Could not do"], hint: "" },
  { label: "Meter reading", type: "number", required: false, options: [], hint: "" },
];

/** Settings → Tasks: how tasks work in this company. Every input here changes the owner's form and the employee's submit screen. */
export function TaskSettingsSection({ data }: { data: SettingsResponse }) {
  const { can } = useAuth();
  const ro = !can("settings.manage");
  const qc = useQueryClient();
  const save = useSaveSection("tasks", "Task settings saved — new tasks use them");
  const src = { ...TASK_DEFAULTS, ...(data.settings.tasks ?? {}) } as TaskSettings;
  const [v, setV] = useState<TaskSettings>(src);
  useEffect(() => setV(src), [data.settings.tasks]); // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = JSON.stringify(v) !== JSON.stringify(src);
  const set = <K extends keyof TaskSettings>(k: K, val: TaskSettings[K]) => setV((x) => ({ ...x, [k]: val }));
  const tasksOff = data.settings.features?.tasks !== true; // opt-in

  const badFields = [...v.createFields, ...v.submitFields].some((f) => !f.label.trim() || (f.type === "select" && f.options.filter(Boolean).length < 2));
  const badPhotos = v.proofPhotosMin > v.proofPhotosMax || v.proofPhotosMax < 1;
  const problem = badPhotos ? "The minimum number of photos cannot be more than the maximum." : badFields ? "Every field needs a label, and a choice list needs at least two options." : null;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (problem) return;
        const clean = (l: TaskFieldDef[]) => l.map((f) => ({ ...f, label: f.label.trim(), options: f.type === "select" ? f.options.map((o) => o.trim()).filter(Boolean) : [] }));
        save.mutate({ ...v, createFields: clean(v.createFields), submitFields: clean(v.submitFields) }, { onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks", "form"] }) });
      }}
    >
      <ReadOnlyNote />
      {tasksOff && <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">Tasks are turned off under Settings → Features. These settings apply once you turn them on.</p>}
      <div className="space-y-6">
        <Section title="Assigning a task" description="What the task form asks for. Name, description and who does it are always there.">
          <fieldset disabled={ro} className="divide-y divide-line">
            <SwitchRow id="tk-deadline" label="Deadline is required" hint="Off: a deadline is optional." checked={v.requireDeadline} onCheckedChange={(c) => set("requireDeadline", c)} disabled={ro} />
            <SwitchRow id="tk-priority" label="Priority" hint="Low, normal, high or urgent. Urgent tasks stand out on the employee's phone." checked={v.usePriority} onCheckedChange={(c) => set("usePriority", c)} disabled={ro} />
            <SwitchRow id="tk-points" label="Key points" hint="A short checklist the employee sees as bullet points." checked={v.allowKeyPoints} onCheckedChange={(c) => set("allowKeyPoints", c)} disabled={ro} />
            <SwitchRow id="tk-files" label="Documents and photos" hint="Attach files to a task (PDF, Word, Excel, photos…)." checked={v.allowAttachments} onCheckedChange={(c) => set("allowAttachments", c)} disabled={ro} />
            <NumberRow
              id="tk-remind"
              label="Deadline reminder"
              hint="The employee's phone gets a reminder this long before the deadline. 0 turns it off."
              unit="min"
              input={<Input id="tk-remind" type="number" min={0} max={1440} value={v.reminderMinutes} onChange={(e) => set("reminderMinutes", Math.max(0, Math.min(1440, Number(e.target.value) || 0)))} />}
            />
          </fieldset>
          <h4 className="mb-1 mt-5 text-sm font-semibold text-ink">Your own fields on the task form</h4>
          <p className="mb-3 text-xs text-muted">Add the details your business needs when giving a task. They show on the task for the employee.</p>
          <FieldBuilder list={v.createFields} onChange={(l) => set("createFields", l)} presets={CREATE_PRESETS} ro={ro} />
        </Section>

        <Section title="Submitting proof" description="What the employee hands in to finish a task. Changes apply to tasks created after you save.">
          <fieldset disabled={ro} className="divide-y divide-line">
            <NumberRow
              id="tk-min"
              label="Photos needed, at least"
              hint="0 lets the employee submit without photos."
              input={<Input id="tk-min" type="number" min={0} max={10} value={v.proofPhotosMin} onChange={(e) => set("proofPhotosMin", Math.max(0, Math.min(10, Number(e.target.value) || 0)))} />}
            />
            <NumberRow
              id="tk-max"
              label="Photos allowed, at most"
              error={badPhotos ? "Must be at least the minimum." : undefined}
              input={<Input id="tk-max" type="number" min={1} max={10} value={v.proofPhotosMax} onChange={(e) => set("proofPhotosMax", Math.max(1, Math.min(10, Number(e.target.value) || 1)))} />}
            />
            <SwitchRow
              id="tk-camera"
              label="Camera only"
              hint="Photos must be taken with the phone camera inside the app, after the task was given. The gallery and files are not offered, so old or downloaded photos cannot be sent. Recommended."
              checked={v.cameraOnly}
              onCheckedChange={(c) => set("cameraOnly", c)}
              disabled={ro}
            />
            <div className="grid gap-2 py-3 sm:grid-cols-[minmax(0,1fr)_180px] sm:items-center">
              <label htmlFor="tk-note" className="min-w-0">
                <span className="block text-sm font-medium text-ink">Written note</span>
                <span className="mt-0.5 block text-xs text-muted">A few words from the employee about the work.</span>
              </label>
              <Select id="tk-note" value={v.proofNote} onChange={(e) => set("proofNote", e.target.value as TaskSettings["proofNote"])}>
                <option value="optional">Optional</option>
                <option value="required">Required</option>
                <option value="off">Not asked</option>
              </Select>
            </div>
            <SwitchRow id="tk-late" label="Allow submitting after the deadline" hint="Late submissions are marked “After deadline”. Off: the employee must ask you to extend it." checked={v.allowLateSubmission} onCheckedChange={(c) => set("allowLateSubmission", c)} disabled={ro} />
          </fieldset>
          <h4 className="mb-1 mt-5 text-sm font-semibold text-ink">Your own fields when submitting</h4>
          <p className="mb-3 text-xs text-muted">Ask the employee for more than photos, for example an amount collected or a reading.</p>
          <FieldBuilder list={v.submitFields} onChange={(l) => set("submitFields", l)} presets={SUBMIT_PRESETS} ro={ro} />
        </Section>

        <Section
          title="Review"
          footer={
            <>
              {problem && <span className="mr-auto text-xs text-danger-600">{problem}</span>}
              <SaveBar dirty={dirty} saving={save.isPending} onReset={() => setV(src)} />
            </>
          }
        >
          <fieldset disabled={ro}>
            <SwitchRow
              id="tk-approve"
              label="I approve submitted tasks"
              hint="A submitted task waits for you (or an admin or the supervisor) to approve it or send it back with a note. Off: submitting completes the task."
              checked={v.requireApproval}
              onCheckedChange={(c) => set("requireApproval", c)}
              disabled={ro}
            />
          </fieldset>
          <div className="mt-4 flex gap-3 rounded-xl border border-line bg-surface px-4 py-3 text-sm">
            <Camera className="mt-0.5 size-4 shrink-0 text-brand-600" />
            <p className="text-muted">
              <span className="font-medium text-ink">The employee will submit: </span>
              {v.proofPhotosMax === 0 || (v.proofPhotosMin === 0 && v.proofPhotosMax === 0)
                ? "no photos"
                : `${v.proofPhotosMin === v.proofPhotosMax ? v.proofPhotosMax : `${v.proofPhotosMin}–${v.proofPhotosMax}`} photo${v.proofPhotosMax === 1 ? "" : "s"}${v.cameraOnly ? " from the camera" : ""}`}
              {v.proofNote === "required" ? ", a note" : v.proofNote === "optional" ? ", an optional note" : ""}
              {v.submitFields.length ? `, ${v.submitFields.map((f) => f.label || "a field").join(", ")}` : ""}.{" "}
              {v.requireApproval ? "Then you review it." : "That completes the task."}
            </p>
          </div>
        </Section>
      </div>
    </form>
  );
}

function FieldBuilder({ list, onChange, presets, ro }: { list: TaskFieldDef[]; onChange: (l: TaskFieldDef[]) => void; presets: Omit<TaskFieldDef, "key">[]; ro: boolean }) {
  const upd = (i: number, p: Partial<TaskFieldDef>) => onChange(list.map((f, j) => (j === i ? { ...f, ...p } : f)));
  const move = (i: number, d: -1 | 1) => {
    const l = [...list];
    [l[i], l[i + d]] = [l[i + d], l[i]];
    onChange(l);
  };
  const add = (p?: Omit<TaskFieldDef, "key">) => onChange([...list, { key: "", label: "", type: "text", required: false, options: [], hint: "", ...p }]);
  const unused = presets.filter((p) => !list.some((f) => f.label.toLowerCase() === p.label.toLowerCase()));
  return (
    <div className="space-y-3">
      {list.length === 0 && <p className="rounded-lg border border-dashed border-line px-3 py-4 text-center text-sm text-muted">No extra fields yet.</p>}
      {list.map((f, i) => (
        <div key={i} className="rounded-xl border border-line p-3">
          <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_150px_auto]">
            <Input value={f.label} onChange={(e) => upd(i, { label: e.target.value })} placeholder="Field label, e.g. Customer name" maxLength={60} disabled={ro} aria-label="Field label" />
            <Select value={f.type} onChange={(e) => upd(i, { type: e.target.value as TaskFieldType })} disabled={ro} aria-label="Field type">
              {TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </Select>
            <div className="flex items-center gap-1">
              <label className="mr-1 flex items-center gap-1.5 text-xs text-muted">
                <Switch checked={f.required} onCheckedChange={(c) => upd(i, { required: c })} disabled={ro} aria-label="Required" /> Required
              </label>
              <Button type="button" variant="ghost" size="icon-sm" aria-label="Move up" onClick={() => move(i, -1)} disabled={ro || i === 0}>
                <ArrowUp />
              </Button>
              <Button type="button" variant="ghost" size="icon-sm" aria-label="Move down" onClick={() => move(i, 1)} disabled={ro || i === list.length - 1}>
                <ArrowDown />
              </Button>
              <Button type="button" variant="ghost" size="icon-sm" aria-label="Remove field" onClick={() => onChange(list.filter((_, j) => j !== i))} disabled={ro}>
                <Trash2 className="text-danger-500" />
              </Button>
            </div>
          </div>
          {f.type === "select" && (
            <Input
              className="mt-2"
              value={f.options.join(", ")}
              onChange={(e) => upd(i, { options: e.target.value.split(",").map((o) => o.trimStart()) })}
              placeholder="Options, separated by commas: Done, Partly done, Could not do"
              disabled={ro}
              aria-label="Options"
            />
          )}
          <Input className="mt-2" value={f.hint} onChange={(e) => upd(i, { hint: e.target.value })} placeholder="Help text (optional)" maxLength={120} disabled={ro} aria-label="Help text" />
        </div>
      ))}
      {!ro && list.length < 20 && (
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => add()}>
            <Plus /> Add field
          </Button>
          {unused.slice(0, 4).map((p) => (
            <button key={p.label} type="button" onClick={() => add(p)} className="rounded-full border border-dashed border-line px-2.5 py-1 text-xs text-muted hover:border-brand-300 hover:text-brand-700">
              + {p.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
