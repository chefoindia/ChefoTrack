"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import type { Permission, Role } from "@chefotrack/shared-types";
import { homeFor, useAuth } from "@/lib/auth";
import { FullPageSpinner } from "@/components/ui/states";
import { Button } from "@/components/ui/button";

/* Client-side route guard. The server enforces every permission on every request; this only keeps
   people out of screens they cannot use and sends them to the right home. */
export function RequireArea({ area, children }: { area: "company" | "admin"; children: ReactNode }) {
  const { status, me, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const role = me?.user.role;
  const wrongArea = !!role && (area === "admin" ? role !== "super_admin" : role === "super_admin" || role === "employee");

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    } else if (status === "authenticated" && role === "employee") {
      // Employees never get a web session from the server, but be safe.
      logout().then(() => router.replace("/login"));
    } else if (status === "authenticated" && wrongArea) {
      router.replace(homeFor(role));
    }
  }, [status, role, wrongArea, pathname, router, logout]);

  if (status !== "authenticated" || wrongArea) return <FullPageSpinner />;
  return <>{children}</>;
}

export function NoAccess({ what = "this page" }: { what?: string }) {
  const { role } = useAuth();
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-20 text-center">
      <div className="mb-4 flex size-12 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
        <Lock className="size-6" />
      </div>
      <h1 className="text-lg font-semibold text-ink">You don&apos;t have access to {what}</h1>
      <p className="mt-1.5 text-sm text-muted">Your role doesn&apos;t include this permission. Ask your company owner if you need it.</p>
      <Button asChild variant="outline" className="mt-6">
        <Link href={homeFor(role)}>Back to the start page</Link>
      </Button>
    </div>
  );
}

/** Page-level permission gate. */
export function RequirePerm({ perm, roles, what, children }: { perm?: Permission | Permission[]; roles?: Role[]; what?: string; children: ReactNode }) {
  const { can, isRole } = useAuth();
  const perms = perm ? (Array.isArray(perm) ? perm : [perm]) : [];
  if ((perms.length && !can(...perms)) || (roles && !isRole(...roles))) return <NoAccess what={what} />;
  return <>{children}</>;
}
