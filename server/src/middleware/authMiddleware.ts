import type { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import type { Env } from "../config/env.js";
import { verifyToken } from "../utils/jwt.js";
import { AppError } from "../utils/AppError.js";

export function createAuthMiddleware(env: Env) {
  return function authMiddleware(req: Request, _res: Response, next: NextFunction): void {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      next(new AppError("Not authorized", 401, "NO_TOKEN"));
      return;
    }
    const token = header.slice(7);
    try {
      const { userId } = verifyToken(token, env.JWT_SECRET);
      req.userId = new mongoose.Types.ObjectId(userId);
      next();
    } catch {
      next(new AppError("Invalid or expired token", 401, "INVALID_TOKEN"));
    }
  };
}

export function createOptionalAuthMiddleware(env: Env) {
  return function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      next();
      return;
    }
    const token = header.slice(7);
    try {
      const { userId } = verifyToken(token, env.JWT_SECRET);
      req.userId = new mongoose.Types.ObjectId(userId);
    } catch {
      req.userId = undefined;
    }
    next();
  };
}
