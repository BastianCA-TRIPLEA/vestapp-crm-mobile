import { useState, useEffect, useRef, useCallback } from "react";
import { io, Socket } from "socket.io-client";
import { VerumChatMessage, ConnectionStatus } from "../types";
import { ENV } from "../config/env";
import { parseMessageContent } from "../utils/messageParser";

export interface UseWebsocketChatOptions {
  backendUrl?: string;
  token?: string;
  leadId?: string;
  waId?: string;
  conversationId?: string;
  enabled?: boolean;
  onMessageReceived?: (message: VerumChatMessage) => void;
}

export function useWebsocketChat({
  backendUrl = ENV.BACKEND_URL,
  token,
  leadId,
  waId,
  conversationId,
  enabled = true,
  onMessageReceived,
}: UseWebsocketChatOptions) {
  const [messages, setMessages] = useState<VerumChatMessage[]>([]);
  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatus>("disconnected");
  const [error, setError] = useState<string | null>(null);
  const socketRef = useRef<Socket | null>(null);

  const cleanWaId = (waId || "").replace(/@s\.whatsapp\.net$/, "");

  const handleIncomingMessage = useCallback(
    (rawMsg: any) => {
      if (!rawMsg) return;

      const rawType = String(rawMsg.senderType || "").toLowerCase();
      const senderType: VerumChatMessage["senderType"] =
        rawType === "lead"
          ? "lead"
          : rawType === "bot"
          ? "bot"
          : rawType === "system"
          ? "system"
          : "executive";

      const senderName =
        rawMsg.senderName ||
        (senderType === "lead"
          ? "Cliente"
          : senderType === "bot"
          ? "Bot IA"
          : senderType === "system"
          ? "Sistema"
          : "Ejecutivo");

      const { cleanContent, timestamp } = parseMessageContent(
        rawMsg.message ?? rawMsg.content ?? "",
        rawMsg.timestamp || rawMsg.createdAt
      );

      const chatMessage: VerumChatMessage = {
        id:
          rawMsg.id ||
          `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        content: cleanContent,
        senderType,
        senderName,
        timestamp,
        leadId: rawMsg.leadId ?? leadId ?? "",
        waId: rawMsg.waId ?? cleanWaId,
        conversationId: rawMsg.conversationId ?? conversationId,
        attachmentUrl: rawMsg.attachmentUrl,
        attachmentType: rawMsg.attachmentType,
        isRead: false,
        messageStatus: "delivered",
        metadata: rawMsg.metadata,
      };

      setMessages((prev) => {
        // 1. Si el ID exacto ya existe en la lista, no duplicar
        if (prev.some((m) => m.id === chatMessage.id)) {
          return prev;
        }

        // 2. Reemplazo de mensaje optimista local si coincide contenido y emisor
        if (chatMessage.senderType === "executive") {
          const localIndex = prev.findIndex(
            (m) =>
              m.id.startsWith("local-") &&
              m.senderType === "executive" &&
              m.content.trim() === chatMessage.content.trim() &&
              Math.abs(
                new Date(m.timestamp).getTime() -
                  new Date(chatMessage.timestamp).getTime()
              ) < 35000
          );

          if (localIndex !== -1) {
            const next = [...prev];
            next[localIndex] = chatMessage;
            return next;
          }
        }

        return [...prev, chatMessage];
      });

      onMessageReceived?.(chatMessage);
    },
    [leadId, cleanWaId, conversationId, onMessageReceived]
  );

  const connect = useCallback(() => {
    if (!enabled || (!leadId && !cleanWaId && !conversationId)) {
      return;
    }

    try {
      setConnectionStatus("connecting");
      setError(null);

      const socket = io(`${backendUrl}/chat`, {
        auth: {
          token: token || "demo-jwt-token",
          apiKey: ENV.CRM_API_KEY,
        },
        extraHeaders: {
          "x-api-key": ENV.CRM_API_KEY,
          Authorization: `Bearer ${token || ""}`,
        },
        query: {
          waId: cleanWaId,
          leadId: leadId || "",
          conversationId: conversationId || "",
        },
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        reconnectionAttempts: 10,
        transports: ["websocket", "polling"],
      });

      socket.on("connect", () => {
        setConnectionStatus("connected");
        setError(null);

        // Unirse a la sala explícitamente si el servidor lo requiere
        if (conversationId) {
          socket.emit("join_conversation", conversationId);
          socket.emit("join_room", { conversationId, waId: cleanWaId, leadId });
        }
      });

      socket.on("connected", () => {
        setConnectionStatus("connected");
      });

      // Escuchar múltiples variantes de eventos de mensajes
      socket.on("new_message", handleIncomingMessage);
      socket.on("message", handleIncomingMessage);
      socket.on("chat_message", handleIncomingMessage);
      socket.on("receive_message", handleIncomingMessage);

      socket.on("error", (err: { message?: string } | string) => {
        const msg =
          typeof err === "string" ? err : err?.message || "Error en conexión";
        setError(msg);
        setConnectionStatus("error");
      });

      socket.on("disconnect", () => {
        setConnectionStatus("disconnected");
      });

      socket.on("connect_error", (err: Error) => {
        setError(err.message || "Error al conectar socket");
        setConnectionStatus("error");
      });

      socketRef.current = socket;
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setConnectionStatus("error");
    }
  }, [
    backendUrl,
    enabled,
    leadId,
    cleanWaId,
    token,
    conversationId,
    handleIncomingMessage,
  ]);

  useEffect(() => {
    if (enabled) {
      connect();
    }
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [enabled, connect]);

  const sendMessage = useCallback(
    (messageText: string) => {
      const nowIso = new Date().toISOString();
      const newLocalMsg: VerumChatMessage = {
        id: `local-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        content: messageText.trim(),
        senderType: "executive",
        senderName: "Tú (Ejecutivo)",
        timestamp: nowIso,
        leadId: leadId || "",
        waId: cleanWaId,
        conversationId,
        isRead: true,
        messageStatus: socketRef.current?.connected ? "sent" : "sending",
      };

      // Agregar inmediatamente a la UI de forma optimista
      setMessages((prev) => [...prev, newLocalMsg]);

      // Emitir al servidor mediante Socket.IO
      if (socketRef.current && socketRef.current.connected) {
        socketRef.current.emit("send_message", {
          waId: cleanWaId,
          phoneNumber: cleanWaId,
          leadId,
          message: messageText.trim(),
          conversationId,
        });
      }
    },
    [cleanWaId, leadId, conversationId]
  );

  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  return {
    messages,
    connectionStatus,
    error,
    sendMessage,
    clearMessages,
    isConnected: connectionStatus === "connected",
    reconnect: connect,
  };
}
