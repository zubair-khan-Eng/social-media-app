import { api } from "./client";
import type { ConversationSummary, MessageItem } from "../types";

export async function listConversations() {
  const { data } = await api.get<{ conversations: ConversationSummary[] }>(
    "/messages/conversations"
  );
  return data;
}

export async function startConversation(userId: string) {
  const { data } = await api.post<{ conversationId: string }>("/messages/conversations", {
    userId,
  });
  return data;
}

export async function getMessages(conversationId: string, cursor?: string, limit = 40) {
  const { data } = await api.get<{ messages: MessageItem[]; nextCursor: string | null }>(
    `/messages/conversations/${conversationId}/messages`,
    { params: { cursor, limit } }
  );
  return data;
}

export async function sendMessage(conversationId: string, text: string) {
  const { data } = await api.post<{ message: MessageItem & { conversationId: string } }>(
    `/messages/conversations/${conversationId}/messages`,
    { text }
  );
  return data;
}
