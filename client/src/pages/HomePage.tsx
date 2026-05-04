import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import * as postsApi from "../api/posts";
import type { PostCard as PostType } from "../types";
import { PostCard } from "../components/post/PostCard";
import { PostCardSkeleton } from "../components/ui/Skeleton";

export function HomePage(): React.ReactElement {
  const [posts, setPosts] = useState<PostType[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const load = useCallback(async (nextCursor?: string | null): Promise<void> => {
    try {
      const data = await postsApi.getFeed(nextCursor ?? undefined);
      setPosts((prev) => (nextCursor ? [...prev, ...data.posts] : data.posts));
      setCursor(data.nextCursor);
    } catch (e: unknown) {
      toast.error((e as Error)?.message ?? "Could not load feed");
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        const hit = entries[0]?.isIntersecting;
        if (hit && cursor && !loadingMore) {
          setLoadingMore(true);
          void load(cursor);
        }
      },
      { rootMargin: "400px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [cursor, load, loadingMore]);

  function removePost(id: string): void {
    setPosts((p) => p.filter((x) => x.id !== id));
  }

  function updatePost(updated: PostType): void {
    setPosts((p) => p.map((x) => (x.id === updated.id ? updated : x)));
  }

  return (
    <div className="space-y-6 pb-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Home</h1>
          <p className="text-muted text-sm">From people you follow</p>
        </div>
      </header>

      {loading ? (
        <div className="space-y-6">
          <PostCardSkeleton />
          <PostCardSkeleton />
        </div>
      ) : posts.length === 0 ? (
        <p className="text-muted text-center text-sm">
          No posts yet. Follow people or share something new.
        </p>
      ) : (
        <div className="space-y-6">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} onDeleted={removePost} onUpdated={updatePost} />
          ))}
          <div ref={sentinelRef} className="h-4 w-full" />
          {loadingMore && <PostCardSkeleton />}
        </div>
      )}
    </div>
  );
}
