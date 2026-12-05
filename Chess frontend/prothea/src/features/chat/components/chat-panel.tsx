"use client";

import { SyntheticEvent, useEffect, useRef, useState } from "react";
import { ChevronDownIcon, ChevronUpIcon, XMarkIcon } from "@heroicons/react/24/outline";

import { useAuthStore } from "@/features/auth/auth-store";

import { loadConversations, selectConversation, sendMessage } from "../store/actions";

import { useChatError, useSelectedConversation } from "../store/selectors";

import { useConversationMessages } from "../hooks/use-messages";
import { useChatWebSocket } from "../store/use-chat-websocket";

import { MessageBubble } from "./message-bubble";
import { useFriendsList } from "@/features/friends/store/selectors";
import { useChatStore } from "../store/chat-store";

export function ChatPanel() {
  const user = useAuthStore((state) => state.user);
  const friends = useFriendsList();

  const selectedConversation = useSelectedConversation();
  const error = useChatError();

  const { messages, loading: messagesLoading } = useConversationMessages();
  const messagesContainerRef = useRef<HTMLDivElement>(null);

  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const conversationUsername = friends.find((friend) => friend.id === selectedConversation?.recipient_id)?.username
    ?? selectedConversation?.recipient_id
    ?? "Chat";

  useChatWebSocket();

  useEffect(() => {
    void loadConversations();
  }, []);

  useEffect(() => {
    if (minimized || messagesLoading) return;
    const container = messagesContainerRef.current;
    if (container) container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
  }, [messages, messagesLoading, minimized, selectedConversation?.id]);

  function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedConversation) {
      return;
    }

    if (selectedConversation.type !== "direct") {
      return;
    }

    if (!selectedConversation.recipient_id) {
      return;
    }

    const trimmedContent = content.trim();

    if (!trimmedContent) {
      return;
    }

    try {
      setSending(true);

      sendMessage(selectedConversation.recipient_id, trimmedContent);

      setContent("");
    } catch (error) {
      console.error("Failed to send message:", error);
      useChatStore.getState().setError({
        code: "send_failed",
        message: "Chat is reconnecting. Please try again in a moment.",
      });
    } finally {
      setSending(false);
    }
  }

  if (!selectedConversation) {
    return null;
  }

  return (
    <div
      className={[
        "fixed bottom-4 left-4 z-[60] flex w-[min(20rem,calc(100vw-2rem))] flex-col md:left-[17rem]",
        "overflow-hidden rounded-xl border bg-background shadow-2xl",
      ].join(" ")}
    >
      {/* Header */}
      <header className="flex h-12 shrink-0 items-center justify-between border-b px-4">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold">@{conversationUsername}</h2>
        </div>

        <div className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-green-500" />

          <button
            type="button"
            onClick={() => setMinimized((value) => !value)}
            aria-label={minimized ? "Expand chat" : "Minimize chat"}
            className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            {minimized ? (
              <ChevronUpIcon className="h-4 w-4" />
            ) : (
              <ChevronDownIcon className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => selectConversation(null)}
            aria-label="Close chat"
            className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <XMarkIcon className="h-4 w-4" />
          </button>
        </div>
      </header>

      {!minimized && (
        <>
          {/* Error */}
          {error && (
            <div className="border-b px-3 py-2 text-xs text-destructive">
              {error.message}
            </div>
          )}

          {/* Messages */}
          <div ref={messagesContainerRef} className="flex h-80 flex-col gap-2 overflow-y-auto p-3">
            {messagesLoading ? (
              <div className="flex flex-1 items-center justify-center text-xs text-muted-foreground">
                Loading...
              </div>
            ) : messages.length === 0 ? (
              <div className="flex flex-1 items-center justify-center text-xs text-muted-foreground">
                No messages yet.
              </div>
            ) : (
              messages.map((message) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  isOwnMessage={message.sender_id === user?.user_id}
                />
              ))
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="flex shrink-0 gap-2 border-t p-2"
          >
            <input
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="Write a message..."
              maxLength={500}
              disabled={sending}
              className="min-w-0 flex-1 rounded-md border bg-background px-3 py-2 text-xs outline-none focus:ring-2"
            />

            <button
              type="submit"
              disabled={
                sending || !content.trim() || !selectedConversation.recipient_id
              }
              className="rounded-md bg-primary px-3 py-2 text-xs font-medium text-primary-foreground disabled:pointer-events-none disabled:opacity-50"
            >
              Send
            </button>
          </form>
        </>
      )}
    </div>
  );
}
