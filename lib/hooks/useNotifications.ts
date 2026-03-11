"use client";

import { useQuery } from "@tanstack/react-query";
import {
  notificationsResponseSchema,
  type NotificationsResponse,
} from "@/lib/validations/notifications";

const NOTIFICATIONS_KEY = ["notifications"] as const;

async function fetchNotifications(page = 1, pageSize = 20): Promise<NotificationsResponse> {
  const res = await fetch(`/api/notifications?page=${page}&pageSize=${pageSize}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error ?? `Notifications failed: ${res.status}`);
  }
  const data = await res.json();
  return notificationsResponseSchema.parse(data);
}

export function useNotifications(options?: { page?: number; pageSize?: number }) {
  const page = options?.page ?? 1;
  const pageSize = options?.pageSize ?? 20;
  return useQuery({
    queryKey: [...NOTIFICATIONS_KEY, page, pageSize],
    queryFn: () => fetchNotifications(page, pageSize),
    staleTime: 30 * 1000,
  });
}
