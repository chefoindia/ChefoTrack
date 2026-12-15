"use client";

import { SocketProvider } from "@/lib/socket";
import { AppShell } from "@/components/shell/app-shell";
import { RequireArea } from "@/components/shell/guard";
import { adminNav } from "@/components/shell/nav";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireArea area="admin">
      <SocketProvider>
        <AppShell nav={adminNav} homeHref="/admin">
          {children}
        </AppShell>
      </SocketProvider>
    </RequireArea>
  );
}
