import type { Server as HttpServer } from "http";
import jwt from "jsonwebtoken";
import { Server, type Socket } from "socket.io";
import mongoose from "mongoose";
import type { Env } from "../config/env.js";
import { corsOriginConfig, listClientOrigins } from "../config/corsOrigins.js";
import { User } from "../models/User.js";
import { Conversation } from "../models/Conversation.js";

export function attachSocket(httpServer: HttpServer, env: Env): Server {
  const clientOrigins = listClientOrigins(env.CLIENT_URL);
  const io = new Server(httpServer, {
    cors: {
      origin: corsOriginConfig(clientOrigins),
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  io.use((socket, next) => {
    const token =
      (socket.handshake.auth?.token as string | undefined) ||
      (typeof socket.handshake.query.token === "string" ? socket.handshake.query.token : undefined);
    if (!token) {
      next(new Error("Unauthorized"));
      return;
    }
    try {
      const payload = jwt.verify(token, env.JWT_SECRET) as { userId: string };
      socket.data.userId = payload.userId;
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });

  io.on("connection", async (socket: Socket) => {
    const userId = socket.data.userId as string;
    const userObjectId = new mongoose.Types.ObjectId(userId);

    await User.findByIdAndUpdate(userObjectId, { isOnline: true, lastSeen: new Date() });
    await socket.join(`user:${userId}`);
    await notifyConversationPartners(io, userObjectId, userId, true);

    socket.on("join_conversation", async (conversationId: string, cb?: (err?: string) => void) => {
      try {
        const conv = await Conversation.findById(conversationId);
        if (!conv?.participants.some((p) => String(p) === userId)) {
          cb?.("Forbidden");
          return;
        }
        await socket.join(`conversation:${conversationId}`);
        cb?.();
      } catch {
        cb?.("Failed");
      }
    });

    socket.on("leave_conversation", (conversationId: string) => {
      void socket.leave(`conversation:${conversationId}`);
    });

    socket.on("typing", async (payload: { conversationId: string; typing: boolean }) => {
      socket.to(`conversation:${payload.conversationId}`).emit("typing", {
        conversationId: payload.conversationId,
        userId,
        typing: payload.typing,
      });
    });

    socket.on("disconnect", async () => {
      await User.findByIdAndUpdate(userObjectId, {
        isOnline: false,
        lastSeen: new Date(),
      });
      await notifyConversationPartners(io, userObjectId, userId, false);
    });
  });

  return io;
}

async function notifyConversationPartners(
  io: Server,
  userObjectId: mongoose.Types.ObjectId,
  userId: string,
  isOnline: boolean
): Promise<void> {
  const convs = await Conversation.find({ participants: userObjectId }).select("participants").lean();
  const partnerIds = new Set<string>();
  for (const c of convs) {
    for (const p of c.participants) {
      const id = String(p);
      if (id !== userId) partnerIds.add(id);
    }
  }
  for (const pid of partnerIds) {
    io.to(`user:${pid}`).emit("presence:update", { userId, isOnline });
  }
}
