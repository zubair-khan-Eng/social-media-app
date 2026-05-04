import type { Request, Response } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import type { Env } from "../config/env.js";
import { Post } from "../models/Post.js";
import { Follow } from "../models/Follow.js";
import { Comment } from "../models/Comment.js";
import { Notification } from "../models/Notification.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { validateBody } from "../utils/validation.js";
import { AppError } from "../utils/AppError.js";
import { uploadSingleImage } from "../middleware/upload.js";
import {
  uploadImageBuffer,
  deleteCloudinaryAsset,
  isCloudinaryConfigured,
} from "../utils/cloudinary.js";
import { escapeRegex } from "../utils/text.js";
import { validateQuery } from "../utils/validation.js";

const createPostSchema = z.object({
  caption: z.string().max(2000).optional().default(""),
});

const updatePostSchema = z.object({
  caption: z.string().max(2000),
});

const paginationQuery = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().min(1).max(50).optional(),
});

const searchQuerySchema = z.object({
  q: z.string().min(1).max(100),
  limit: z.coerce.number().min(1).max(50).optional(),
});

function parsePagination(req: Request): { cursor?: mongoose.Types.ObjectId; limit: number } {
  const q = paginationQuery.safeParse(req.query);
  if (!q.success) {
    return { limit: 15 };
  }
  const limit = q.data.limit ?? 15;
  const cursorStr = q.data.cursor;
  let cursor: mongoose.Types.ObjectId | undefined;
  if (cursorStr && mongoose.isValidObjectId(cursorStr)) {
    cursor = new mongoose.Types.ObjectId(cursorStr);
  }
  return { cursor, limit };
}

function formatPost(
  p: InstanceType<typeof Post> | Record<string, unknown>,
  currentUserId?: mongoose.Types.ObjectId
) {
  const doc = p as {
    _id: unknown;
    author: { _id: unknown; username?: string; avatarUrl?: string };
    caption?: string;
    imageUrl: string;
    imagePublicId?: string;
    likes?: mongoose.Types.ObjectId[];
    commentsCount?: number;
    createdAt?: Date;
    updatedAt?: Date;
  };
  const likes = (doc.likes ?? []) as mongoose.Types.ObjectId[];
  const liked =
    currentUserId !== undefined && likes.some((id) => id.equals(currentUserId));
  return {
    id: String(doc._id),
    caption: doc.caption ?? "",
    imageUrl: doc.imageUrl,
    imagePublicId: doc.imagePublicId ?? "",
    likesCount: likes.length,
    liked,
    commentsCount: doc.commentsCount ?? 0,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
    author: {
      id: String(doc.author._id),
      username: doc.author.username,
      avatarUrl: doc.author.avatarUrl ?? "",
    },
  };
}

export function createPostController(env: Env) {
  const uploadPostImage = uploadSingleImage.single("image");

  return {
    uploadMiddleware: uploadPostImage,

    create: [
      validateBody(createPostSchema),
      asyncHandler(async (req: Request, res: Response) => {
        if (!isCloudinaryConfigured(env)) {
          throw new AppError("Image upload is not configured on the server", 503);
        }
        const file = req.file;
        if (!file?.buffer) {
          throw new AppError("Post image is required", 400);
        }
        const { caption } = req.body as z.infer<typeof createPostSchema>;
        const { url, publicId } = await uploadImageBuffer(file.buffer, "posts", {
          width: 1600,
          crop: "limit",
          quality: "auto",
        });
        const post = await Post.create({
          author: req.userId,
          caption: caption ?? "",
          imageUrl: url,
          imagePublicId: publicId,
          likes: [],
        });
        const populated = await Post.findById(post._id)
          .populate("author", "username avatarUrl")
          .orFail();
        res.status(201).json({ post: formatPost(populated, req.userId) });
      }),
    ],

    feed: asyncHandler(async (req: Request, res: Response) => {
      const { cursor, limit } = parsePagination(req);
      const me = req.userId!;
      const following = await Follow.find({ follower: me }).distinct("following");
      const authorIds = [...following.map((id) => new mongoose.Types.ObjectId(String(id))), me];
      const filter: Record<string, unknown> = {
        author: { $in: authorIds },
      };
      if (cursor) {
        filter._id = { $lt: cursor };
      }
      const posts = await Post.find(filter)
        .sort({ _id: -1 })
        .limit(limit + 1)
        .populate("author", "username avatarUrl")
        .lean();

      const hasMore = posts.length > limit;
      const slice = hasMore ? posts.slice(0, limit) : posts;
      const nextCursor = hasMore && slice.length ? String(slice[slice.length - 1]._id) : null;
      res.json({
        posts: slice.map((p) => formatPost(p as Parameters<typeof formatPost>[0], me)),
        nextCursor,
      });
    }),

    explore: asyncHandler(async (req: Request, res: Response) => {
      const { cursor, limit } = parsePagination(req);
      const filter: Record<string, unknown> = {};
      if (cursor) {
        filter._id = { $lt: cursor };
      }
      const posts = await Post.find(filter)
        .sort({ _id: -1 })
        .limit(limit + 1)
        .populate("author", "username avatarUrl")
        .lean();
      const hasMore = posts.length > limit;
      const slice = hasMore ? posts.slice(0, limit) : posts;
      const nextCursor = hasMore && slice.length ? String(slice[slice.length - 1]._id) : null;
      res.json({
        posts: slice.map((p) =>
          formatPost(p as Parameters<typeof formatPost>[0], req.userId)
        ),
        nextCursor,
      });
    }),

    getById: asyncHandler(async (req: Request, res: Response) => {
      const { id } = req.params;
      if (!mongoose.isValidObjectId(id)) {
        throw new AppError("Invalid post id", 400);
      }
      const post = await Post.findById(id).populate("author", "username avatarUrl").orFail(
        new AppError("Post not found", 404)
      );
      res.json({ post: formatPost(post, req.userId) });
    }),

    update: [
      validateBody(updatePostSchema),
      asyncHandler(async (req: Request, res: Response) => {
        const { id } = req.params;
        if (!mongoose.isValidObjectId(id)) {
          throw new AppError("Invalid post id", 400);
        }
        const { caption } = req.body as z.infer<typeof updatePostSchema>;
        const post = await Post.findOne({ _id: id, author: req.userId });
        if (!post) {
          throw new AppError("Post not found or not authorized", 404);
        }
        post.caption = caption;
        await post.save();
        const populated = await Post.findById(post._id)
          .populate("author", "username avatarUrl")
          .orFail();
        res.json({ post: formatPost(populated, req.userId) });
      }),
    ],

    remove: asyncHandler(async (req: Request, res: Response) => {
      const { id } = req.params;
      if (!mongoose.isValidObjectId(id)) {
        throw new AppError("Invalid post id", 400);
      }
      const post = await Post.findOneAndDelete({ _id: id, author: req.userId });
      if (!post) {
        throw new AppError("Post not found or not authorized", 404);
      }
      if (post.imagePublicId && isCloudinaryConfigured(env)) {
        await deleteCloudinaryAsset(post.imagePublicId).catch(() => undefined);
      }
      await Comment.deleteMany({ post: post._id });
      await Notification.deleteMany({ post: post._id });
      res.json({ message: "Post deleted" });
    }),

    like: asyncHandler(async (req: Request, res: Response) => {
      const { id } = req.params;
      if (!mongoose.isValidObjectId(id) || !req.userId) {
        throw new AppError("Invalid request", 400);
      }
      const post = await Post.findById(id).populate("author", "_id");
      if (!post) {
        throw new AppError("Post not found", 404);
      }
      const already = post.likes.some((uid) => uid.equals(req.userId));
      if (!already) {
        post.likes.push(req.userId);
        await post.save();
        const authorId = (post.author as { _id: mongoose.Types.ObjectId })._id;
        if (!authorId.equals(req.userId)) {
          const notif = await Notification.create({
            recipient: authorId,
            actor: req.userId,
            type: "like",
            post: post._id,
          });
          const io = req.app.get("io");
          io.to(`user:${String(authorId)}`).emit("notification", {
            id: String(notif._id),
            type: "like",
            actorId: String(req.userId),
            postId: String(post._id),
            read: false,
            createdAt: notif.createdAt,
          });
        }
      }
      const populated = await Post.findById(post._id)
        .populate("author", "username avatarUrl")
        .orFail();
      res.json({ post: formatPost(populated, req.userId) });
    }),

    unlike: asyncHandler(async (req: Request, res: Response) => {
      const { id } = req.params;
      if (!mongoose.isValidObjectId(id) || !req.userId) {
        throw new AppError("Invalid request", 400);
      }
      const post = await Post.findById(id);
      if (!post) {
        throw new AppError("Post not found", 404);
      }
      post.likes = post.likes.filter((uid) => !uid.equals(req.userId));
      await post.save();
      const populated = await Post.findById(post._id)
        .populate("author", "username avatarUrl")
        .orFail();
      res.json({ post: formatPost(populated, req.userId) });
    }),

    search: [
      validateQuery(searchQuerySchema),
      asyncHandler(async (req: Request, res: Response) => {
        const { q, limit } = req.query as unknown as z.infer<typeof searchQuerySchema>;
        const lim = limit ?? 20;
        const rx = new RegExp(escapeRegex(q), "i");
        const posts = await Post.find({ caption: rx })
          .sort({ createdAt: -1 })
          .limit(lim)
          .populate("author", "username avatarUrl")
          .lean();
        res.json({
          posts: posts.map((p) => formatPost(p as Parameters<typeof formatPost>[0], req.userId)),
        });
      }),
    ],

    listByUser: asyncHandler(async (req: Request, res: Response) => {
      const { userId } = req.params;
      if (!mongoose.isValidObjectId(userId)) {
        throw new AppError("Invalid user id", 400);
      }
      const { cursor, limit } = parsePagination(req);
      const filter: Record<string, unknown> = { author: userId };
      if (cursor) {
        filter._id = { $lt: cursor };
      }
      const posts = await Post.find(filter)
        .sort({ _id: -1 })
        .limit(limit + 1)
        .populate("author", "username avatarUrl")
        .lean();
      const hasMore = posts.length > limit;
      const slice = hasMore ? posts.slice(0, limit) : posts;
      const nextCursor = hasMore && slice.length ? String(slice[slice.length - 1]._id) : null;
      res.json({
        posts: slice.map((p) => formatPost(p as Parameters<typeof formatPost>[0], req.userId)),
        nextCursor,
      });
    }),
  };
}
