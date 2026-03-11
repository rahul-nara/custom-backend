"use client";

import { useNotifications } from "@/lib/hooks";

export default function NotificationsTab() {
  const { data, isLoading, error } = useNotifications();

  if (isLoading) {
    return (
      <div className="p-4">
        <h1 className="text-2xl font-semibold mb-4">Notifications</h1>
        <p className="text-gray-600">Loading notifications…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4">
        <h1 className="text-2xl font-semibold mb-4">Notifications</h1>
        <p className="text-red-600">{error.message}</p>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="p-4">
      <h1 className="text-2xl font-semibold mb-4">Notifications</h1>
      <p className="text-gray-600 mb-4">Manage your notifications.</p>

      {data.notifications.length === 0 ? (
        <p className="text-muted-foreground">No notifications yet.</p>
      ) : (
        <ul className="space-y-3">
          {data.notifications.map((n) => (
            <li
              key={n.id}
              className={`rounded-lg border p-3 ${n.isRead ? "bg-muted/30" : "bg-background"}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground uppercase">
                  {n.type} · {n.severity}
                </span>
                <span className="text-xs text-muted-foreground">
                  {new Date(n.createdAt).toLocaleString()}
                </span>
              </div>
              <p className="mt-1 text-sm">{n.message}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
