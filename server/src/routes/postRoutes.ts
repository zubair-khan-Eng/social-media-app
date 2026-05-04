import { Router } from "express";
import type { Env } from "../config/env.js";
import { createAuthMiddleware } from "../middleware/authMiddleware.js";
import { createPostController } from "../controllers/postController.js";
import { createCommentController } from "../controllers/commentController.js";

export function createPostRoutes(env: Env): Router {
  const router = Router();
  const auth = createAuthMiddleware(env);
  const posts = createPostController(env);
  const comments = createCommentController();

  router.get("/feed", auth, posts.feed);
  router.get("/explore", auth, posts.explore);
  router.get("/search", auth, ...posts.search);
  router.get("/user/:userId", auth, posts.listByUser);

  router.post(
    "/",
    auth,
    posts.uploadMiddleware,
    ...posts.create
  );

  router.get("/:id", auth, posts.getById);
  router.put("/:id", auth, ...posts.update);
  router.delete("/:id", auth, posts.remove);
  router.post("/:id/like", auth, posts.like);
  router.delete("/:id/like", auth, posts.unlike);

  router.post("/:id/comments", auth, ...comments.create);
  router.get("/:id/comments", auth, comments.list);

  return router;
}
