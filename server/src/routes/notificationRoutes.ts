import { Router } from "express";
import type { Env } from "../config/env.js";
import { createAuthMiddleware } from "../middleware/authMiddleware.js";
import { createNotificationController } from "../controllers/notificationController.js";

export function createNotificationRoutes(env: Env): Router {
  const router = Router();
  const auth = createAuthMiddleware(env);
  const ctrl = createNotificationController();

  router.get("/", auth, ctrl.list);
  router.put("/read-all", auth, ctrl.readAll);
  router.put("/:id/read", auth, ctrl.readOne);

  return router;
}
