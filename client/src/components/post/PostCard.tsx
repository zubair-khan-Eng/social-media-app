import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, MessageCircle, MoreHorizontal, Trash2 } from "lucide-react";
import type { PostCard as PostType } from "../../types";
import { GlassCard } from "../ui/GlassCard";
import { Avatar } from "../ui/Avatar";
import { cn } from "../../utils/cn";
import * as postsApi from "../../api/posts";
import toast from "react-hot-toast";
import { useAuth } from "../../hooks/useAuth";

export function PostCard({
  post,
  onDeleted,
  onUpdated,
}: {
  post: PostType;
  onDeleted?: (id: string) => void;
  onUpdated?: (post: PostType) => void;
}): React.ReactElement {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [liked, setLiked] = useState(post.liked);
  const [likesCount, setLikesCount] = useState(post.likesCount);
  const [busy, setBusy] = useState(false);
  const [burst, setBurst] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const own = user?.id === post.author.id;

  async function toggleLike(): Promise<void> {
    setBusy(true);
    try {
      if (liked) {
        const { post: p } = await postsApi.unlikePost(post.id);
        setLiked(p.liked);
        setLikesCount(p.likesCount);
        onUpdated?.(p);
      } else {
        setBurst(true);
        window.setTimeout(() => setBurst(false), 650);
        const { post: p } = await postsApi.likePost(post.id);
        setLiked(p.liked);
        setLikesCount(p.likesCount);
        onUpdated?.(p);
      }
    } catch (e: unknown) {
      toast.error((e as Error)?.message ?? "Could not update like");
    } finally {
      setBusy(false);
    }
  }

  async function remove(): Promise<void> {
    setBusy(true);
    try {
      await postsApi.deletePost(post.id);
      toast.success("Post deleted");
      onDeleted?.(post.id);
    } catch (e: unknown) {
      toast.error((e as Error)?.message ?? "Could not delete");
    } finally {
      setBusy(false);
      setMenuOpen(false);
    }
  }

  return (
    <GlassCard role="article" className="overflow-hidden">
      <header className="flex items-center justify-between gap-3 px-4 pt-4">
        <button
          type="button"
          className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-xl text-left transition-colors hover:bg-[color:var(--ui-hover)]"
          onClick={() => navigate(`/profile/${post.author.id}`)}
        >
          <Avatar src={post.author.avatarUrl} alt={post.author.username} online={undefined} size="md" />
          <div className="min-w-0">
            <p className="truncate font-semibold">{post.author.username}</p>
            <p className="text-muted text-xs">
              {post.createdAt ? new Date(post.createdAt).toLocaleString() : ""}
            </p>
          </div>
        </button>
        {own && (
          <div className="relative">
            <motion.button
              type="button"
              aria-label="Post options"
              whileTap={{ scale: 0.94 }}
              className="rounded-xl p-2 hover:bg-[color:var(--ui-hover-strong)]"
              onClick={() => setMenuOpen((v) => !v)}
            >
              <MoreHorizontal className="h-5 w-5" />
            </motion.button>
            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="absolute right-0 z-20 mt-2 min-w-[160px] rounded-xl border border-[color:var(--ui-border)] bg-[color:var(--ui-dropdown-bg)] py-1 shadow-xl backdrop-blur-xl"
                >
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm text-rose-400 hover:bg-[color:var(--ui-hover-strong)]"
                    onClick={() => void remove()}
                    disabled={busy}
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </header>

      <Link to={`/posts/${post.id}`} className="block">
        <div className="relative mt-3 overflow-hidden border-y border-[color:var(--ui-border-muted)] bg-[color:var(--ui-caption-bg)]">
          <motion.img
            layoutId={`post-img-${post.id}`}
            src={post.imageUrl}
            alt=""
            className="aspect-square w-full object-cover sm:aspect-[4/5]"
          />
        </div>
      </Link>

      <div className="space-y-2 px-4 pb-4 pt-3">
        <div className="flex items-center gap-6">
          <div className="relative">
            <motion.button
              type="button"
              aria-label={liked ? "Unlike" : "Like"}
              disabled={busy}
              whileTap={{ scale: 0.85 }}
              onClick={() => void toggleLike()}
              className="relative flex min-h-11 min-w-11 items-center justify-center rounded-full hover:bg-[color:var(--ui-hover-strong)]"
            >
              <motion.span
                animate={{ scale: burst ? [1, 1.35, 1] : 1 }}
                transition={{ duration: 0.45 }}
              >
                <Heart
                  className={cn(
                    "h-7 w-7 transition-colors",
                    liked ? "fill-rose-500 text-rose-500" : "text-[var(--text-primary)]"
                  )}
                />
              </motion.span>
              <AnimatePresence>
                {burst && (
                  <motion.span
                    className="pointer-events-none absolute inset-0 flex items-center justify-center text-rose-400"
                    initial={{ scale: 0.5, opacity: 0.9 }}
                    animate={{ scale: 2.2, opacity: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.55 }}
                  >
                    <Heart className="h-8 w-8 fill-current" />
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            className="flex min-h-11 min-w-11 items-center justify-center rounded-full hover:bg-[color:var(--ui-hover-strong)]"
            aria-label="Comments"
            onClick={() => navigate(`/posts/${post.id}`)}
          >
            <MessageCircle className="h-7 w-7" />
          </motion.button>
        </div>
        <p className="text-sm font-semibold">{likesCount} likes</p>
        {post.caption && (
          <p className="text-sm leading-relaxed">
            <span className="font-semibold">{post.author.username}</span>{" "}
            <span className="text-muted font-normal">{post.caption}</span>
          </p>
        )}
      </div>
    </GlassCard>
  );
}
