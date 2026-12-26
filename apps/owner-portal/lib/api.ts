/* The one HTTP client of the portal.

   - The access token lives only in memory (this module + the auth context). It is never written to
     localStorage or a readable cookie.
   - The refresh token is an HttpOnly cookie (`ct_rt`, path /api/v1/auth) that only the backend reads.
     Every request is sent with `credentials: "include"` so that cookie travels on /auth/refresh.
   - Refresh is single-flight: however many requests fail with 401 at once, one POST /auth/refresh runs,
     and every caller waits on the same promise. Rotation on the server revokes the whole session family
     if an old refresh token is ever replayed, so two parallel refreshes would sign the user out. */

/* By default the API is reached through this app's own origin (see next.config.ts rewrites): Chrome
   blocked the API's old port (5060) outright, and a same-origin API keeps the refresh cookie first-party.
   NEXT_PUBLIC_API_DIRECT=true makes the browser call NEXT_PUBLIC_API_URL directly. */
const DIRECT = process.env.NEXT_PUBLIC_API_DIRECT === "true";
export const API_ORIGIN = DIRECT ? (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5070").replace(/\/+$/, "") : "";
export const API_BASE = `${API_ORIGIN}/api/v1`;

export interface FieldIssue {
  path: string;
  message: string;
}

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;
  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
  /** Zod-style field issues (`VALIDATION`), if any. */
  get fieldIssues(): FieldIssue[] {
    return Array.isArray(this.details) ? (this.details as FieldIssue[]).filter((d) => d && typeof d.path === "string") : [];
  }
}

/* ---------------- token store ---------------- */
let accessToken: string | null = null;
const listeners = new Set<(t: string | null) => void>();

export const getAccessToken = () => accessToken;
export function setAccessToken(t: string | null) {
  accessToken = t;
  listeners.forEach((l) => l(t));
}
export function onAccessToken(fn: (t: string | null) => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** Called when a refresh fails for good — the auth context signs the user out. */
let onSessionLost: (() => void) | null = null;
export const setSessionLostHandler = (fn: (() => void) | null) => {
  onSessionLost = fn;
};

/* ---------------- refresh (single flight) ---------------- */
let refreshing: Promise<string | null> | null = null;

export function refreshAccessToken(): Promise<string | null> {
  if (refreshing) return refreshing;
  refreshing = (async () => {
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      if (!res.ok) {
        setAccessToken(null);
        return null;
      }
      const data = (await res.json()) as { accessToken?: string };
      setAccessToken(data.accessToken ?? null);
      return data.accessToken ?? null;
    } catch {
      // Network failure: keep whatever we had; the caller surfaces the error.
      return null;
    } finally {
      // Let a burst of 401s share this promise, then allow the next refresh.
      setTimeout(() => {
        refreshing = null;
      }, 0);
    }
  })();
  return refreshing;
}

/* ---------------- requests ---------------- */
type Query = Record<string, string | number | boolean | null | undefined>;

export function qs(params?: Query): string {
  if (!params) return "";
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "") continue;
    u.set(k, String(v));
  }
  const s = u.toString();
  return s ? `?${s}` : "";
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  query?: Query;
  /** Do not try to refresh on 401 (used by the auth endpoints themselves). */
  noRefresh?: boolean;
  signal?: AbortSignal;
}

async function raw(path: string, opts: RequestOptions, retried = false): Promise<Response> {
  const headers: Record<string, string> = {};
  const isForm = typeof FormData !== "undefined" && opts.body instanceof FormData;
  if (opts.body !== undefined && !isForm) headers["Content-Type"] = "application/json";
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}${qs(opts.query)}`, {
      method: opts.method ?? "GET",
      credentials: "include",
      headers,
      body: opts.body === undefined ? undefined : isForm ? (opts.body as FormData) : JSON.stringify(opts.body),
      signal: opts.signal,
    });
  } catch (e) {
    if ((e as Error)?.name === "AbortError") throw e;
    throw new ApiError(0, "NETWORK", "Cannot reach ChefoTrack right now. Check your connection and try again.");
  }
  if (res.status === 401 && !opts.noRefresh && !retried) {
    const t = await refreshAccessToken();
    if (t) return raw(path, opts, true);
    onSessionLost?.();
  }
  return res;
}

async function toError(res: Response): Promise<ApiError> {
  let body: { error?: { code?: string; message?: string; details?: unknown } } | null = null;
  try {
    body = await res.json();
  } catch {
    /* not JSON */
  }
  const e = body?.error;
  const fallback =
    res.status === 403
      ? "You do not have permission to do this."
      : res.status === 404
        ? "Not found."
        : res.status >= 500
          ? "Something went wrong on our side. Please try again."
          : `Request failed (${res.status}).`;
  return new ApiError(res.status, e?.code ?? `HTTP_${res.status}`, e?.message ?? fallback, e?.details);
}

export async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const res = await raw(path, opts);
  if (!res.ok) throw await toError(res);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const api = {
  get: <T>(path: string, query?: Query, signal?: AbortSignal) => request<T>(path, { query, signal }),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: "POST", body: body ?? {} }),
  put: <T>(path: string, body?: unknown) => request<T>(path, { method: "PUT", body: body ?? {} }),
  patch: <T>(path: string, body?: unknown) => request<T>(path, { method: "PATCH", body: body ?? {} }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
  upload: <T>(path: string, field: string, file: File, extra?: Record<string, string>) => {
    const fd = new FormData();
    // Text fields first, so the server has them however it reads the stream.
    for (const [k, v] of Object.entries(extra ?? {})) fd.append(k, v);
    fd.append(field, file);
    return request<T>(path, { method: "POST", body: fd });
  },
};

/** Download a file through the API with the bearer token (CSV / Excel / PDF / JSON exports). */
export async function downloadFile(path: string, query: Query | undefined, filename: string): Promise<void> {
  const res = await raw(path, { query });
  if (!res.ok) throw await toError(res);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Fetch a file through the API (with the bearer token) as a blob URL, e.g. a PDF to preview in a frame. Revoke it when done. */
export async function fetchBlobUrl(path: string, query?: Query, opts: { method?: string; body?: unknown } = {}): Promise<string> {
  const res = await raw(path, { query, method: opts.method, body: opts.body });
  if (!res.ok) throw await toError(res);
  return URL.createObjectURL(await res.blob());
}

/** Open a PDF from the API in a new tab. The tab is opened first so pop-up blockers allow it. */
export async function openPdf(path: string, query?: Query): Promise<void> {
  const w = window.open("", "_blank");
  try {
    const url = await fetchBlobUrl(path, { ...query, inline: "1" });
    if (w) w.location.href = url;
    else window.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (e) {
    w?.close();
    throw e;
  }
}

/** A message fit to show a person, from anything thrown. */
export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.status === 403 && (e.code === "FORBIDDEN" || e.code === "MISSING_PERMISSION")) {
      return e.code === "MISSING_PERMISSION" ? `You don't have access to this. ${e.message}` : e.message;
    }
    return e.message;
  }
  if (e instanceof Error) return e.message;
  return "Something went wrong.";
}
