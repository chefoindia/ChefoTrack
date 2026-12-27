"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { HelpLink } from "./help-link";
import { Bell, CheckCheck, ChevronDown, KeyRound, LogOut, Menu, Settings, X } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useFeatureOn } from "@/lib/queries";
import { useSocket } from "@/lib/socket";
import { roleLabel, notificationType } from "@/lib/labels";
import type { AppNotification, Paged } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/brand";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip } from "@/components/ui/tooltip";
import { toast } from "@/components/ui/toast";
import type { NavItem } from "./nav";
import { RealtimeBridge } from "./realtime-bridge";
import { VerifyEmailDialog } from "@/components/verify-email-code";

function useVisibleNav(items: NavItem[]) {
  const { can, isRole } = useAuth();
  // A page whose feature is switched off is not shown: owners see only what they use.
  const featureOn = useFeatureOn();
  return items.filter((i) => (!i.perm || can(i.perm)) && (!i.anyPerm || i.anyPerm.some((p) => can(p))) && (!i.roles || isRole(...i.roles)) && (!i.feature || featureOn(i.feature)));
}

function isActive(pathname: string, href: string) {
  if (href === "/admin" || href === "/dashboard" || href === "/business") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

const NAV_OPEN_KEY = "ct.nav.open";

function NavList({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  const sections = [...new Set(items.map((i) => i.section ?? ""))];
  // Only the first section (Overview) is open at first; the rest fold away. What the user opens is remembered.
  const [open, setOpen] = useState<Record<string, boolean>>({});
  useEffect(() => {
    try {
      // Company always starts folded on a fresh load (it opens by itself on its own pages); the rest is remembered.
      const saved = JSON.parse(localStorage.getItem(NAV_OPEN_KEY) ?? "{}") as Record<string, boolean>;
      for (const k of Object.keys(saved)) if (k === "Company" || k.startsWith("Company:")) delete saved[k];
      setOpen(saved);
    } catch {}
  }, []);
  const toggle = (s: string, now: boolean) =>
    setOpen((o) => {
      const n = { ...o, [s]: !now };
      try {
        localStorage.setItem(NAV_OPEN_KEY, JSON.stringify(n));
      } catch {}
      return n;
    });
  return (
    <nav aria-label="Main" className="flex flex-col gap-2">
      {sections.map((s, idx) => {
        const list = items.filter((i) => (i.section ?? "") === s);
        const hasActive = list.some((i) => isActive(pathname, i.href));
        const fixed = idx === 0 || !s;
        const isOpen = fixed || (open[s] ?? hasActive);
        const id = `nav-sec-${idx}`;
        const extra = list.filter((i) => i.more);
        const showMore = open[`${s}:more`] ?? extra.some((i) => isActive(pathname, i.href));
        const shown = showMore ? list : list.filter((i) => !i.more);
        return (
          <div key={s}>
            {s &&
              (fixed ? (
                <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted/80">{s}</p>
              ) : (
                <button
                  type="button"
                  onClick={() => toggle(s, isOpen)}
                  aria-expanded={isOpen}
                  aria-controls={id}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted/80 hover:bg-surface hover:text-ink"
                >
                  <span className="flex items-center gap-1.5">
                    {s}
                    {!isOpen && hasActive && <span className="size-1.5 rounded-full bg-brand-500" aria-label="current page is here" />}
                  </span>
                  <ChevronDown className={cn("size-4 transition-transform", isOpen ? "rotate-180" : "")} />
                </button>
              ))}
            {isOpen && (
              <ul id={id} className="space-y-0.5">
                {shown.map((i) => {
                  const active = isActive(pathname, i.href);
                  return (
                    <li key={i.href}>
                      <Link
                        href={i.href}
                        onClick={onNavigate}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                          active ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-surface hover:text-ink",
                        )}
                      >
                        <i.icon className={cn("size-4 shrink-0", active ? "text-brand-500" : "text-muted")} />
                        {i.label}
                      </Link>
                    </li>
                  );
                })}
                {extra.length > 0 && (
                  <li>
                    <button
                      type="button"
                      onClick={() => toggle(`${s}:more`, showMore)}
                      aria-expanded={showMore}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-brand-600 hover:bg-surface hover:text-brand-700"
                    >
                      <ChevronDown className={cn("size-4 shrink-0 transition-transform", showMore && "rotate-180")} />
                      {showMore ? "See less" : `See more (${extra.length})`}
                    </button>
                  </li>
                )}
              </ul>
            )}
          </div>
        );
      })}
    </nav>
  );
}

function CompanyBlock() {
  const { me, role } = useAuth();
  const c = me?.company;
  if (role === "super_admin") {
    return (
      <div className="rounded-xl border border-line bg-surface/60 px-3 py-2.5">
        <p className="text-xs font-medium text-muted">Signed in as</p>
        <p className="text-sm font-semibold text-ink">ChefoTech platform admin</p>
      </div>
    );
  }
  if (!c) return null;
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-line bg-surface/60 p-2.5">
      {c.logoUrl ? (
        <span className="relative size-9 shrink-0 overflow-hidden rounded-lg bg-white ring-1 ring-line">
          <Image src={c.logoUrl} alt="" fill sizes="36px" className="object-contain" />
        </span>
      ) : (
        <Avatar name={c.name} size={36} className="rounded-lg" />
      )}
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-ink">{c.name}</p>
        <p className="truncate text-xs text-muted">
          Code <span className="font-mono font-medium text-ink">{c.code}</span>
        </p>
      </div>
    </div>
  );
}

function SocketIndicator() {
  const { status } = useSocket();
  const meta = {
    connected: { label: "Live", text: "Real-time updates are on.", dot: "bg-emerald-500", ping: true },
    connecting: { label: "Connecting", text: "Connecting to real-time updates…", dot: "bg-amber-500", ping: false },
    disconnected: { label: "Offline", text: "Real-time updates are paused. Data refreshes when the connection returns.", dot: "bg-slate-400", ping: false },
  }[status];
  return (
    <Tooltip content={meta.text}>
      <span className="hidden items-center gap-2 rounded-full border border-line bg-white px-2.5 py-1 text-xs font-medium text-muted sm:inline-flex" aria-live="polite">
        <span className="relative flex size-2">
          {meta.ping && <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />}
          <span className={cn("relative inline-flex size-2 rounded-full", meta.dot)} />
        </span>
        {meta.label}
      </span>
    </Tooltip>
  );
}

function NotificationBell() {
  const { fmt } = useAuth();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const count = useQuery({
    queryKey: ["notifications", "unread-count"],
    queryFn: () => api.get<{ unread: number }>("/notifications/unread-count"),
    refetchInterval: 120_000,
  });
  const recent = useQuery({
    queryKey: ["notifications", "recent"],
    queryFn: () => api.get<Paged<AppNotification> & { unread: number }>("/notifications", { limit: 8 }),
    enabled: open,
  });
  const readAll = useMutation({
    mutationFn: () => api.post("/notifications/read-all"),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
    onError: (e) => toast.error(errorMessage(e)),
  });
  const readOne = useMutation({
    mutationFn: (id: string) => api.post(`/notifications/${id}/read`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });
  const unread = count.data?.unread ?? 0;
  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"} className="relative">
          <Bell className="size-5" />
          {unread > 0 && (
            <span className="absolute right-1 top-1 flex min-w-4 items-center justify-center rounded-full bg-danger-500 px-1 text-[10px] font-semibold leading-4 text-white">
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-[min(24rem,calc(100vw-1.5rem))] p-0">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <p className="text-sm font-semibold">Notifications</p>
          <Button variant="ghost" size="sm" onClick={() => readAll.mutate()} disabled={!unread} loading={readAll.isPending}>
            <CheckCheck /> Mark all read
          </Button>
        </div>
        <div className="max-h-96 overflow-y-auto">
          {recent.isLoading && <p className="px-4 py-6 text-center text-sm text-muted">Loading…</p>}
          {recent.isError && <p className="px-4 py-6 text-center text-sm text-danger-600">{errorMessage(recent.error)}</p>}
          {recent.data && recent.data.items.length === 0 && <p className="px-4 py-8 text-center text-sm text-muted">You're all caught up.</p>}
          {recent.data?.items.map((n) => (
            <DropdownMenuItem
              key={n._id}
              className="items-start rounded-none border-b border-line px-4 py-3 last:border-0"
              onSelect={() => {
                if (!n.readAt) readOne.mutate(n._id);
              }}
            >
              <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.readAt ? "bg-transparent" : "bg-brand-500")} aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate text-sm font-medium text-ink">{n.title}</span>
                </span>
                {n.body && <span className="mt-0.5 line-clamp-2 block text-xs text-muted">{n.body}</span>}
                <span className="mt-1 flex items-center gap-2 text-[11px] text-muted">
                  {notificationType[n.type] && <Badge tone={notificationType[n.type].tone}>{notificationType[n.type].label}</Badge>}
                  {fmt.ago(n.createdAt)}
                </span>
              </span>
            </DropdownMenuItem>
          ))}
        </div>
        <div className="border-t border-line p-2">
          <Button asChild variant="ghost" size="sm" className="w-full">
            <Link href="/notifications" onClick={() => setOpen(false)}>
              View all notifications
            </Link>
          </Button>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function UserMenu() {
  const { me, logout, role } = useAuth();
  const router = useRouter();
  if (!me) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className="flex items-center gap-2 rounded-lg p-1 pr-2 hover:bg-surface" aria-label="Account menu">
          <Avatar name={me.user.name} size={30} />
          <span className="hidden text-left leading-tight md:block">
            <span className="block max-w-36 truncate text-sm font-medium text-ink">{me.user.name}</span>
            <span className="block text-[11px] text-muted">{roleLabel[me.user.role]}</span>
          </span>
          <ChevronDown className="hidden size-4 text-muted md:block" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-60">
        <DropdownMenuLabel>
          <span className="block truncate text-sm font-medium text-ink">{me.user.name}</span>
          <span className="block truncate text-xs font-normal">{me.user.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {role !== "super_admin" && (
          <>
            <DropdownMenuItem onSelect={() => router.push("/settings?tab=account")}>
              <KeyRound /> Account & security
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => router.push("/settings")}>
              <Settings /> Company settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuItem
          danger
          onSelect={async () => {
            await logout();
            router.replace("/login");
          }}
        >
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function VerifyBanner() {
  const { me } = useAuth();
  const [dismissed, setDismissed] = useState(false);
  const [open, setOpen] = useState(false);
  const staff = !!me && ["company_owner", "company_admin", "supervisor", "accountant", "manager"].includes(me.user.role);
  const show = staff && !!me?.user.email && !me?.user.emailVerifiedAt && !dismissed;
  return (
    <>
      {show && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-accent-100 bg-accent-50 px-4 py-2 text-sm text-amber-900 sm:px-6">
          <span className="min-w-0 break-words">
            Please verify <b>{me!.user.email}</b> to keep your account secure.
          </span>
          <Button variant="link" size="sm" className="text-amber-900" onClick={() => setOpen(true)}>
            Verify with code
          </Button>
          <button type="button" onClick={() => setDismissed(true)} className="ml-auto rounded p-0.5 hover:bg-accent-100" aria-label="Dismiss">
            <X className="size-4" />
          </button>
        </div>
      )}
      {staff && <VerifyEmailDialog open={open} onOpenChange={setOpen} email={me?.user.email} />}
    </>
  );
}

export function AppShell({ nav, children, homeHref }: { nav: NavItem[]; children: ReactNode; homeHref: string }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const items = useVisibleNav(nav);
  const { role } = useAuth();
  return (
    <div className="min-h-dvh lg:pl-64">
      <RealtimeBridge />
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-white lg:flex">
        <div className="flex h-16 items-center px-5">
          <Logo href={homeHref} subtitle={role === "super_admin" ? "Platform admin" : "Owner portal"} />
        </div>
        <div className="px-3 pb-3">
          <CompanyBlock />
        </div>
        <div className="flex-1 overflow-y-auto px-3 pb-6">
          <NavList items={items} />
        </div>
        <p className="border-t border-line px-5 py-3 text-[11px] text-muted">ChefoTrack by ChefoTech</p>
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen} side="left" title="ChefoTrack" className="max-w-72">
        <div className="space-y-4 p-3">
          <CompanyBlock />
          <NavList items={items} onNavigate={() => setMobileOpen(false)} />
        </div>
      </Sheet>

      <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-white/85 px-4 backdrop-blur sm:px-6">
        <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu">
          <Menu className="size-5" />
        </Button>
        <div className="lg:hidden">
          <Logo href={homeHref} />
        </div>
        <div className="ml-auto flex items-center gap-2">
          <SocketIndicator />
          <HelpLink />
          {role !== "super_admin" && <NotificationBell />}
          <UserMenu />
        </div>
      </header>
      <VerifyBanner />
      <main className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:py-8">{children}</main>
    </div>
  );
}
