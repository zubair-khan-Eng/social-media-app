import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import * as usersApi from "../api/users";
import * as postsApi from "../api/posts";
import * as messagesApi from "../api/messages";
import type { PostCard as PostType } from "../types";
import { GlassCard } from "../components/ui/GlassCard";
import { Avatar } from "../components/ui/Avatar";
import { Button } from "../components/ui/Button";
import { PostCardSkeleton } from "../components/ui/Skeleton";
import { useAuth } from "../hooks/useAuth";

export function ProfilePage(): React.ReactElement {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const { user: me } = useAuth();
  const resolvedId = userId === "me" && me ? me.id : userId;

  const [profile, setProfile] = useState<Awaited<ReturnType<typeof usersApi.getUser>> | null>(
    null
  );
  const [posts, setPosts] = useState<PostType[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const loadProfile = useCallback(async (): Promise<void> => {
    if (!resolvedId) return;
    try {
      const data = await usersApi.getUser(resolvedId);
      setProfile(data);
    } catch (e: unknown) {
      toast.error((e as Error)?.message ?? "Could not load profile");
    } finally {
      setLoading(false);
    }
  }, [resolvedId]);

  const loadPosts = useCallback(
    async (next?: string | null): Promise<void> => {
      if (!resolvedId) return;
      setLoadingMore(Boolean(next));
      try {
        const data = await postsApi.getUserPosts(resolvedId, next ?? undefined);
        setPosts((p) => (next ? [...p, ...data.posts] : data.posts));
        setCursor(data.nextCursor);
      } catch (e: unknown) {
        toast.error((e as Error)?.message ?? "Could not load posts");
      } finally {
        setLoadingMore(false);
      }
    },
    [resolvedId]
  );

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    if (!resolvedId) return;
    void loadPosts();
  }, [resolvedId, loadPosts]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && cursor && !loadingMore) {
          void loadPosts(cursor);
        }
      },
      { rootMargin: "400px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [cursor, loadPosts, loadingMore]);

  async function openDm(): Promise<void> {
    if (!profile || profile.isOwnProfile) return;
    try {
      const { conversationId } = await messagesApi.startConversation(profile.user.id);
      navigate(`/messages/${conversationId}`);
    } catch (e: unknown) {
      toast.error((e as Error)?.message ?? "Could not open chat");
    }
  }

  async function toggleFollow(): Promise<void> {
    if (!profile || profile.isOwnProfile) return;
    setFollowBusy(true);
    try {
      if (profile.isFollowing) {
        await usersApi.unfollowUser(profile.user.id);
        setProfile({
          ...profile,
          isFollowing: false,
          user: {
            ...profile.user,
            followersCount: Math.max(0, profile.user.followersCount - 1),
          },
        });
      } else {
        await usersApi.followUser(profile.user.id);
        setProfile({
          ...profile,
          isFollowing: true,
          user: {
            ...profile.user,
            followersCount: profile.user.followersCount + 1,
          },
        });
      }
    } catch (e: unknown) {
      toast.error((e as Error)?.message ?? "Could not update follow");
    } finally {
      setFollowBusy(false);
    }
  }

  if (!resolvedId || loading || !profile) {
    return (
      <div className="space-y-6">
        <PostCardSkeleton />
      </div>
    );
  }

  const u = profile.user;

  return (
    <div className="space-y-8 pb-10">
      <GlassCard className="overflow-hidden">
        <div className="gradient-accent h-28 w-full opacity-90" />
        <div className="relative -mt-14 flex flex-col gap-4 px-6 pb-6">
          <Avatar src={u.avatarUrl} alt={u.username} size="xl" online={u.isOnline} className="ring-4 ring-[var(--bg-page)]" />
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold">{u.username}</h1>
              <p className="text-muted mt-2 max-w-prose whitespace-pre-wrap text-sm">{u.bio || "No bio yet."}</p>
              <div className="text-muted mt-4 flex gap-6 text-sm">
                <span>
                  <strong className="text-[var(--text-primary)]">{u.followersCount}</strong> followers
                </span>
                <span>
                  <strong className="text-[var(--text-primary)]">{u.followingCount}</strong> following
                </span>
              </div>
            </div>
            {!profile.isOwnProfile && (
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant={profile.isFollowing ? "outline" : "primary"} disabled={followBusy} onClick={() => void toggleFollow()}>
                  {profile.isFollowing ? "Following" : "Follow"}
                </Button>
                <Button type="button" variant="outline" onClick={() => void openDm()}>
                  Message
                </Button>
              </div>
            )}
            {profile.isOwnProfile && (
              <Link to="/settings">
                <Button type="button" variant="outline">
                  Edit profile
                </Button>
              </Link>
            )}
          </div>
        </div>
      </GlassCard>

      <div>
        <h2 className="mb-4 text-lg font-semibold">Posts</h2>
        <div className="grid grid-cols-3 gap-1 sm:gap-2">
          {posts.map((p) => (
            <Link key={p.id} to={`/posts/${p.id}`} className="group relative aspect-square overflow-hidden rounded-xl bg-[color:var(--ui-grid-tile)]">
              <img src={p.imageUrl} alt="" className="h-full w-full object-cover transition-transform group-hover:scale-105" />
            </Link>
          ))}
        </div>
        <div ref={sentinelRef} className="h-4 w-full" />
        {loadingMore && (
          <div className="mt-4 grid grid-cols-3 gap-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="aspect-square animate-pulse rounded-xl bg-[color:var(--ui-skeleton-b)]" />
            ))}
          </div>
        )}
        {posts.length === 0 && !loadingMore && (
          <p className="text-muted mt-4 text-center text-sm">No posts yet.</p>
        )}
      </div>
    </div>
  );
}
