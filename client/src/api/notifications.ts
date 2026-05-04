import { api } from "./client";
import type { NotificationItem } from "../types";

export async function getNotifications(cursor?: string, limit = 30) {
  const { data } = await api.get<{
    notifications: NotificationItem[];
    nextCursor: string | null;
  }>("/notifications", { params: { cursor, limit } });
  return data;
}

export async function markAllRead() {
  await api.put("/notifications/read-all");
}

export async function markOneRead(id: string) {
  await api.put(`/notifications/${id}/read`);
}
