import type { Request, Response } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { Conversation } from "../models/Conversation.js";
import { Message } from "../models/Message.js";
import { User } from "../models/User.js";
import { Notification } from "../models/Notification.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { validateBody } from "../utils/validation.js";
import { AppError } from "../utils/AppError.js";

const startConversationSchema = z.object({
  userId: z.string().min(1),
});

const sendMessageSchema = z.object({
  text: z.string().min(1).max(5000).trim(),
});

function sortPair(a: mongoose.Types.ObjectId, b: mongoose.Types.ObjectId): mongoose.Types.ObjectId[] {
  const sa = a.toString();
  const sb = b.toString();
  return sa < sb ? [a, b] : [b, a];
}

export function createMessageController() {
  return {
    listConversations: asyncHandler(async (req: Request, res: Response) => {
      const list = await Conversation.find({ participants: req.userId })
        .sort({ lastMessageAt: -1 })
        .populate<{ participants: Array<{ _id: unknown; username: string; avatarUrl?: string; isOnline?: boolean }> }>(
          "participants",
          "username avatarUrl isOnline lastSeen"
        )
        .lean();

      const out = await Promise.all(
        list.map(async (c) => {
          const other = c.participants.find((p) => String(p._id) !== String(req.userId));
          const lastMsg = await Message.findOne({ conversation: c._id })
            .sort({ createdAt: -1 })
            .populate<{ sender: { _id: mongoose.Types.ObjectId; username: string } }>(
              "sender",
              "username"
            )
            .lean();
          return {
            id: String(c._id),
            lastMessageAt: c.lastMessageAt,
            otherUser: other
              ? {
                  id: String(other._id),
                  username: other.username,
                  avatarUrl: other.avatarUrl ?? "",
                  isOnline: other.isOnline ?? false,
                }
              : null,
            lastMessage: lastMsg
              ? {
                  text: lastMsg.text,
                  senderId: String(lastMsg.sender._id),
                  createdAt: lastMsg.createdAt,
                }
              : null,
          };
        })
      );
      res.json({ conversations: out });
    }),

    startOrGet: [
      validateBody(startConversationSchema),
      asyncHandler(async (req: Request, res: Response) => {
        const { userId: otherId } = req.body as z.infer<typeof startConversationSchema>;
        if (!mongoose.isValidObjectId(otherId)) {
          throw new AppError("Invalid user id", 400);
        }
        if (String(otherId) === String(req.userId)) {
          throw new AppError("Cannot message yourself", 400);
        }
        const other = await User.findById(otherId);
        if (!other) {
          throw new AppError("User not found", 404);
        }
        const [p1, p2] = sortPair(req.userId!, other._id as mongoose.Types.ObjectId);
        let conv = await Conversation.findOne({
          participants: { $all: [p1, p2] },
        });
        if (!conv) {
          conv = await Conversation.create({
            participants: [p1, p2],
            lastMessageAt: new Date(),
          });
        }
        res.json({ conversationId: String(conv._id) });
      }),
    ],

    getMessages: asyncHandler(async (req: Request, res: Response) => {
      const { id } = req.params;
      if (!mongoose.isValidObjectId(id)) {
        throw new AppError("Invalid conversation id", 400);
      }
      const conv = await Conversation.findById(id);
      if (!conv?.participants.some((p) => p.equals(req.userId!))) {
        throw new AppError("Conversation not found", 404);
      }
      const limit = Math.min(Number(req.query.limit) || 40, 100);
      const cursor = req.query.cursor as string | undefined;
      const filter: Record<string, unknown> = { conversation: id };
      if (cursor && mongoose.isValidObjectId(cursor)) {
        filter._id = { $lt: new mongoose.Types.ObjectId(cursor) };
      }
      const messages = await Message.find(filter)
        .sort({ _id: -1 })
        .limit(limit + 1)
        .populate<{ sender: { _id: mongoose.Types.ObjectId; username: string; avatarUrl?: string } }>(
          "sender",
          "username avatarUrl"
        )
        .lean();

      const hasMore = messages.length > limit;
      const slice = hasMore ? messages.slice(0, limit) : messages;
      const nextCursor = hasMore && slice.length ? String(slice[slice.length - 1]._id) : null;

      res.json({
        messages: slice
          .map((m) => ({
            id: String(m._id),
            text: m.text,
            createdAt: m.createdAt,
            sender: {
              id: String(m.sender._id),
              username: m.sender.username,
              avatarUrl: m.sender.avatarUrl ?? "",
            },
          }))
          .reverse(),
        nextCursor,
      });
    }),

    send: [
      validateBody(sendMessageSchema),
      asyncHandler(async (req: Request, res: Response) => {
        const { id } = req.params;
        if (!mongoose.isValidObjectId(id) || !req.userId) {
          throw new AppError("Invalid request", 400);
        }
        const { text } = req.body as z.infer<typeof sendMessageSchema>;
        const conv = await Conversation.findById(id);
        if (!conv?.participants.some((p) => p.equals(req.userId))) {
          throw new AppError("Conversation not found", 404);
        }
        const msg = await Message.create({
          conversation: conv._id,
          sender: req.userId,
          text,
          readBy: [req.userId],
        });
        conv.lastMessageAt = new Date();
        await conv.save();

        const recipient = conv.participants.find((p) => !p.equals(req.userId))!;
        const notif = await Notification.create({
          recipient,
          actor: req.userId,
          type: "message",
        });

        const io = req.app.get("io");
        const populated = await Message.findById(msg._id)
          .populate<{ sender: { _id: mongoose.Types.ObjectId; username: string; avatarUrl?: string } }>(
            "sender",
            "username avatarUrl"
          )
          .orFail();

        const payload = {
          id: String(populated._id),
          conversationId: String(conv._id),
          text: populated.text,
          createdAt: populated.createdAt,
          sender: {
            id: String(populated.sender._id),
            username: populated.sender.username,
            avatarUrl: populated.sender.avatarUrl ?? "",
          },
        };

        io.to(`conversation:${String(conv._id)}`).emit("message:new", payload);
        io.to(`user:${String(recipient)}`).emit("notification", {
          id: String(notif._id),
          type: "message",
          actorId: String(req.userId),
          read: false,
          createdAt: notif.createdAt,
        });

        res.status(201).json({ message: payload });
      }),
    ],
  };
}
