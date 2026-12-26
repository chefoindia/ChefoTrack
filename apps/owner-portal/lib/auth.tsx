"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { Permission, Role } from "@chefotrack/shared-types";
import { api, getAccessToken, refreshAccessToken, request, setAccessToken, setSessionLostHandler } from "./api";
import { makeFormatter, type Formatter } from "./format";
import type { AuthResponse, MeResponse } from "./types";

type Status = "loading" | "authenticated" | "unauthenticated";

interface AuthValue {
  status: Status;
  me: MeResponse | null;
  role: Role | null;
  permissions: Set<Permission>;
  can: (...perms: Permission[]) => boolean;
  isRole: (...roles: Role[]) => boolean;
  fmt: Formatter;
  login: (identifier: string, password: string) => Promise<MeResponse>;
  register: (body: Record<string, unknown>) => Promise<{ me: MeResponse; devVerificationLink?: string; devVerificationCode?: string }>;
  logout: () => Promise<void>;
  reloadMe: () => Promise<MeResponse | null>;
}

const AuthContext = createContext<AuthValue | null>(null);

/* The first refresh on page load is shared at module level: React Strict Mode mounts effects twice
   in development, and two refreshes with the same cookie would look like token reuse to the server
   (which then revokes the whole session family). */
let boot: Promise<MeResponse | null> | null = null;
function bootstrap(): Promise<MeResponse | null> {
  if (!boot) {
    boot = (async () => {
      const token = getAccessToken() ?? (await refreshAccessToken());
      if (!token) return null;
      try {
        return await api.get<MeResponse>("/auth/me");
      } catch {
        setAccessToken(null);
        return null;
      }
    })();
  }
  return boot;
}

export function homeFor(role: Role | null | undefined): string {
  if (role === "super_admin") return "/admin";
  // Accountants and managers work in Quotation & Billing; the attendance dashboard is not theirs.
  if (role === "accountant" || role === "manager") return "/business";
  return "/dashboard";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [status, setStatus] = useState<Status>("loading");
  const [me, setMe] = useState<MeResponse | null>(null);

  useEffect(() => {
    let alive = true;
    bootstrap().then((m) => {
      if (!alive) return;
      setMe(m);
      setStatus(m ? "authenticated" : "unauthenticated");
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    setSessionLostHandler(() => {
      setAccessToken(null);
      setMe(null);
      setStatus("unauthenticated");
    });
    return () => setSessionLostHandler(null);
  }, []);

  const reloadMe = useCallback(async () => {
    try {
      const m = await api.get<MeResponse>("/auth/me");
      setMe(m);
      setStatus("authenticated");
      return m;
    } catch {
      return null;
    }
  }, []);

  const login = useCallback(
    async (identifier: string, password: string) => {
      const res = await request<AuthResponse>("/auth/login", { method: "POST", body: { identifier, password, platform: "web" }, noRefresh: true });
      setAccessToken(res.accessToken);
      const m = await api.get<MeResponse>("/auth/me");
      qc.clear();
      boot = Promise.resolve(m);
      setMe(m);
      setStatus("authenticated");
      return m;
    },
    [qc],
  );

  const register = useCallback(
    async (body: Record<string, unknown>) => {
      const res = await request<AuthResponse>("/auth/company/register", { method: "POST", body, noRefresh: true });
      setAccessToken(res.accessToken);
      const m = await api.get<MeResponse>("/auth/me");
      qc.clear();
      boot = Promise.resolve(m);
      setMe(m);
      setStatus("authenticated");
      return { me: m, devVerificationLink: res.devVerificationLink, devVerificationCode: res.devVerificationCode };
    },
    [qc],
  );

  const logout = useCallback(async () => {
    try {
      await request("/auth/logout", { method: "POST", body: {}, noRefresh: true });
    } catch {
      /* signing out locally is enough */
    }
    setAccessToken(null);
    boot = null;
    qc.clear();
    setMe(null);
    setStatus("unauthenticated");
  }, [qc]);

  const value = useMemo<AuthValue>(() => {
    const permissions = new Set<Permission>(me?.permissions ?? []);
    const role = (me?.user.role ?? null) as Role | null;
    return {
      status,
      me,
      role,
      permissions,
      can: (...perms) => perms.every((p) => permissions.has(p)),
      isRole: (...roles) => !!role && roles.includes(role),
      fmt: makeFormatter(me?.company?.timezone ?? "Asia/Kolkata"),
      login,
      register,
      logout,
      reloadMe,
    };
  }, [status, me, login, register, logout, reloadMe]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const v = useContext(AuthContext);
  if (!v) throw new Error("useAuth must be used inside <AuthProvider>");
  return v;
}

/** Formatter bound to the company time zone. */
export const useFmt = () => useAuth().fmt;
