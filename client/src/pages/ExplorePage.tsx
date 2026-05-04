import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import * as postsApi from "../api/posts";
import * as usersApi from "../api/users";
import type { PostCard as PostType } from "../types";
import type { UserPublic } from "../types";
import { PostCard } from "../components/post/PostCard";
import { GlassCard } from "../components/ui/GlassCard";
import { Avatar } from "../components/ui/Avatar";
import { PostCardSkeleton } from "../components/ui/Skeleton";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";

export function ExplorePage(): React.ReactElement {
  const [tab, setTab] = useState<"posts" | "users">("posts");
  const [q, setQ] = useState("");
  const [posts, setPosts] = useState<PostType[]>([]);
  const [users, setUsers] = useState<UserPublic[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const loadExplore = useCallback(async (nextCursor?: string | null): Promise<void> => {
    const isPage = Boolean(nextCursor);
    if (!isPage) setLoading(true);
    else setLoadingMore(true);
    try {
      const data = await postsApi.getExplore(nextCursor ?? undefined);
      setPosts((prev) => (nextCursor ? [...prev, ...data.posts] : data.posts));
      setCursor(data.nextCursor);
    } catch (e: unknown) {
      toast.error((e as Error)?.message ?? "Could not load explore");
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  const loadSuggestions = useCallback(async (): Promise<void> => {
    setLoading(true);
    try {
      const data = await usersApi.getSuggestedUsers(24);
      setUsers(data.users);
    } catch (e: unknown) {
      toast.error((e as Error)?.message ?? "Could not load suggestions");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (q.trim()) {
      setSearchLoading(true);
      const handle = window.setTimeout(() => {
        void (async (): Promise<void> => {
          try {
            if (tab === "posts") {
              const data = await postsApi.searchPosts(q.trim());
              setPosts(data.posts);
            } else {
              const data = await usersApi.searchUsers(q.trim());
              setUsers(data.users);
            }
          } catch (e: unknown) {
            toast.error((e as Error)?.message ?? "Search failed");
          } finally {
            setSearchLoading(false);
          }
        })();
      }, 350);
      return () => window.clearTimeout(handle);
    }
    setUsers([]);
    if (tab === "posts") {
      void loadExplore();
    } else {
      void loadSuggestions();
    }
    return undefined;
  }, [q, tab, loadExplore, loadSuggestions]);

  useEffect(() => {
    if (q.trim() || tab !== "posts") return;
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && cursor && !loadingMore) {
          void loadExplore(cursor);
        }
      },
      { rootMargin: "400px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [cursor, loadExplore, loadingMore, q, tab]);

  return (
    <div className="space-y-6 pb-8">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Explore</h1>
        <p className="text-muted text-sm">Discover posts and people</p>
      </header>

      <GlassCard className="p-4">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search posts or users…"
          className="nebula-field"
        />
        <div className="mt-4 flex gap-2">
          {(["posts", "users"] as const).map((t) => (
            <motion.button
              key={t}
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() => setTab(t)}
              className={`rounded-full px-4 py-2 text-sm font-medium capitalize ${
                tab === t
                  ? "gradient-accent text-white shadow-lg"
                  : "bg-[color:var(--ui-chip-inactive-bg)] text-muted hover:bg-[color:var(--ui-chip-inactive-hover)]"
              }`}
            >
              {t}
            </motion.button>
          ))}
        </div>
      </GlassCard>

      {q.trim() && searchLoading ? (
        <div className="space-y-6">
          {tab === "posts" ? (
            <PostCardSkeleton />
          ) : (
            <div className="space-y-3">
              <GlassCard className="flex gap-4 p-4">
                <div className="h-12 w-12 animate-pulse rounded-full bg-[color:var(--ui-skeleton-b)]" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-4 w-1/3 animate-pulse rounded bg-[color:var(--ui-skeleton-b)]" />
                  <div className="h-3 w-2/3 animate-pulse rounded bg-[color:var(--ui-skeleton-b)]" />
                </div>
              </GlassCard>
            </div>
          )}
        </div>
      ) : q.trim() && tab === "users" ? (
        <div className="space-y-3">
          {users.map((u) => (
            <Link key={u.id} to={`/profile/${u.id}`}>
              <GlassCard className="flex items-center gap-4 p-4 transition-transform hover:scale-[1.01]">
                <Avatar src={u.avatarUrl} alt={u.username} size="md" online={u.isOnline} />
                <div>
                  <p className="font-semibold">{u.username}</p>
                  <p className="text-muted line-clamp-1 text-sm">{u.bio}</p>
                </div>
              </GlassCard>
            </Link>
          ))}
          {users.length === 0 && (
            <p className="text-muted text-center text-sm">No users found.</p>
          )}
        </div>
      ) : !q.trim() && tab === "users" ? (
        loading ? (
          <div className="space-y-3">
            <GlassCard className="flex gap-4 p-4">
              <div className="h-12 w-12 animate-pulse rounded-full bg-[color:var(--ui-skeleton-b)]" />
              <div className="flex-1 space-y-2 py-1">
                <div className="h-4 w-1/3 animate-pulse rounded bg-[color:var(--ui-skeleton-b)]" />
                <div className="h-3 w-2/3 animate-pulse rounded bg-[color:var(--ui-skeleton-b)]" />
              </div>
            </GlassCard>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-muted text-sm">People you might not follow yet</p>
            {users.map((u) => (
              <Link key={u.id} to={`/profile/${u.id}`}>
                <GlassCard className="flex items-center gap-4 p-4 transition-transform hover:scale-[1.01]">
                  <Avatar src={u.avatarUrl} alt={u.username} size="md" online={u.isOnline} />
                  <div>
                    <p className="font-semibold">{u.username}</p>
                    <p className="text-muted line-clamp-1 text-sm">{u.bio}</p>
                  </div>
                </GlassCard>
              </Link>
            ))}
            {users.length === 0 && (
              <p className="text-muted text-center text-sm">No suggestions yet.</p>
            )}
          </div>
        )
      ) : !q.trim() && loading && !loadingMore ? (
        <div className="space-y-6">
          <PostCardSkeleton />
        </div>
      ) : (
        <div className="space-y-6">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
          {!q.trim() && tab === "posts" && <div ref={sentinelRef} className="h-4 w-full" />}
          {!q.trim() && tab === "posts" && loadingMore && <PostCardSkeleton />}
          {posts.length === 0 && !loading && !searchLoading && (
            <p className="text-muted text-center text-sm">Nothing to show yet.</p>
          )}
        </div>
      )}
    </div>
  );
}
