import { Router } from "express";
import rateLimit from "express-rate-limit";
import type { Env } from "../config/env.js";
import { createAuthMiddleware } from "../middleware/authMiddleware.js";
import { createAuthController } from "../controllers/authController.js";

export function createAuthRoutes(env: Env): Router {
  const router = Router();
  const auth = createAuthMiddleware(env);
  const ctrl = createAuthController(env);

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 50,
    standardHeaders: true,
    legacyHeaders: false,
  });

  router.post("/register", authLimiter, ...ctrl.register);
  router.post("/login", authLimiter, ...ctrl.login);
  router.get("/me", auth, ctrl.me);

  return router;
}
