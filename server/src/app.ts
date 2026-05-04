import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import type { Env } from "./config/env.js";
import { corsOriginConfig, listClientOrigins } from "./config/corsOrigins.js";
import { errorMiddleware } from "./middleware/errorMiddleware.js";
import { notFound } from "./middleware/notFound.js";
import { createAuthRoutes } from "./routes/authRoutes.js";
import { createUserRoutes } from "./routes/userRoutes.js";
import { createPostRoutes } from "./routes/postRoutes.js";
import { createCommentRoutes } from "./routes/commentRoutes.js";
import { createNotificationRoutes } from "./routes/notificationRoutes.js";
import { createMessageRoutes } from "./routes/messageRoutes.js";

export function createApp(env: Env): express.Application {
  const app = express();

  const clientOrigins = listClientOrigins(env.CLIENT_URL);
  app.use(
    cors({
      origin: corsOriginConfig(clientOrigins),
      credentials: true,
    })
  );
  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
  app.use(express.json({ limit: "1mb" }));
  if (env.NODE_ENV === "development") {
    app.use(morgan("dev"));
  }

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.use("/api/auth", createAuthRoutes(env));
  app.use("/api/users", createUserRoutes(env));
  app.use("/api/posts", createPostRoutes(env));
  app.use("/api/comments", createCommentRoutes(env));
  app.use("/api/notifications", createNotificationRoutes(env));
  app.use("/api/messages", createMessageRoutes(env));

  app.use(notFound);
  app.use(errorMiddleware);

  return app;
}
