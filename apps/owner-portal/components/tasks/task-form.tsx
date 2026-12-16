"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { DateTime } from "luxon";
import { useQuery } from "@tanstack/react-query";
import { Camera, Info, Loader2, Plus, Trash2, Upload } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApiMutation, useEmployeeOptions } from "@/lib/queries";
import { taskPriority } from "@/lib/labels";
import type { Task, TaskFile, TaskPriority, TaskSettings } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { MultiSelect } from "@/components/ui/multi-select";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { CustomFieldInput, FileChip } from "./task-fields";

export function useTaskForm() {
  return useQuery({ queryKey: ["tasks", "form"], queryFn: () => api.get<{ settings: TaskSettings }>("/tasks/form"), staleTime: 30_000, select: (d) => d.settings });
}

const MAX_FILES = 10;

/** Create a task (one per chosen employee) or edit one that is not yet submitted. */
export function TaskFormDialog({
  open,
  onOpenChange,
  task,
  presetEmployeeId,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  task?: Task | null;
  presetEmployeeId?: string;
  onSaved?: (id: string) => void;
}) {
  const { fmt } = useAuth();
  const form = useTaskForm();
  const emps = useEmployeeOptions(open);
  const editing = !!task;
  const s = form.data;

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assignees, setAssignees] = useState<string[]>([]);
  const [day, setDay] = useState("");
  const [time, setTime] = useState("18:00");
  const [priority, setPriority] = useState<TaskPriority>("normal");
  const [points, setPoints] = useState<string[]>([]);
  const [files, setFiles] = useState<TaskFile[]>([]);
  const [uploading, setUploading] = useState(0);
  const [details, setDetails] = useState<Record<string, unknown>>({});
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Fill the form each time it opens.
  useEffect(() => {
    if (!open) return;
    setError(null);
    if (task) {
      setTitle(task.title);
      setDescription(task.description);
      setAssignees([task.assigneeId._id]);
      setDay(task.deadline ? DateTime.fromISO(task.deadline).setZone(fmt.tz).toISODate()! : "");
      setTime(task.deadline ? fmt.hhmm(task.deadline) : "18:00");
      setPriority(task.priority);
      setPoints(task.keyPoints.length ? task.keyPoints : []);
      setFiles(task.attachments);
      setDetails(Object.fromEntries(task.details.map((a) => [a.key, a.value])));
    } else {
      setTitle("");
      setDescription("");
      setAssignees(presetEmployeeId ? [presetEmployeeId] : []);
      setDay(fmt.today());
      setTime("18:00");
      setPriority("normal");
      setPoints([]);
      setFiles([]);
      setDetails({});
    }
  }, [open, task, presetEmployeeId, fmt]);

  const options = useMemo(
    () =>
      (emps.data ?? [])
        .filter((e) => e.status === "active" || e.status === "invited")
        .map((e) => ({ value: e._id, label: e.name, hint: [e.code, typeof e.designationId === "object" && e.designationId ? (e.designationId as { name: string }).name : null].filter(Boolean).join(" · ") })),
    [emps.data],
  );

  async function addFiles(list: FileList | null) {
    if (!list?.length) return;
    const room = MAX_FILES - files.length;
    const pick = Array.from(list).slice(0, room);
    if (list.length > room) toast.error(`A task can have at most ${MAX_FILES} files.`);
    setUploading((n) => n + pick.length);
    for (const f of pick) {
      try {
        const r = await api.upload<{ file: TaskFile }>("/tasks/files", "file", f);
        setFiles((cur) => [...cur, r.file]);
      } catch (e) {
        toast.error(`${f.name}: ${errorMessage(e)}`);
      } finally {
        setUploading((n) => n - 1);
      }
    }
    if (fileRef.current) fileRef.current.value = "";
  }

  const deadlineIso = day ? fmt.instant(day, time || "18:00") : null;
  const save = useApiMutation(
    () => {
      const body = {
        title: title.trim(),
        description: description.trim(),
        assigneeIds: assignees,
        deadline: deadlineIso,
        priority,
        keyPoints: points.map((p) => p.trim()).filter(Boolean),
        attachments: files,
        details: Object.fromEntries(Object.entries(details).filter(([, v]) => v !== "" && v !== undefined)),
      };
      return editing ? api.patch<{ task: Task }>(`/tasks/${task!._id}`, body) : api.post<{ task: Task; tasks: Task[] }>("/tasks", body);
    },
    {
      success: (d) => {
        const n = (d as { tasks?: Task[] }).tasks?.length ?? 1;
        return editing ? "Task updated. The employee was told." : n > 1 ? `${n} tasks created and sent to the employees.` : "Task created and sent to the employee.";
      },
      invalidate: [["tasks"]],
      onSuccess: (d) => {
        onOpenChange(false);
        onSaved?.((d as { task: Task }).task._id);
      },
      onError: (e) => {
        setError(errorMessage(e));
        return true;
      },
    },
  );

  const missing =
    title.trim().length < 3
      ? "Give the task a name."
      : !assignees.length
        ? "Choose who should do it."
        : s?.requireDeadline && !day
          ? "Set a deadline."
          : (s?.createFields ?? []).find((f) => f.required && (details[f.key] === undefined || details[f.key] === ""))
            ? "Fill in the required fields."
            : null;

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !save.isPending && onOpenChange(o)}
      size="lg"
      title={editing ? `Edit ${task!.ref}` : "Assign a task"}
      description={editing ? "The employee is told about the change." : "The employee gets it in ChefoTrack Field with a notification."}
      footer={
        <>
          {missing && <span className="mr-auto self-center text-xs text-muted">{missing}</span>}
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={save.isPending}>
            Cancel
          </Button>
          <Button onClick={() => save.mutate(undefined as never)} disabled={!!missing || !!uploading || save.isPending} loading={save.isPending}>
            {editing ? "Save changes" : assignees.length > 1 ? `Create ${assignees.length} tasks` : "Create task"}
          </Button>
        </>
      }
    >
      {!s ? (
        <div className="space-y-3">
          <Skeleton className="h-10" />
          <Skeleton className="h-24" />
          <Skeleton className="h-10" />
        </div>
      ) : (
        <div className="space-y-4">
          <Field label="Task name" htmlFor="t-title" required>
            <Input id="t-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={140} placeholder="e.g. Photograph the shelf display at Patia store" autoFocus />
          </Field>
          <Field label="Description" htmlFor="t-desc" hint="What should be done, where, and anything the employee should know.">
            <Textarea id="t-desc" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={8000} />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Assign to" htmlFor="t-who" required hint={editing ? undefined : "Pick more than one to give each person their own copy."}>
              {editing ? (
                <Select id="t-who" value={assignees[0] ?? ""} onChange={(e) => setAssignees([e.target.value])}>
                  {options.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                      {o.hint ? ` (${o.hint})` : ""}
                    </option>
                  ))}
                </Select>
              ) : (
                <MultiSelect id="t-who" options={options} value={assignees} onChange={setAssignees} placeholder={emps.isLoading ? "Loading employees…" : "Choose employees"} emptyText="No active employees" />
              )}
            </Field>
            <Field label="Deadline" htmlFor="t-day" required={s.requireDeadline} hint={`Company time (${fmt.tz}).`}>
              <div className="flex gap-2">
                <Input id="t-day" type="date" value={day} min={fmt.today()} onChange={(e) => setDay(e.target.value)} className="min-w-0 flex-1" />
                <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} aria-label="Deadline time" className="w-32" disabled={!day} />
                {!s.requireDeadline && day && (
                  <Button variant="ghost" size="sm" onClick={() => setDay("")} className="self-center">
                    Clear
                  </Button>
                )}
              </div>
            </Field>
          </div>

          {s.usePriority && (
            <Field label="Priority">
              <div className="flex flex-wrap gap-2">
                {(["low", "normal", "high", "urgent"] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriority(p)}
                    aria-pressed={priority === p}
                    className={cn(
                      "rounded-full border px-3 py-1 text-sm transition-colors",
                      priority === p
                        ? p === "urgent"
                          ? "border-danger-500 bg-danger-50 font-medium text-danger-600"
                          : p === "high"
                            ? "border-amber-400 bg-amber-50 font-medium text-amber-800"
                            : "border-brand-500 bg-brand-50 font-medium text-brand-700"
                        : "border-line text-muted hover:bg-surface",
                    )}
                  >
                    {taskPriority[p].label}
                  </button>
                ))}
              </div>
            </Field>
          )}

          {s.allowKeyPoints && (
            <Field label="Key points" hint="Optional checklist the employee sees as bullet points.">
              <div className="space-y-2">
                {points.map((p, i) => (
                  <div key={i} className="flex gap-2">
                    <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-brand-500" />
                    <Input value={p} onChange={(e) => setPoints(points.map((x, j) => (j === i ? e.target.value : x)))} maxLength={300} placeholder={`Point ${i + 1}`} />
                    <Button variant="ghost" size="icon" aria-label="Remove point" onClick={() => setPoints(points.filter((_, j) => j !== i))}>
                      <Trash2 />
                    </Button>
                  </div>
                ))}
                {points.length < 30 && (
                  <Button variant="outline" size="sm" onClick={() => setPoints([...points, ""])}>
                    <Plus /> Add a point
                  </Button>
                )}
              </div>
            </Field>
          )}

          {s.createFields.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              {s.createFields.map((f) => (
                <div key={f.key} className={f.type === "textarea" ? "sm:col-span-2" : undefined}>
                  <CustomFieldInput def={f} value={details[f.key]} onChange={(v) => setDetails((d) => ({ ...d, [f.key]: v }))} />
                </div>
              ))}
            </div>
          )}

          {s.allowAttachments && (
            <Field label="Documents & photos" hint="Optional. PDF, Word, Excel, PowerPoint, text or photos, up to 15 MB each.">
              <div className="space-y-2">
                {files.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {files.map((f, i) => (
                      <FileChip key={f.url} file={f} onRemove={() => setFiles(files.filter((_, j) => j !== i))} />
                    ))}
                  </div>
                )}
                <input ref={fileRef} type="file" multiple className="hidden" onChange={(e) => addFiles(e.target.files)} accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv" />
                <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()} disabled={files.length >= MAX_FILES}>
                  {uploading ? <Loader2 className="animate-spin" /> : <Upload />}
                  {uploading ? `Uploading ${uploading}…` : "Upload files"}
                </Button>
              </div>
            </Field>
          )}

          <div className="flex gap-3 rounded-xl border border-brand-100 bg-brand-50/60 px-3.5 py-3 text-sm">
            <Camera className="mt-0.5 size-4 shrink-0 text-brand-600" />
            <div className="text-ink">
              <p className="font-medium">To finish, the employee submits proof</p>
              <p className="mt-0.5 text-muted">
                {s.proofPhotosMin === s.proofPhotosMax ? `${s.proofPhotosMax}` : `${s.proofPhotosMin}–${s.proofPhotosMax}`} photo{s.proofPhotosMax === 1 ? "" : "s"}
                {s.cameraOnly ? " taken with the phone camera (no gallery)" : ""}
                {s.proofNote === "required" ? ", a note" : s.proofNote === "optional" ? ", an optional note" : ""}
                {s.submitFields.length ? `, and ${s.submitFields.length} more field${s.submitFields.length === 1 ? "" : "s"}` : ""}.{" "}
                {s.requireApproval ? "You approve it or send it back." : "Submitting completes the task."}{" "}
                <Link href="/settings?tab=tasks" className="text-brand-600 hover:underline">
                  Change in Settings
                </Link>
              </p>
            </div>
          </div>

          {error && (
            <p className="flex gap-2 rounded-lg bg-danger-50 px-3 py-2 text-sm text-danger-600" role="alert">
              <Info className="mt-0.5 size-4 shrink-0" /> {error}
            </p>
          )}
        </div>
      )}
    </Dialog>
  );
}
