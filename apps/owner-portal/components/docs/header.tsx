"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/brand";
import { DocsSidebar, type NavGroup } from "./article-tools";
import { SearchTrigger } from "./search";

export function DocsHeader({ groups }: { groups: NavGroup[] }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur doc-noprint">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-3 px-4 sm:px-6">
        <button className="-ml-1 rounded-lg p-2 text-ink hover:bg-surface lg:hidden" onClick={() => setOpen(true)} aria-label="Open documentation menu">
          <Menu className="size-5" />
        </button>
        <Logo href="/docs" subtitle="Documentation" />
        <div className="mx-auto hidden w-full max-w-md md:block">{path !== "/docs" && <SearchTrigger />}</div>
        <nav className="ml-auto flex items-center gap-1 text-sm font-medium">
          <Link href="/" className="hidden rounded-lg px-3 py-2 text-muted hover:text-ink sm:block">
            Website
          </Link>
          <Link href="/get-app" className="hidden rounded-lg px-3 py-2 text-muted hover:text-ink sm:block">
            Get the app
          </Link>
          <Link href="/login" className="rounded-lg bg-brand-500 px-3.5 py-2 text-white hover:bg-brand-600">
            Sign in
          </Link>
        </nav>
      </div>
      {path !== "/docs" && (
        <div className="border-t border-line px-4 py-2 md:hidden">
          <SearchTrigger />
        </div>
      )}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Documentation menu">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[85%] max-w-sm flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-line px-4">
              <Logo href="/docs" subtitle="Documentation" />
              <button onClick={() => setOpen(false)} className="rounded-lg p-2 hover:bg-surface" aria-label="Close menu">
                <X className="size-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-3">
              <Link href="/docs" className="mb-2 block rounded-lg px-2.5 py-1.5 text-sm font-semibold text-brand-600 hover:bg-surface">
                Documentation home
              </Link>
              <DocsSidebar groups={groups} onNavigate={() => setOpen(false)} />
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
