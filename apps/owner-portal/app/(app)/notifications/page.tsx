"use client";

import { useState } from "react";
import Link from "next/link";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Bell, CheckCheck } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { notificationType } from "@/lib/labels";
import { useApiMutation } from "@/lib/queries";
import type { AppNotification, Paged } from "@/lib/types";
import { notificationHref } from "@/lib/notifications";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Pagination } from "@/components/ui/table";
import { Segmented } from "@/components/ui/tabs";

export default function NotificationsPage() {
  const { fmt } = useAuth();
  const [unread, setUnread] = useState<"" | "true">("");
  const [page, setPage] = useState(1);
  const params = { unread: unread || undefined, page, limit: 25 };
  const q = useQuery({
    queryKey: ["notifications", "list", params],
    queryFn: () => api.get<Paged<AppNotification> & { unread: number }>("/notifications", params),
    placeholderData: keepPreviousData,
  });
  const readAll = useApiMutation(() => api.post("/notifications/read-all"), { success: "All marked as read", invalidate: [["notifications"]] });
  const readOne = useApiMutation((id: string) => api.post(`/notifications/${id}/read`), { invalidate: [["notifications"]] });
  return (
    <>
      <PageHeader
        title="Notifications"
        description="Alerts about your team. Choose which events notify you under Settings → Notifications."
        actions={
          <Button variant="outline" onClick={() => readAll.mutate(undefined)} loading={readAll.isPending} disabled={!q.data?.unread}>
            <CheckCheck /> Mark all read
          </Button>
        }
      />
      <Card>
        <div className="border-b border-line p-4">
          <Segmented
            value={unread}
            onChange={(v) => (setUnread(v), setPage(1))}
            options={[
              { value: "", label: "All" },
              { value: "true", label: `Unread${q.data ? ` (${q.data.unread})` : ""}` },
            ]}
          />
        </div>
        {q.isError ? (
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        ) : q.isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        ) : !q.data?.items.length ? (
          <EmptyState icon={<Bell />} title={unread ? "You're all caught up" : "No notifications yet"} description="Late check-ins, tracking problems, zone exits and requests appear here." />
        ) : (
          <>
            <ul className="divide-y divide-line">
              {q.data.items.map((n) => {
                const href = notificationHref(n);
                const t = notificationType[n.type];
                const body = (
                  <>
                    <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.readAt ? "bg-transparent" : "bg-brand-500")} />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className={cn("text-sm text-ink", !n.readAt && "font-semibold")}>{n.title}</span>
                        {t && <span className="text-[11px] text-muted">{t.label}</span>}
                      </span>
                      <span className="block text-sm text-muted">{n.body}</span>
                      <span className="block text-xs text-muted" title={fmt.dateTime(n.createdAt)}>
                        {fmt.ago(n.createdAt)}
                      </span>
                    </span>
                  </>
                );
                return (
                  <li key={n._id} className={cn("flex items-start gap-3 px-5 py-3", !n.readAt && "bg-brand-50/40")}>
                    {href ? (
                      <Link href={href} className="flex min-w-0 flex-1 gap-3" onClick={() => !n.readAt && readOne.mutate(n._id)}>
                        {body}
                      </Link>
                    ) : (
                      <div className="flex min-w-0 flex-1 gap-3">{body}</div>
                    )}
                    {!n.readAt && (
                      <Button variant="ghost" size="sm" onClick={() => readOne.mutate(n._id)}>
                        Mark read
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
            <Pagination page={q.data.page} limit={q.data.limit} total={q.data.total} onPage={setPage} />
          </>
        )}
      </Card>
    </>
  );
}
