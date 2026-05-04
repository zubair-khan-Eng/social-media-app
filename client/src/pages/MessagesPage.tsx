import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import * as messagesApi from "../api/messages";
import type { ConversationSummary, MessageItem } from "../types";
import { GlassCard } from "../components/ui/GlassCard";
import { Avatar } from "../components/ui/Avatar";
import { Button } from "../components/ui/Button";
import { useSocketContext } from "../contexts/SocketContext";
import { useAuth } from "../hooks/useAuth";
import { cn } from "../utils/cn";

export function MessagesPage(): React.ReactElement {
  const { conversationId } = useParams<{ conversationId?: string }>();
  const navigate = useNavigate();
  const socket = useSocketContext();
  const { user } = useAuth();

  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [text, setText] = useState("");
  const [loadingList, setLoadingList] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    void (async (): Promise<void> => {
      try {
        const data = await messagesApi.listConversations();
        setConversations(data.conversations);
      } catch (e: unknown) {
        toast.error((e as Error)?.message ?? "Could not load conversations");
      } finally {
        setLoadingList(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!conversationId || !socket) return;
    socket.emit("join_conversation", conversationId, (err?: string) => {
      if (err) toast.error("Could not join conversation");
    });
    void (async (): Promise<void> => {
      setLoadingMsgs(true);
      try {
        const data = await messagesApi.getMessages(conversationId);
        setMessages(data.messages);
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
      } catch (e: unknown) {
        toast.error((e as Error)?.message ?? "Could not load messages");
      } finally {
        setLoadingMsgs(false);
      }
    })();

    function onNew(msg: unknown): void {
      const m = msg as MessageItem & { conversationId?: string };
      if (m.conversationId === conversationId || !m.conversationId) {
        setMessages((prev) => {
          if (prev.some((x) => x.id === m.id)) return prev;
          return [...prev, m];
        });
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
      }
    }
    socket.on("message:new", onNew);
    return () => {
      socket.emit("leave_conversation", conversationId);
      socket.off("message:new", onNew);
    };
  }, [conversationId, socket]);

  async function send(): Promise<void> {
    if (!conversationId || !text.trim()) return;
    setSending(true);
    try {
      await messagesApi.sendMessage(conversationId, text.trim());
      setText("");
    } catch (e: unknown) {
      toast.error((e as Error)?.message ?? "Could not send");
    } finally {
      setSending(false);
    }
  }

  const active = conversations.find((c) => c.id === conversationId);

  return (
    <div className="flex min-h-[70vh] flex-col gap-4 pb-24 lg:flex-row lg:pb-10">
      <GlassCard
        className={cn(
          "flex max-h-[70vh] flex-col overflow-hidden p-0 lg:w-80",
          conversationId ? "hidden lg:flex" : "flex"
        )}
      >
        <div className="border-b border-[color:var(--ui-border)] px-4 py-4">
          <h1 className="text-lg font-bold">Messages</h1>
          <p className="text-muted text-xs">Real-time chats</p>
        </div>
        <div className="flex-1 overflow-y-auto">
          {loadingList ? (
            <p className="text-muted p-4 text-sm">Loading…</p>
          ) : conversations.length === 0 ? (
            <p className="text-muted p-4 text-sm">No conversations yet.</p>
          ) : (
            conversations.map((c) => (
              <Link
                key={c.id}
                to={`/messages/${c.id}`}
                className={cn(
                  "flex items-center gap-3 border-b border-[color:var(--ui-border-muted)] px-4 py-3 transition-colors hover:bg-[color:var(--ui-hover)]",
                  c.id === conversationId && "bg-[color:var(--ui-nav-active)]"
                )}
              >
                {c.otherUser && (
                  <>
                    <Avatar
                      src={c.otherUser.avatarUrl}
                      alt={c.otherUser.username}
                      online={c.otherUser.isOnline}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{c.otherUser.username}</p>
                      <p className="text-muted truncate text-xs">
                        {c.lastMessage?.text ?? "Say hi"}
                      </p>
                    </div>
                  </>
                )}
              </Link>
            ))
          )}
        </div>
      </GlassCard>

      <GlassCard className={cn("flex flex-1 flex-col overflow-hidden p-0", !conversationId && "hidden lg:flex")}>
        {!conversationId ? (
          <div className="text-muted flex flex-1 items-center justify-center p-8 text-sm">
            Select a conversation
          </div>
        ) : (
          <>
            <header className="flex items-center gap-3 border-b border-[color:var(--ui-border)] px-4 py-3 lg:hidden">
              <button type="button" className="rounded-xl p-2 hover:bg-[color:var(--ui-hover-strong)]" onClick={() => navigate("/messages")}>
                ←
              </button>
              {active?.otherUser && (
                <>
                  <Avatar src={active.otherUser.avatarUrl} alt={active.otherUser.username} size="sm" online={active.otherUser.isOnline} />
                  <span className="font-semibold">{active.otherUser.username}</span>
                </>
              )}
            </header>
            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
              {loadingMsgs ? (
                <p className="text-muted text-sm">Loading messages…</p>
              ) : (
                messages.map((m) => {
                  const mine = m.sender.id === user?.id;
                  return (
                    <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                      <div
                        className={cn(
                          "max-w-[85%] rounded-2xl px-4 py-2 text-sm leading-relaxed",
                          mine ? "gradient-accent text-white" : "bg-[color:var(--ui-bubble-other)] text-[var(--text-primary)]"
                        )}
                      >
                        {m.text}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>
            <div className="flex gap-2 border-t border-[color:var(--ui-border)] p-4">
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Message…"
                className="nebula-field-compact"
                maxLength={5000}
              />
              <Button type="button" disabled={sending || !text.trim()} onClick={() => void send()}>
                Send
              </Button>
            </div>
          </>
        )}
      </GlassCard>
    </div>
  );
}
