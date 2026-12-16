import type { AppNotification } from "./types";

/** Where a notification leads, from its type and data. */
export function notificationHref(n: AppNotification): string | null {
  const d = (n.data ?? {}) as Record<string, string | undefined>;
  if (n.type.startsWith("task")) return d.taskId ? `/tasks?id=${d.taskId}` : "/tasks";
  if (n.type.startsWith("leave")) return "/leaves";
  if (n.type.startsWith("correction")) return "/attendance?tab=corrections";
  if (n.type.startsWith("tracking") || n.type === "zone_exit" || n.type === "zone_enter" || n.type === "auto_checkout" || n.type === "late" || n.type === "check_in" || n.type === "check_out") return d.employeeId ? `/live?employee=${d.employeeId}` : "/live";
  if (d.employeeId) return `/employees/${d.employeeId}`;
  return null;
}

