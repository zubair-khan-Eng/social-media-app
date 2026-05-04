import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { motion } from "framer-motion";
import { GlassCard } from "../components/ui/GlassCard";
import { Button } from "../components/ui/Button";
import * as postsApi from "../api/posts";

export function CreatePostPage(): React.ReactElement {
  const navigate = useNavigate();
  const [caption, setCaption] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  function onPick(f: FileList | null): void {
    const img = f?.[0];
    if (!img) return;
    setFile(img);
    setPreview(URL.createObjectURL(img));
  }

  async function submit(): Promise<void> {
    if (!file) {
      toast.error("Choose an image");
      return;
    }
    setSubmitting(true);
    try {
      const { post } = await postsApi.createPost(caption, file);
      toast.success("Post published!");
      navigate(`/posts/${post.id}`, { replace: true });
    } catch (e: unknown) {
      toast.error((e as Error)?.message ?? "Could not create post");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6 pb-10">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">New post</h1>
        <p className="text-muted text-sm">Share a moment with your network</p>
      </header>

      <GlassCard className="space-y-6 p-6">
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => onPick(e.target.files)}
        />
        <motion.button
          type="button"
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          onClick={() => inputRef.current?.click()}
          className="flex aspect-video w-full items-center justify-center overflow-hidden rounded-2xl border border-dashed border-[color:var(--ui-border-dashed)] bg-[color:var(--ui-upload-box-bg)]"
        >
          {preview ? (
            <img src={preview} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="text-muted text-sm font-medium">Tap to upload image</span>
          )}
        </motion.button>

        <div>
          <label className="mb-2 block text-sm font-medium">Caption</label>
          <textarea
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            rows={4}
            maxLength={2000}
            placeholder="Write a caption…"
            className="nebula-field-textarea"
          />
        </div>

        <Button
          type="button"
          className="w-full"
          disabled={submitting || !file}
          onClick={() => void submit()}
        >
          {submitting ? "Publishing…" : "Publish"}
        </Button>
      </GlassCard>
    </div>
  );
}
