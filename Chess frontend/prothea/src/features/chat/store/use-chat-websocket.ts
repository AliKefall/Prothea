"use client";

import { useEffect } from "react";

import { useAuthStore } from "@/features/auth/auth-store";
import { websocketManager } from "@/lib/websocket";

import {
  CHAT_EVENT_MESSAGE,
  CHAT_EVENT_ERROR,
  ChatMessageEvent,
  ChatMessageWebSocketEvent,
} from "./types";

import { useChatStore } from "./chat-store";

export function useChatWebSocket() {
  const accessToken = useAuthStore((state) => state.accessToken);

  const addMessage = useChatStore(
    (state) => state.addMessage,
  );

  useEffect(() => {
    if (!accessToken) {
      return;
    }

    websocketManager.connect();

    const unsubscribe = websocketManager.subscribe(
      (message) => {
        if (message.type === CHAT_EVENT_ERROR) {
          const payload = message.payload as { code?: string; message?: string };
          useChatStore.getState().setError({
            code: payload.code ?? "chat_error",
            message: payload.message ?? "Chat message could not be sent",
          });
          return;
        }
        if (message.type !== CHAT_EVENT_MESSAGE) {
          return;
        }

        const event =
          message as ChatMessageWebSocketEvent;

        const payload: ChatMessageEvent = event.payload;

        if (
          !payload.id ||
          !payload.conversation_id ||
          !payload.sender_id ||
          !payload.content ||
          !payload.created_at
        ) {
          console.error(
            "Invalid chat message payload:",
            payload,
          );
          return;
        }

        const chatMessage = {
          id: payload.id,
          conversation_id: payload.conversation_id,
          sender_id: payload.sender_id,
          content: payload.content,
          created_at: payload.created_at,
        };

        addMessage(
          payload.conversation_id,
          chatMessage,
        );
      },
    );

    return unsubscribe;
  }, [accessToken, addMessage]);
}
