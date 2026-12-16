import { Types } from "mongoose";
import { Employee, Task, type TaskDoc } from "../../models";
import { notifyStaff, notifyUser } from "../../services/notify";
import { pushToEmployees } from "../../services/push";
import { badRequest } from "../../utils/errors";
import { logger } from "../../config/logger";

export type FieldDef = { key: string; label: string; type: string; required?: boolean; options?: string[]; hint?: string };
export type Answer = { key: string; label: string; type: string; value: unknown };

export const taskNo = (n: number) => `T-${String(n).padStart(4, "0")}`;

/** "16 Dec, 5:30 pm" in the company's time zone. */
export function whenLabel(at: Date, tz: string) {
  return new Intl.DateTimeFormat("en-IN", { timeZone: tz, day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(at);
}

/** Checks answers against the owner's field definitions; returns them labelled, in field order. */
export function checkAnswers(defs: FieldDef[], raw: Record<string, unknown> | undefined, who: "form" | "submission"): Answer[] {
  const out: Answer[] = [];
  for (const d of defs) {
    let v = raw?.[d.key];
    if (typeof v === "string") v = v.trim();
    const empty = v === undefined || v === null || v === "";
    if (empty) {
      if (d.required) throw badRequest(`${d.label} is required${who === "submission" ? " to submit" : ""}.`, undefined, "FIELD_REQUIRED");
      continue;
    }
    switch (d.type) {
      case "number": {
        const n = typeof v === "number" ? v : Number(v);
        if (!Number.isFinite(n)) throw badRequest(`${d.label} must be a number.`);
        v = n;
        break;
      }
      case "yes_no":
        if (typeof v === "string") v = v === "true" || v === "yes";
        if (typeof v !== "boolean") throw badRequest(`${d.label} must be yes or no.`);
        break;
      case "date":
        if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) throw badRequest(`${d.label} must be a date.`);
        break;
      case "select":
        if (typeof v !== "string" || !(d.options ?? []).includes(v)) throw badRequest(`Choose one of the options for ${d.label}.`);
        break;
      default:
        if (typeof v !== "string") v = String(v);
        if ((v as string).length > (d.type === "textarea" ? 4000 : 300)) throw badRequest(`${d.label} is too long.`);
    }
    out.push({ key: d.key, label: d.label, type: d.type, value: v });
  }
  return out;
}

export function isOverdue(t: { status: string; deadline?: Date | null }, now = new Date()) {
  return !!t.deadline && (t.status === "open" || t.status === "rework") && t.deadline < now;
}

/** Next running number for the company. A unique index backs it; the caller retries on a clash. */
export async function nextNumber(companyId: Types.ObjectId) {
  const last = await Task.findOne({ companyId }, { number: 1 }).sort({ number: -1 }).lean();
  return (last?.number ?? 0) + 1;
}

/** Tell the employee, in the app's alert list and as a phone notification. Never throws. */
export async function tellEmployee(task: TaskDoc | { companyId: unknown; assigneeId: unknown; _id: unknown }, type: string, title: string, body: string) {
  try {
    const e = await Employee.findById(task.assigneeId, { userId: 1 }).lean();
    const data = { taskId: String(task._id) };
    if (e?.userId) await notifyUser(task.companyId as Types.ObjectId, e.userId as Types.ObjectId, type, title, body, data);
    await pushToEmployees([task.assigneeId as Types.ObjectId], title, body, { type, ...data, title, body });
  } catch (err) {
    logger.warn(`task notification (${type}) failed: ${(err as Error).message}`);
  }
}

/** Tell the owner and admins (and the employee's supervisors) per the company's notification rule. */
export async function tellStaff(task: TaskDoc, rule: "taskSubmitted" | "taskOverdue", type: string, title: string, body: string) {
  const e = await Employee.findById(task.assigneeId).lean();
  await notifyStaff({ companyId: task.companyId as Types.ObjectId, rule, type, title, body, employee: (e as never) ?? null, data: { taskId: String(task._id) } });
}

/**
 * Every few minutes: remind employees shortly before a deadline, and tell them and the
 * owner once when a task goes overdue. Each is sent once per deadline (editing the deadline resets it).
 */
export async function taskDeadlineSweep(): Promise<number> {
  const { loadSettings } = await import("../settings/settings.service");
  const now = new Date();
  let n = 0;
  const pending = await Task.find({ status: { $in: ["open", "rework"] }, deadline: { $ne: null }, $or: [{ reminderSentAt: null }, { overdueNotifiedAt: null }] }).limit(500);
  for (const t of pending) {
    const { settings, tz } = await loadSettings(t.companyId as Types.ObjectId);
    const f = (settings as unknown as { features?: { tasks?: boolean }; tasks?: { reminderMinutes?: number } });
    if (f.features?.tasks !== true) continue; // Tasks are opt-in
    const deadline = t.deadline as Date;
    const before = f.tasks?.reminderMinutes ?? 60;
    if (deadline <= now) {
      if (!t.overdueNotifiedAt) {
        t.overdueNotifiedAt = now as never;
        t.reminderSentAt = (t.reminderSentAt ?? now) as never;
        await t.save();
        await tellEmployee(t, "task.overdue", `Overdue: ${t.title}`, `It was due ${whenLabel(deadline, tz)}. Submit it as soon as you can.`);
        const e = await Employee.findById(t.assigneeId, { name: 1 }).lean();
        await tellStaff(t, "taskOverdue", "task.overdue", `${taskNo(t.number)} is overdue`, `${e?.name ?? "The employee"} has not submitted “${t.title}”, due ${whenLabel(deadline, tz)}.`);
        n++;
      }
    } else if (!t.reminderSentAt && before > 0 && deadline.getTime() - now.getTime() <= before * 60_000) {
      t.reminderSentAt = now as never;
      await t.save();
      const mins = Math.max(1, Math.round((deadline.getTime() - now.getTime()) / 60_000));
      const left = mins >= 120 ? `${Math.round(mins / 60)} hours` : mins >= 60 ? "1 hour" : `${mins} minutes`;
      await tellEmployee(t, "task.reminder", `Due in ${left}: ${t.title}`, `Submit your proof before ${whenLabel(deadline, tz)}.`);
      n++;
    }
  }
  return n;
}
