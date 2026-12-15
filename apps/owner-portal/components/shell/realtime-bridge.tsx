"use client";

import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { SOCKET_EVENTS, type LiveEmployee } from "@chefotrack/shared-types";
import { useAuth } from "@/lib/auth";
import { useSocketEvent, useSocketEvents } from "@/lib/socket";
import type { AppNotification, LiveResponse } from "@/lib/types";
import { toast } from "@/components/ui/toast";

/* Turns server pushes into cache updates, once for the whole app:
   - locations / tracking state patch the live-map cache in place (no refetch per point);
   - attendance-changing events refresh the dashboard, register and live list (debounced);
   - new notifications raise a toast and refresh the bell. */
const ATTENDANCE_EVENTS = [
  SOCKET_EVENTS.checkedIn,
  SOCKET_EVENTS.checkedOut,
  SOCKET_EVENTS.breakStart,
  SOCKET_EVENTS.breakEnd,
  SOCKET_EVENTS.zoneEnter,
  SOCKET_EVENTS.zoneExit,
  SOCKET_EVENTS.attendanceUpdated,
] as const;

export function RealtimeBridge() {
  const qc = useQueryClient();
  const { role } = useAuth();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef(new Set<string>());

  const refreshSoon = (...keys: string[]) => {
    keys.forEach((k) => pending.current.add(k));
    if (timer.current) return;
    timer.current = setTimeout(() => {
      const ks = [...pending.current];
      pending.current.clear();
      timer.current = null;
      ks.forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
    }, 1200);
  };
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const patchLive = (row: LiveEmployee) => {
    let found = false;
    qc.setQueryData<LiveResponse>(["live"], (old) => {
      if (!old) return old;
      const items = old.items.map((i) => {
        if (i.employeeId !== row.employeeId) return i;
        found = true;
        return row;
      });
      return { ...old, items };
    });
    if (!found) refreshSoon("live");
  };

  useSocketEvent<LiveEmployee>(SOCKET_EVENTS.location, (row) => {
    patchLive(row);
    refreshSoon("dashboard");
  });
  useSocketEvent<{ view?: LiveEmployee; name: string; state: string; reason?: string }>(SOCKET_EVENTS.trackingStatus, (p) => {
    if (p.view) patchLive(p.view);
    refreshSoon("dashboard");
  });
  useSocketEvents(ATTENDANCE_EVENTS, () => refreshSoon("live", "dashboard", "attendance", "breaks", "geofence"));
  useSocketEvent<AppNotification>(SOCKET_EVENTS.notificationNew, (n) => {
    qc.setQueryData<{ unread: number }>(["notifications", "unread-count"], (old) => ({ unread: (old?.unread ?? 0) + 1 }));
    qc.invalidateQueries({ queryKey: ["notifications"] });
    if (role !== "super_admin") toast.notification(n.title, n.body);
    if (n.type === "leave_request") refreshSoon("leaves", "dashboard");
    if (n.type === "correction_request") refreshSoon("corrections", "dashboard");
  });
  return null;
}
