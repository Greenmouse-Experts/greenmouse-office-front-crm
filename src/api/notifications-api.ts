import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import apiClient from "./simpleApi";

export interface Notification {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  type?: string;
  data?: any;
}

export interface NotificationPage {
  notifications: Notification[];
  total: number;
  hasMore: boolean;
}

export interface NotificationsQueryParams {
  limit?: number;
  cursor?: string | null;
  page?: number;
  unreadOnly?: boolean;
}

export const getNotifications = async (
  params: {
    page?: number;
    limit?: number;
  } = {},
): Promise<NotificationPage> => {
  const { data } = await apiClient.get("/notifications", {
    params: { page: params.page ?? 1, limit: params.limit ?? 20 },
  });
  const result = data?.data ?? data;
  const notifications = Array.isArray(result)
    ? result
    : Array.isArray(result?.notifications)
      ? result.notifications
      : Array.isArray(result?.data)
        ? result.data
        : [];
  const pagination = result?.pagination ?? data?.pagination;
  const total = Number(
    pagination?.total ?? result?.total ?? notifications.length,
  );
  const page = params.page ?? 1;
  const limit = params.limit ?? 20;
  return {
    notifications,
    total,
    hasMore:
      typeof pagination?.hasMore === "boolean"
        ? pagination.hasMore
        : pagination?.total !== undefined || result?.total !== undefined
          ? page * limit < total
          : notifications.length === limit,
  };
};

export const getUnreadNotifications = async (
  page = 1,
  limit = 20,
): Promise<NotificationPage> => {
  const unread: Notification[] = [];
  const seen = new Set<string>();
  let currentPage = 1;

  while (true) {
    const batch = await getNotifications({ page: currentPage, limit: 20 });
    let newItems = 0;
    for (const notification of batch.notifications) {
      if (seen.has(notification.id)) continue;
      seen.add(notification.id);
      newItems++;
      if (!notification.isRead) unread.push(notification);
    }
    if (!batch.hasMore || newItems === 0) break;
    currentPage++;
  }

  const start = (page - 1) * limit;
  return {
    notifications: unread.slice(start, start + limit),
    total: unread.length,
    hasMore: start + limit < unread.length,
  };
};

export const markNotificationRead = async (id: string): Promise<void> => {
  await apiClient.patch(`/notifications/${encodeURIComponent(id)}/read`);
};

export const markAllNotificationsRead = async (): Promise<void> => {
  await apiClient.patch("/notifications/read-all");
};

export const getUnreadCount = async (): Promise<number> => {
  const { data } = await apiClient.get("/notifications/unread-count");
  const result = data?.data ?? data;
  return Number(
    typeof result === "number"
      ? result
      : (result?.count ?? result?.unreadCount ?? 0),
  );
};

// ==================== REACT QUERY HOOKS ====================

export const useNotifications = (params?: NotificationsQueryParams) => {
  return useQuery<Notification[]>({
    queryKey: ["notifications", params],
    queryFn: async () => {
      const limit = params?.limit ?? 20;
      const page = params?.page ?? 1;
      if (!params?.unreadOnly) {
        return (await getNotifications({ page, limit })).notifications;
      }

      const unread: Notification[] = [];
      const seen = new Set<string>();
      const needed = page * limit + 1;
      for (let sourcePage = 1; unread.length < needed; sourcePage += 1) {
        const result = await getNotifications({ page: sourcePage, limit });
        const newNotifications = result.notifications.filter((notification) => {
          if (seen.has(notification.id)) return false;
          seen.add(notification.id);
          return true;
        });
        unread.push(
          ...newNotifications.filter((notification) => !notification.isRead),
        );
        if (!result.hasMore || newNotifications.length === 0) break;
      }
      return unread.slice((page - 1) * limit, needed);
    },
  });
};

export const useUnreadNotificationCount = () => {
  return useQuery<number>({
    queryKey: ["notifications", "unread-count"],
    queryFn: getUnreadCount,
    refetchInterval: 30000,
  });
};

export const useMarkNotificationRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
};

export const useMarkAllNotificationsRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
};
