import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { apiGet, apiPatch } from "./client";

export type Notification = {
  id: string;
  type: string;
  payload: Record<string, unknown>;
  read_at: string | null;
  snoozed_until?: string | null;
  inserted_at: string;
  actor: { id: string; name: string } | null;
};

export type NotificationPush = {
  notification: Notification;
  unread_count: number;
};

export type NotificationsResponse = {
  data: Notification[];
  meta: { total_count: number; total_pages: number; page_number: number };
};

export type UnreadCountResponse = { count: number };

export async function getNotifications(
  page = 1,
  options?: { inbox?: boolean },
): Promise<NotificationsResponse> {
  const inbox = options?.inbox ? "&inbox=true" : "";
  return apiGet<NotificationsResponse>(
    `/api/v1/notifications?page[number]=${page}${inbox}`,
  );
}

export async function getUnreadCount(): Promise<UnreadCountResponse> {
  return apiGet<UnreadCountResponse>("/api/v1/notifications/unread-count");
}

export async function markNotificationRead(
  id: string,
): Promise<{ data: Notification }> {
  return apiPatch<{ data: Notification }>(`/api/v1/notifications/${id}/read`);
}

export async function markAllNotificationsRead(): Promise<{ updated: number }> {
  return apiPatch<{ updated: number }>("/api/v1/notifications/read-all");
}

export async function snoozeNotification(
  id: string,
): Promise<{ data: Notification }> {
  return apiPatch<{ data: Notification }>(`/api/v1/notifications/${id}/snooze`);
}

export const notificationsKeys = {
  all: ["notifications"] as const,
  list: (page: number, inbox = false) =>
    ["notifications", "list", page, inbox] as const,
  unreadCount: ["notifications", "unread-count"] as const,
};

export function useNotificationsQuery(
  page = 1,
  options?: { inbox?: boolean; enabled?: boolean },
) {
  const inbox = options?.inbox ?? false;
  return useQuery({
    queryKey: notificationsKeys.list(page, inbox),
    queryFn: () => getNotifications(page, { inbox }),
    enabled: options?.enabled ?? true,
  });
}

export function useUnreadCountQuery() {
  return useQuery({
    queryKey: notificationsKeys.unreadCount,
    queryFn: getUnreadCount,
  });
}

export function useMarkReadMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: notificationsKeys.all }),
  });
}

export function useMarkAllReadMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: notificationsKeys.all }),
  });
}

export function useSnoozeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: snoozeNotification,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: notificationsKeys.all }),
  });
}
