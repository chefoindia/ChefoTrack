"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { MapPinOff } from "lucide-react";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { useFeatureOn, useSettings } from "@/lib/queries";

/** Live map and Location history only make sense while the company uses location tracking. */
export function RequireTracking({ children }: { children: ReactNode }) {
  const settings = useSettings();
  const on = useFeatureOn()("tracking");
  const { can } = useAuth();
  if (!settings.data || on) return <>{children}</>;
  return (
    <Card>
      <EmptyState
        icon={<MapPinOff />}
        title="Location tracking is turned off"
        description="Your company does not share employees' locations during duty, so there is no live map or route to show. Check-in and check-out still record where they happened."
        action={
          can("settings.manage") ? (
            <Button asChild variant="outline">
              <Link href="/settings?tab=features">Modules & features</Link>
            </Button>
          ) : undefined
        }
      />
    </Card>
  );
}
