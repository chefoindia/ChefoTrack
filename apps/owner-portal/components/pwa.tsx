"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { homeFor, useAuth } from "@/lib/auth";

/** Registers the service worker that makes the site installable (production only, so development never caches). */
export function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}

/** On the public home page: someone already signed in goes straight to their own home (dashboard, Business, or admin). */
export function SignedInRedirect() {
  const { status, me } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (status === "authenticated" && me) router.replace(homeFor(me.user.role as never));
  }, [status, me, router]);
  return null;
}
