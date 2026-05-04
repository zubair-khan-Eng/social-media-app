import { Router } from "express";
import { createAuthMiddleware } from "../middleware/authMiddleware.js";
import type { Env } from "../config/env.js";
import { createCommentController } from "../controllers/commentController.js";

export function createCommentRoutes(env: Env): Router {
  const router = Router();
  const auth = createAuthMiddleware(env);
  const comments = createCommentController();

  router.delete("/:commentId", auth, comments.remove);

  return router;
}
