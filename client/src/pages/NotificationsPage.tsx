import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import * as notificationsApi from "../api/notifications";
import type { NotificationItem } from "../types";
import { GlassCard } from "../components/ui/GlassCard";
import { Avatar } from "../components/ui/Avatar";
import { Skeleton } from "../components/ui/Skeleton";

export function NotificationsPage(): React.ReactElement {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  async function load(): Promise<void> {
    try {
      const data = await notificationsApi.getNotifications();
      setItems(data.notifications);
    } catch (e: unknown) {
      toast.error((e as Error)?.message ?? "Could not load notifications");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    const handler = (): void => {
      void load();
    };
    window.addEventListener("notifications:refresh", handler);
    return () => window.removeEventListener("notifications:refresh", handler);
  }, []);

  async function markAll(): Promise<void> {
    try {
      await notificationsApi.markAllRead();
      setItems((prev) => prev.map((n) => ({ ...n, read: true })));
      toast.success("Marked all as read");
    } catch (e: unknown) {
      toast.error((e as Error)?.message ?? "Could not update");
    }
  }

  function label(n: NotificationItem): string {
    if (!n.actor) return "Someone";
    const name = n.actor.username;
    if (n.type === "follow") return `${name} started following you`;
    if (n.type === "like") return `${name} liked your post`;
    if (n.type === "comment") return `${name} commented on your post`;
    if (n.type === "message") return `${name} sent you a message`;
    return "Notification";
  }

  return (
    <div className="space-y-6 pb-10">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
          <p className="text-muted text-sm">Live updates from your network</p>
        </div>
        <button
          type="button"
          className="text-sm font-medium text-violet-300 hover:underline"
          onClick={() => void markAll()}
        >
          Mark all read
        </button>
      </header>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <GlassCard key={i} className="flex gap-4 p-4">
              <Skeleton className="h-12 w-12 rounded-full" />
              <div className="flex-1 space-y-2 py-1">
                <Skeleton className="h-4 w-full max-w-[75%]" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </GlassCard>
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="text-muted text-center text-sm">You are all caught up.</p>
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <Link
              key={n.id}
              to={
                n.post
                  ? `/posts/${n.post.id}`
                  : n.type === "follow" && n.actor
                    ? `/profile/${n.actor.id}`
                    : "/messages"
              }
              onClick={() => {
                void notificationsApi.markOneRead(n.id).catch(() => undefined);
              }}
            >
              <GlassCard
                className={`flex gap-4 p-4 transition-transform hover:scale-[1.01] ${
                  !n.read ? "border-violet-500/40 bg-violet-500/5" : ""
                }`}
              >
                {n.actor && (
                  <Avatar src={n.actor.avatarUrl} alt={n.actor.username} size="md" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-snug">{label(n)}</p>
                  <p className="text-muted mt-1 text-xs">
                    {n.createdAt ? new Date(n.createdAt).toLocaleString() : ""}
                  </p>
                </div>
                {n.post?.imageUrl && (
                  <img
                    src={n.post.imageUrl}
                    alt=""
                    className="h-14 w-14 rounded-lg object-cover"
                  />
                )}
              </GlassCard>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
