import type { Request, Response } from "express";
import { z } from "zod";
import type { Env } from "../config/env.js";
import { User } from "../models/User.js";
import { hashPassword, comparePassword } from "../utils/password.js";
import { signToken } from "../utils/jwt.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { validateBody } from "../utils/validation.js";
import { AppError } from "../utils/AppError.js";

const registerSchema = z.object({
  username: z.string().min(2).max(32).trim(),
  email: z.string().email().trim(),
  password: z.string().min(8).max(128),
});

const loginSchema = z.object({
  email: z.string().email().trim(),
  password: z.string().min(1),
});

function publicUser(u: {
  _id: unknown;
  username: string;
  email: string;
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
    email: u.email,
    avatarUrl: u.avatarUrl ?? "",
    bio: u.bio ?? "",
    followersCount: u.followersCount ?? 0,
    followingCount: u.followingCount ?? 0,
    isOnline: u.isOnline ?? false,
    lastSeen: u.lastSeen,
    createdAt: u.createdAt,
  };
}

export function createAuthController(env: Env) {
  return {
    register: [
      validateBody(registerSchema),
      asyncHandler(async (req: Request, res: Response) => {
        const { username, email, password } = req.body as z.infer<typeof registerSchema>;
        const exists = await User.findOne({ $or: [{ email }, { username }] });
        if (exists) {
          throw new AppError("Email or username already taken", 409, "DUPLICATE");
        }
        const hashed = await hashPassword(password);
        const user = await User.create({
          username,
          email,
          password: hashed,
        });
        const token = signToken(user._id, env.JWT_SECRET, env.JWT_EXPIRES_IN);
        res.status(201).json({
          token,
          user: publicUser(user),
        });
      }),
    ],

    login: [
      validateBody(loginSchema),
      asyncHandler(async (req: Request, res: Response) => {
        const { email, password } = req.body as z.infer<typeof loginSchema>;
        const user = await User.findOne({ email }).select("+password");
        if (!user) {
          throw new AppError("Invalid email or password", 401, "INVALID_CREDENTIALS");
        }
        const ok = await comparePassword(password, user.password);
        if (!ok) {
          throw new AppError("Invalid email or password", 401, "INVALID_CREDENTIALS");
        }
        const token = signToken(user._id, env.JWT_SECRET, env.JWT_EXPIRES_IN);
        const plain = user.toObject();
        delete (plain as { password?: string }).password;
        res.json({
          token,
          user: publicUser(plain as Parameters<typeof publicUser>[0]),
        });
      }),
    ],

    me: asyncHandler(async (req: Request, res: Response) => {
      const user = await User.findById(req.userId);
      if (!user) {
        throw new AppError("User not found", 404);
      }
      res.json({ user: publicUser(user) });
    }),
  };
}
