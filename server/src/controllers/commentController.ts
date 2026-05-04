import type { Request, Response } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { Post } from "../models/Post.js";
import { Comment } from "../models/Comment.js";
import { Notification } from "../models/Notification.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { validateBody } from "../utils/validation.js";
import { AppError } from "../utils/AppError.js";

const createCommentSchema = z.object({
  text: z.string().min(1).max(2000).trim(),
});

const paginationQuery = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().min(1).max(100).optional(),
});

export function createCommentController() {
  return {
    create: [
      validateBody(createCommentSchema),
      asyncHandler(async (req: Request, res: Response) => {
        const { id: postId } = req.params;
        if (!mongoose.isValidObjectId(postId) || !req.userId) {
          throw new AppError("Invalid request", 400);
        }
        const { text } = req.body as z.infer<typeof createCommentSchema>;
        const post = await Post.findById(postId);
        if (!post) {
          throw new AppError("Post not found", 404);
        }
        const comment = await Comment.create({
          post: post._id,
          author: req.userId,
          text,
        });
        post.commentsCount = (post.commentsCount ?? 0) + 1;
        await post.save();

        const authorId = new mongoose.Types.ObjectId(String(post.author));
        if (!authorId.equals(req.userId)) {
          const notif = await Notification.create({
            recipient: authorId,
            actor: req.userId,
            type: "comment",
            post: post._id,
          });
          const io = req.app.get("io");
          io.to(`user:${String(authorId)}`).emit("notification", {
            id: String(notif._id),
            type: "comment",
            actorId: String(req.userId),
            postId: String(post._id),
            read: false,
            createdAt: notif.createdAt,
          });
        }

        const populated = await Comment.findById(comment._id)
          .populate<{ author: { _id: mongoose.Types.ObjectId; username: string; avatarUrl?: string } }>(
            "author",
            "username avatarUrl"
          )
          .orFail();
        const author = populated.author;
        res.status(201).json({
          comment: {
            id: String(populated._id),
            text: populated.text,
            createdAt: populated.createdAt,
            author: {
              id: String(author._id),
              username: author.username,
              avatarUrl: author.avatarUrl ?? "",
            },
          },
        });
      }),
    ],

    list: asyncHandler(async (req: Request, res: Response) => {
      const { id: postId } = req.params;
      if (!mongoose.isValidObjectId(postId)) {
        throw new AppError("Invalid post id", 400);
      }
      const q = paginationQuery.safeParse(req.query);
      const limit = q.success ? (q.data.limit ?? 30) : 30;
      const cursorStr = q.success ? q.data.cursor : undefined;
      const filter: Record<string, unknown> = { post: postId };
      if (cursorStr && mongoose.isValidObjectId(cursorStr)) {
        filter._id = { $lt: new mongoose.Types.ObjectId(cursorStr) };
      }
      const comments = await Comment.find(filter)
        .sort({ _id: -1 })
        .limit(limit + 1)
        .populate("author", "username avatarUrl")
        .lean();

      const hasMore = comments.length > limit;
      const slice = hasMore ? comments.slice(0, limit) : comments;
      const nextCursor = hasMore && slice.length ? String(slice[slice.length - 1]._id) : null;
      res.json({
        comments: slice.map((c) => {
          const a = c.author as unknown as {
            _id: mongoose.Types.ObjectId;
            username: string;
            avatarUrl?: string;
          };
          return {
            id: String(c._id),
            text: c.text,
            createdAt: c.createdAt,
            author: {
              id: String(a._id),
              username: a.username,
              avatarUrl: a.avatarUrl ?? "",
            },
          };
        }),
        nextCursor,
      });
    }),

    remove: asyncHandler(async (req: Request, res: Response) => {
      const { commentId } = req.params;
      if (!mongoose.isValidObjectId(commentId) || !req.userId) {
        throw new AppError("Invalid request", 400);
      }
      const comment = await Comment.findById(commentId);
      if (!comment) {
        throw new AppError("Comment not found", 404);
      }
      if (!comment.author.equals(req.userId)) {
        throw new AppError("Not authorized", 403);
      }
      await comment.deleteOne();
      await Post.updateOne({ _id: comment.post }, { $inc: { commentsCount: -1 } });
      res.json({ message: "Comment deleted" });
    }),
  };
}
