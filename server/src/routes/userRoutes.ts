import { Router } from "express";
import type { Env } from "../config/env.js";
import { createAuthMiddleware, createOptionalAuthMiddleware } from "../middleware/authMiddleware.js";
import { createUserController } from "../controllers/userController.js";

export function createUserRoutes(env: Env): Router {
  const router = Router();
  const auth = createAuthMiddleware(env);
  const optionalAuth = createOptionalAuthMiddleware(env);
  const ctrl = createUserController(env);

  router.get("/search", auth, ...ctrl.searchUsers);
  router.get("/suggestions", auth, ...ctrl.suggestedUsers);
  router.put("/me", auth, ...ctrl.updateMe);
  router.put(
    "/me/avatar",
    auth,
    ctrl.uploadAvatarMiddleware,
    ctrl.updateAvatar
  );
  router.put("/me/password", auth, ...ctrl.changePassword);
  router.post("/:id/follow", auth, ctrl.follow);
  router.delete("/:id/follow", auth, ctrl.unfollow);
  router.get("/:id/followers", ctrl.followers);
  router.get("/:id/following", ctrl.following);
  router.get("/:id", optionalAuth, ctrl.getById);

  return router;
}
