import type { Request, Response } from "express";
import mongoose from "mongoose";
import { Notification } from "../models/Notification.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { AppError } from "../utils/AppError.js";

export function createNotificationController() {
  return {
    list: asyncHandler(async (req: Request, res: Response) => {
      const limit = Math.min(Number(req.query.limit) || 30, 100);
      const cursor = req.query.cursor as string | undefined;
      const filter: Record<string, unknown> = { recipient: req.userId };
      if (cursor && mongoose.isValidObjectId(cursor)) {
        filter._id = { $lt: new mongoose.Types.ObjectId(cursor) };
      }
      const items = await Notification.find(filter)
        .sort({ _id: -1 })
        .limit(limit + 1)
        .populate("actor", "username avatarUrl")
        .populate("post", "imageUrl caption")
        .lean();

      const hasMore = items.length > limit;
      const slice = hasMore ? items.slice(0, limit) : items;
      const nextCursor = hasMore && slice.length ? String(slice[slice.length - 1]._id) : null;

      type ActorPop = { _id: mongoose.Types.ObjectId; username: string; avatarUrl?: string };
      type PostPop = { _id: mongoose.Types.ObjectId; imageUrl: string; caption?: string };

      res.json({
        notifications: slice.map((n) => {
          const actor = n.actor as ActorPop | mongoose.Types.ObjectId | null | undefined;
          const post = n.post as PostPop | mongoose.Types.ObjectId | null | undefined;
          const actorObj =
            actor && typeof actor === "object" && "username" in actor
              ? {
                  id: String(actor._id),
                  username: actor.username,
                  avatarUrl: actor.avatarUrl ?? "",
                }
              : null;
          const postObj =
            post && typeof post === "object" && "imageUrl" in post
              ? {
                  id: String(post._id),
                  imageUrl: post.imageUrl,
                  caption: post.caption ?? "",
                }
              : null;
          return {
            id: String(n._id),
            type: n.type,
            read: n.read,
            createdAt: n.createdAt,
            actor: actorObj,
            post: postObj,
          };
        }),
        nextCursor,
      });
    }),

    readAll: asyncHandler(async (req: Request, res: Response) => {
      await Notification.updateMany({ recipient: req.userId, read: false }, { read: true });
      res.json({ message: "All marked read" });
    }),

    readOne: asyncHandler(async (req: Request, res: Response) => {
      const { id } = req.params;
      if (!mongoose.isValidObjectId(id)) {
        throw new AppError("Invalid id", 400);
      }
      const n = await Notification.findOneAndUpdate(
        { _id: id, recipient: req.userId },
        { read: true },
        { new: true }
      );
      if (!n) {
        throw new AppError("Notification not found", 404);
      }
      res.json({ notification: { id: String(n._id), read: true } });
    }),
  };
}
