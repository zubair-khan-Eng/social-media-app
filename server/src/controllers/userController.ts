import type { Request, Response } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import type { Env } from "../config/env.js";
import { User } from "../models/User.js";
import { Follow } from "../models/Follow.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { validateBody, validateQuery } from "../utils/validation.js";
import { AppError } from "../utils/AppError.js";
import { hashPassword, comparePassword } from "../utils/password.js";
import { uploadSingleImage } from "../middleware/upload.js";
import { uploadImageBuffer, deleteCloudinaryAsset, isCloudinaryConfigured } from "../utils/cloudinary.js";
import { escapeRegex } from "../utils/text.js";

const updateProfileSchema = z.object({
  username: z.string().min(2).max(32).trim().optional(),
  bio: z.string().max(500).optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128),
});

const searchQuerySchema = z.object({
  q: z.string().min(1).max(100),
  limit: z.coerce.number().min(1).max(50).optional(),
});

const suggestionsQuerySchema = z.object({
  limit: z.coerce.number().min(1).max(50).optional(),
});

function publicUser(u: {
  _id: unknown;
  username: string;
  email?: string;
  avatarUrl?: string;
  bio?: string;
  followersCount?: number;
  followingCount?: number;
  isOnline?: boolean;
  lastSeen?: Date;
  createdAt?: Date;
}) {
  return {
    id: String(u._id),
    username: u.username,
    ...(u.email !== undefined ? { email: u.email } : {}),
    avatarUrl: u.avatarUrl ?? "",
    bio: u.bio ?? "",
    followersCount: u.followersCount ?? 0,
    followingCount: u.followingCount ?? 0,
    isOnline: u.isOnline ?? false,
    lastSeen: u.lastSeen,
    createdAt: u.createdAt,
  };
}

export function createUserController(env: Env) {
  const uploadAvatar = uploadSingleImage.single("avatar");

  return {
    getById: asyncHandler(async (req: Request, res: Response) => {
      const { id } = req.params;
      if (!mongoose.isValidObjectId(id)) {
        throw new AppError("Invalid user id", 400);
      }
      const user = await User.findById(id);
      if (!user) {
        throw new AppError("User not found", 404);
      }
      let isFollowing = false;
      if (req.userId && String(req.userId) !== id) {
        const f = await Follow.findOne({ follower: req.userId, following: user._id });
        isFollowing = Boolean(f);
      }
      res.json({
        user: publicUser(user),
        isFollowing,
        isOwnProfile: req.userId ? String(req.userId) === id : false,
      });
    }),

    updateMe: [
      validateBody(updateProfileSchema),
      asyncHandler(async (req: Request, res: Response) => {
        const updates = req.body as z.infer<typeof updateProfileSchema>;
        const user = await User.findById(req.userId);
        if (!user) {
          throw new AppError("User not found", 404);
        }
        if (updates.username && updates.username !== user.username) {
          const taken = await User.findOne({ username: updates.username });
          if (taken) {
            throw new AppError("Username already taken", 409);
          }
          user.username = updates.username;
        }
        if (updates.bio !== undefined) {
          user.bio = updates.bio;
        }
        await user.save();
        res.json({ user: publicUser(user) });
      }),
    ],

    uploadAvatarMiddleware: uploadAvatar,

    updateAvatar: asyncHandler(async (req: Request, res: Response) => {
      if (!isCloudinaryConfigured(env)) {
        throw new AppError("Image upload is not configured on the server", 503);
      }
      const file = req.file;
      if (!file?.buffer) {
        throw new AppError("Avatar image is required", 400);
      }
      const user = await User.findById(req.userId);
      if (!user) {
        throw new AppError("User not found", 404);
      }
      if (user.avatarPublicId) {
        await deleteCloudinaryAsset(user.avatarPublicId).catch(() => undefined);
      }
      const { url, publicId } = await uploadImageBuffer(file.buffer, "avatars", {
        width: 400,
        crop: "fill",
        quality: "auto",
      });
      user.avatarUrl = url;
      user.avatarPublicId = publicId;
      await user.save();
      res.json({ user: publicUser(user) });
    }),

    changePassword: [
      validateBody(changePasswordSchema),
      asyncHandler(async (req: Request, res: Response) => {
        const { currentPassword, newPassword } = req.body as z.infer<typeof changePasswordSchema>;
        const user = await User.findById(req.userId).select("+password");
        if (!user) {
          throw new AppError("User not found", 404);
        }
        const ok = await comparePassword(currentPassword, user.password);
        if (!ok) {
          throw new AppError("Current password is incorrect", 400);
        }
        user.password = await hashPassword(newPassword);
        await user.save();
        res.json({ message: "Password updated" });
      }),
    ],

    searchUsers: [
      validateQuery(searchQuerySchema),
      asyncHandler(async (req: Request, res: Response) => {
        const { q, limit } = req.query as unknown as z.infer<typeof searchQuerySchema>;
        const lim = limit ?? 20;
        const rx = new RegExp(escapeRegex(q), "i");
        const users = await User.find({ username: rx })
          .select("username avatarUrl bio followersCount followingCount isOnline lastSeen createdAt")
          .limit(lim)
          .lean();
        res.json({
          users: users.map((u) =>
            publicUser({
              ...u,
              _id: u._id,
            } as Parameters<typeof publicUser>[0])
          ),
        });
      }),
    ],

    suggestedUsers: [
      validateQuery(suggestionsQuerySchema),
      asyncHandler(async (req: Request, res: Response) => {
        if (!req.userId) {
          throw new AppError("Unauthorized", 401);
        }
        const { limit } = req.query as unknown as z.infer<typeof suggestionsQuerySchema>;
        const lim = limit ?? 20;
        const followingRows = await Follow.find({ follower: req.userId }).select("following").lean();
        const excludeIds = [req.userId, ...followingRows.map((r) => r.following)];
        let users = await User.find({ _id: { $nin: excludeIds } })
          .select("username avatarUrl bio followersCount followingCount isOnline lastSeen createdAt")
          .sort({ followersCount: -1, createdAt: -1 })
          .limit(lim)
          .lean();
        if (users.length === 0) {
          users = await User.find({ _id: { $ne: req.userId } })
            .select("username avatarUrl bio followersCount followingCount isOnline lastSeen createdAt")
            .sort({ followersCount: -1, createdAt: -1 })
            .limit(lim)
            .lean();
        }
        res.json({
          users: users.map((u) =>
            publicUser({
              ...u,
              _id: u._id,
            } as Parameters<typeof publicUser>[0])
          ),
        });
      }),
    ],

    follow: asyncHandler(async (req: Request, res: Response) => {
      const { id } = req.params;
      if (!mongoose.isValidObjectId(id) || !req.userId) {
        throw new AppError("Invalid request", 400);
      }
      if (String(req.userId) === id) {
        throw new AppError("Cannot follow yourself", 400);
      }
      const target = await User.findById(id);
      if (!target) {
        throw new AppError("User not found", 404);
      }
      const existing = await Follow.findOne({ follower: req.userId, following: target._id });
      if (existing) {
        res.json({ following: true });
        return;
      }
      await Follow.create({ follower: req.userId, following: target._id });
      await User.updateOne({ _id: req.userId }, { $inc: { followingCount: 1 } });
      await User.updateOne({ _id: target._id }, { $inc: { followersCount: 1 } });

      const { Notification } = await import("../models/Notification.js");
      const notif = await Notification.create({
        recipient: target._id,
        actor: req.userId,
        type: "follow",
      });
      const io = req.app.get("io");
      io.to(`user:${id}`).emit("notification", {
        id: String(notif._id),
        type: "follow",
        actorId: String(req.userId),
        read: false,
        createdAt: notif.createdAt,
      });

      res.status(201).json({ following: true });
    }),

    unfollow: asyncHandler(async (req: Request, res: Response) => {
      const { id } = req.params;
      if (!mongoose.isValidObjectId(id) || !req.userId) {
        throw new AppError("Invalid request", 400);
      }
      const target = await User.findById(id);
      if (!target) {
        throw new AppError("User not found", 404);
      }
      const removed = await Follow.findOneAndDelete({
        follower: req.userId,
        following: target._id,
      });
      if (removed) {
        await User.updateOne({ _id: req.userId }, { $inc: { followingCount: -1 } });
        await User.updateOne({ _id: target._id }, { $inc: { followersCount: -1 } });
      }
      res.json({ following: false });
    }),

    followers: asyncHandler(async (req: Request, res: Response) => {
      const { id } = req.params;
      if (!mongoose.isValidObjectId(id)) {
        throw new AppError("Invalid user id", 400);
      }
      const follows = await Follow.find({ following: id }).populate<{ follower: typeof User.prototype }>(
        "follower",
        "username avatarUrl bio followersCount followingCount isOnline lastSeen createdAt"
      );
      res.json({
        users: follows.map((f) =>
          publicUser({
            ...(f.follower as unknown as Parameters<typeof publicUser>[0]),
            _id: (f.follower as { _id: unknown })._id,
          })
        ),
      });
    }),

    following: asyncHandler(async (req: Request, res: Response) => {
      const { id } = req.params;
      if (!mongoose.isValidObjectId(id)) {
        throw new AppError("Invalid user id", 400);
      }
      const follows = await Follow.find({ follower: id }).populate<{ following: typeof User.prototype }>(
        "following",
        "username avatarUrl bio followersCount followingCount isOnline lastSeen createdAt"
      );
      res.json({
        users: follows.map((f) =>
          publicUser({
            ...(f.following as unknown as Parameters<typeof publicUser>[0]),
            _id: (f.following as { _id: unknown })._id,
          })
        ),
      });
    }),

  };
}
