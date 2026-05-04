import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import toast from "react-hot-toast";
import * as postsApi from "../api/posts";
import * as commentsApi from "../api/comments";
import type { PostCard as PostType } from "../types";
import { PostCard } from "../components/post/PostCard";
import { GlassCard } from "../components/ui/GlassCard";
import { Avatar } from "../components/ui/Avatar";
import { Button } from "../components/ui/Button";
import { PostCardSkeleton } from "../components/ui/Skeleton";
import { useAuth } from "../hooks/useAuth";

export function PostDetailPage(): React.ReactElement {
  const { postId } = useParams<{ postId: string }>();
  const { user } = useAuth();
  const [post, setPost] = useState<PostType | null>(null);
  const [comments, setComments] = useState<commentsApi.CommentDto[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!postId) return;
    let cancelled = false;
    void (async (): Promise<void> => {
      setLoading(true);
      try {
        const [p, c] = await Promise.all([
          postsApi.getPost(postId),
          commentsApi.getComments(postId),
        ]);
        if (!cancelled) {
          setPost(p.post);
          setComments(c.comments);
        }
      } catch (e: unknown) {
        toast.error((e as Error)?.message ?? "Could not load post");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [postId]);

  async function sendComment(): Promise<void> {
    if (!postId || !text.trim()) return;
    setSubmitting(true);
    try {
      const { comment } = await commentsApi.addComment(postId, text.trim());
      setComments((prev) => [...prev, comment]);
      setText("");
      if (post) {
        setPost({ ...post, commentsCount: post.commentsCount + 1 });
      }
    } catch (e: unknown) {
      toast.error((e as Error)?.message ?? "Could not comment");
    } finally {
      setSubmitting(false);
    }
  }

  async function deleteComment(id: string): Promise<void> {
    try {
      await commentsApi.deleteComment(id);
      setComments((c) => c.filter((x) => x.id !== id));
      if (post) {
        setPost({ ...post, commentsCount: Math.max(0, post.commentsCount - 1) });
      }
    } catch (e: unknown) {
      toast.error((e as Error)?.message ?? "Could not delete");
    }
  }

  if (loading || !post) {
    return (
      <div className="space-y-6">
        <PostCardSkeleton />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-10">
      <PostCard post={post} onUpdated={setPost} />
      <GlassCard className="p-4">
        <h2 className="mb-4 text-lg font-semibold">Comments</h2>
        <div className="space-y-4">
          {[...comments].reverse().map((c) => (
            <div key={c.id} className="flex gap-3">
              <Avatar src={c.author.avatarUrl} alt={c.author.username} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold">{c.author.username}</p>
                  {user?.id === c.author.id && (
                    <button
                      type="button"
                      className="text-xs text-rose-400 hover:underline"
                      onClick={() => void deleteComment(c.id)}
                    >
                      Delete
                    </button>
                  )}
                </div>
                <p className="text-muted text-sm leading-relaxed">{c.text}</p>
              </div>
            </div>
          ))}
          {comments.length === 0 && (
            <p className="text-muted text-sm">No comments yet. Say something nice.</p>
          )}
        </div>
        <div className="mt-6 flex gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Add a comment…"
            className="nebula-field-compact"
            maxLength={2000}
          />
          <Button type="button" disabled={submitting || !text.trim()} onClick={() => void sendComment()}>
            Post
          </Button>
        </div>
      </GlassCard>
    </div>
  );
}
