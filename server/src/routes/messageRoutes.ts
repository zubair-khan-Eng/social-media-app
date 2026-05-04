import { Router } from "express";
import type { Env } from "../config/env.js";
import { createAuthMiddleware } from "../middleware/authMiddleware.js";
import { createMessageController } from "../controllers/messageController.js";

export function createMessageRoutes(env: Env): Router {
  const router = Router();
  const auth = createAuthMiddleware(env);
  const ctrl = createMessageController();

  router.get("/conversations", auth, ctrl.listConversations);
  router.post("/conversations", auth, ...ctrl.startOrGet);
  router.get("/conversations/:id/messages", auth, ctrl.getMessages);
  router.post("/conversations/:id/messages", auth, ...ctrl.send);

  return router;
}
