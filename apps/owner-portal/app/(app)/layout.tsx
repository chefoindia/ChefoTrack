"use client";

import { SocketProvider } from "@/lib/socket";
import { AppShell } from "@/components/shell/app-shell";
import { RequireArea } from "@/components/shell/guard";
import { companyNav } from "@/components/shell/nav";
import { homeFor, useAuth } from "@/lib/auth";

export default function CompanyAppLayout({ children }: { children: React.ReactNode }) {
  const { role } = useAuth();
  return (
    <RequireArea area="company">
      <SocketProvider>
        <AppShell nav={companyNav} homeHref={homeFor(role)}>
          {children}
        </AppShell>
      </SocketProvider>
    </RequireArea>
  );
}
