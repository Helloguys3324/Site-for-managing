import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

/**
 * useNotifications — fetch and manage user notifications.
 */
export function useNotifications({ unreadOnly = false, limit = 30 } = {}) {
  return useQuery({
    queryKey: ["notifications", { unreadOnly, limit }],
    queryFn: async () => {
      const p = new URLSearchParams({ limit: String(limit) });
      if (unreadOnly) p.set("unread_only", "true");
      const res = await fetch(`/api/notifications?${p}`);
      if (!res.ok) throw new Error("Failed to fetch notifications");
      return res.json(); // { items, unread_count }
    },
    refetchInterval: 30_000, // poll every 30s
  });
}

/**
 * useMarkNotificationRead — mark one notification as read.
 */
export function useMarkNotificationRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (notification_id) => {
      const res = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notification_id }),
      });
      if (!res.ok) throw new Error("Failed to mark as read");
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });
}

/**
 * useMarkAllRead — mark all notifications as read.
 */
export function useMarkAllRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mark_all_read: true }),
      });
      if (!res.ok) throw new Error("Failed to mark all as read");
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });
}
