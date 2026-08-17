# Guía Técnica de Implementación: Módulo de Chat de CRM Leads

Esta guía documenta la arquitectura, especificación de API REST, eventos de WebSocket/Socket.IO, modelos de datos, hooks y componentes necesarios para replicar el **Módulo de Chat de CRM Leads** en cualquier otra aplicación (por ejemplo, **React Native / Expo Mobile**, otra aplicación web o clientes de escritorio).

---

## 1. Visión General y Arquitectura

El módulo de chat de CRM Leads permite la interacción omnicanal (principalmente WhatsApp) entre **Leads/Clientes**, **Bots Automatizados (IA / N8N / Flujos)** y **Ejecutivos Comerciales**.

### 1.1 Diagrama de Flujo del Sistema

```mermaid
sequenceDiagram
    autonumber
    actor Cliente as Lead (WhatsApp)
    participant WA as WhatsApp / Evolution API
    participant BE as Backend CRM (NestJS / Node)
    participant Socket as Socket.IO Gateway (/chat)
    actor Ejec as App Cliente (Web / Mobile)

    Note over Cliente,BE: Flujo Bot Automatizado
    Cliente->>WA: Envía mensaje por WhatsApp
    WA->>BE: Webhook /webhook/messages
    BE->>BE: Guarda mensaje (senderType: 'lead')
    BE->>Socket: Broadcast 'new_message' a sala del lead
    Socket-->>Ejec: Recibe 'new_message' en tiempo real

    alt Bot Activo
        BE->>BE: Procesa respuesta bot
        BE->>WA: Envía respuesta a WhatsApp
        BE->>Socket: Broadcast 'new_message' (senderType: 'bot')
        Socket-->>Ejec: Mensaje del bot reflejado en tiempo real
    else Handoff Ejecutivo Activo
        Note over Ejec,Cliente: Intervención de Ejecutivo
        Ejec->>Socket: emit 'send_message' { waId, leadId, message }
        Socket->>BE: ChatWebsocketGateway recibe evento
        BE->>BE: Guarda en BD (senderType: 'executive')
        BE->>WA: Envía mensaje a WhatsApp del cliente
        BE->>Socket: Broadcast 'new_message' confirmación
        Socket-->>Ejec: Actualiza estado a 'sent' / 'delivered'
        WA-->>Cliente: Cliente recibe mensaje del ejecutivo
    end
```

---

## 2. Modelos de Datos y Tipos TypeScript

### 2.1 Tipos Core del Chat

```typescript
// Tipos de remitente
export type SenderType = "lead" | "bot" | "executive" | "system";

// Estados de entrega del mensaje
export type MessageStatus =
  | "sending"
  | "sent"
  | "delivered"
  | "read"
  | "failed";

// Estado de conexión del chat
export type ConnectionStatus =
  | "disconnected"
  | "connecting"
  | "connected"
  | "error";

// Mensaje individual de la conversación
export interface VerumChatMessage {
  id: string;
  content: string;
  senderType: SenderType;
  senderName: string;
  timestamp: string; // ISO 8601
  leadId: string;
  waId?: string;
  conversationId?: string;
  attachmentUrl?: string | null;
  attachmentType?: string | null;
  isRead: boolean;
  messageStatus: MessageStatus;
  metadata?: {
    intent?: string;
    confidence?: number;
    tokens?: number;
    channel?: string;
    [key: string]: unknown;
  };
}

// Conversación completa
export interface Conversation {
  id: string;
  createdAt: string;
  updatedAt: string;
  status: "initial" | "active" | "completed" | "archived" | string;
  leadId: string;
  clientId?: string;
  totalMessages: number;
  waId: string;
  clientName?: string;
  leadName?: string;
  unreadCount?: number;
  lastMessage?: {
    content: string;
    timestamp: string;
    senderType: SenderType;
  };
  lead?: {
    id: string;
    name: string;
    waId?: string;
    phoneNumber?: string;
    profileNames?: string[];
    assignedId?: string;
  };
}

// Item para el listado lateral / bandeja de entrada
export interface ChatListItem {
  id: string;
  name: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  status: "online" | "offline" | "away" | "busy";
  avatar?: string;
  waId?: string;
  leadId: string;
  assignedId?: string;
}

// Datos del Lead con contexto comercial
export interface LeadCommercialContext {
  id: string;
  name: string;
  waId: string;
  phoneNumber: string;
  statusInteraction: "COLD" | "WARM" | "HOT" | string;
  crmStatus: string;
  budget?: number;
  purchaseTimeline?: string;
  source?: string;
  executive?: {
    id: string;
    firstName: string;
    lastName: string;
    email?: string;
  };
}
```

---

## 3. Especificación de Endpoints REST API

Todos los endpoints requieren autenticación mediante encabezados HTTP:

```http
Authorization: Bearer <JWT_ACCESS_TOKEN>
x-api-key: <CRM_API_KEY>
Content-Type: application/json
```

### 3.1 Obtener Bandeja de Conversaciones

- **Ruta:** `GET /api/conversations`
- **Query Params:**
  - `page` (number, default: 1)
  - `limit` (number, default: 50)
  - `search` (string, opcional)
  - `sortBy` (string, default: `updatedAt`)
  - `sortOrder` (`ASC` | `DESC`, default: `DESC`)
  - `activeOnly` (boolean, default: true)
  - `executiveId` (string, opcional)
- **Respuesta Exitosa (200 OK):**

```json
{
  "conversations": [
    {
      "id": "conv-101",
      "status": "active",
      "leadId": "lead-88",
      "waId": "56912345678",
      "clientName": "Juan Pérez",
      "totalMessages": 14,
      "updatedAt": "2026-08-13T16:20:00.000Z",
      "lead": {
        "id": "lead-88",
        "name": "Juan Pérez",
        "waId": "56912345678",
        "profileNames": ["Juan Pérez"]
      },
      "lastMessage": {
        "content": "¿Tienen unidades disponibles con entrega inmediata?",
        "timestamp": "2026-08-13T16:20:00.000Z",
        "senderType": "lead"
      }
    }
  ],
  "total": 1,
  "page": 1,
  "limit": 50,
  "totalPages": 1
}
```

---

### 3.2 Obtener Conversación Activa por Lead ID

- **Ruta:** `GET /api/conversations/lead/:leadId/active`
- **Descripción:** Retorna la conversación en curso del lead o `null` si no existe.
- **Respuesta Exitosa (200 OK):**

```json
{
  "id": "conv-101",
  "leadId": "lead-88",
  "waId": "56912345678",
  "status": "active",
  "totalMessages": 14,
  "createdAt": "2026-08-10T10:00:00.000Z",
  "updatedAt": "2026-08-13T16:20:00.000Z"
}
```

---

### 3.3 Obtener Historial de Mensajes por Conversación

- **Ruta:** `GET /api/messages/conversation/:conversationId`
- **Query Params:**
  - `page` (number, default: 1)
  - `limit` (number, default: 50 o 250)
- **Respuesta Exitosa (200 OK):**

```json
{
  "messages": [
    {
      "id": "msg-001",
      "content": "Hola, bienvenido a VestApp. ¿En qué podemos ayudarte?",
      "senderType": "bot",
      "senderName": "Bot TripleA",
      "timestamp": "2026-08-13T16:15:00.000Z",
      "attachmentUrl": null,
      "attachmentType": null
    },
    {
      "id": "msg-002",
      "content": "Hola! Busco departamento de 2 dormitorios en Las Condes.",
      "senderType": "lead",
      "senderName": "Juan Pérez",
      "timestamp": "2026-08-13T16:16:30.000Z",
      "attachmentUrl": null,
      "attachmentType": null
    },
    {
      "id": "msg-003",
      "content": "Perfecto Juan, te contacta Bastian de nuestro equipo de ventas.",
      "senderType": "executive",
      "senderName": "Bastian Carrasco",
      "timestamp": "2026-08-13T16:18:00.000Z",
      "attachmentUrl": null,
      "attachmentType": null
    }
  ],
  "total": 3,
  "page": 1,
  "limit": 50
}
```

---

### 3.4 Enviar Mensaje (Fallback REST API)

- **Ruta:** `POST /api/executive/send-message`
- **Body Payload:**

```json
{
  "phoneNumber": "56912345678",
  "message": "Hola Juan, te adjunto la cotización del proyecto.",
  "executiveId": "exec-45",
  "leadId": "lead-88",
  "conversationId": "conv-101",
  "attachmentUrl": "https://storage.empresa.cl/cotizaciones/cot-101.pdf",
  "attachmentType": "application/pdf"
}
```

- **Respuesta Exitosa (201 Created):**

```json
{
  "status": "success",
  "message": "Mensaje enviado exitosamente",
  "messageId": "msg-004",
  "timestamp": "2026-08-13T16:21:00.000Z"
}
```

---

### 3.5 Finalizar Intervención Manual (End Handoff)

- **Ruta:** `POST /api/executive/end-handoff`
- **Descripción:** Devuelve el control del chat al Bot automatizado una vez que el ejecutivo termina la atención.
- **Body Payload:**

```json
{
  "phoneNumber": "56912345678"
}
```

- **Respuesta (200 OK):**

```json
{
  "status": "success",
  "message": "Handoff finalizado. Bot reactivado."
}
```

---

## 4. Protocolo de WebSocket / Socket.IO (Tiempo Real)

El servidor expone un Gateway de Socket.IO en el namespace `/chat`.

### 4.1 Configuración de Conexión

```typescript
import { io, Socket } from "socket.io-client";

const socket: Socket = io(`${BACKEND_URL}/chat`, {
  auth: {
    token: userJwtToken, // Token JWT del usuario autenticado
  },
  query: {
    waId: "56912345678", // WhatsApp ID / Teléfono del lead actual
    leadId: "lead-88", // ID del lead
  },
  transports: ["websocket", "polling"],
  reconnection: true,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
  reconnectionAttempts: 5,
});
```

### 4.2 Eventos de Socket.IO

| Tipo        | Evento          | Payload                              | Descripción                                 |
| :---------- | :-------------- | :----------------------------------- | :------------------------------------------ |
| **Recibir** | `connect`       | `-`                                  | Conexión establecida exitosamente           |
| **Recibir** | `connected`     | `{ status: 'ok', socketId: string }` | Confirmación de sala unida                  |
| **Recibir** | `new_message`   | `IncomingWebSocketMessage`           | Mensaje entrante (de Lead, Bot o Ejecutivo) |
| **Recibir** | `status_update` | `{ waId, status, leadId }`           | Cambio de estado de la conversación o lead  |
| **Recibir** | `error`         | `{ message: string }` o `string`     | Error reportado por el servidor             |
| **Recibir** | `disconnect`    | `reason: string`                     | Desconexión del socket                      |
| **Emitir**  | `send_message`  | `SendMessagePayload`                 | Envío de mensaje desde el cliente           |

#### Estructura Payload `send_message` (Cliente ➔ Servidor):

```typescript
socket.emit("send_message", {
  waId: "56912345678",
  leadId: "lead-88",
  message: "Hola, tengo una consulta sobre el financiamiento.",
  conversationId: "conv-101",
});
```

#### Estructura Payload `new_message` (Servidor ➔ Cliente):

```typescript
interface IncomingWebSocketMessage {
  id?: string;
  message?: string;
  senderType?:
    | "lead"
    | "bot"
    | "executive"
    | "system"
    | "LEAD"
    | "BOT"
    | "EXECUTIVE";
  senderName?: string;
  timestamp?: string;
  leadId?: string;
  waId?: string;
  attachmentUrl?: string | null;
  attachmentType?: string | null;
  metadata?: Record<string, unknown>;
}
```

---

## 5. Hook de Conexión en Tiempo Real: `useWebsocketChat`

Hook agnóstico para React / React Native:

```typescript
import { useState, useEffect, useRef, useCallback } from "react";
import { io, Socket } from "socket.io-client";
import { VerumChatMessage, ConnectionStatus } from "@/types/chat";

export interface UseWebsocketChatOptions {
  backendUrl: string;
  token?: string;
  leadId?: string;
  waId?: string;
  conversationId?: string;
  enabled?: boolean;
  onMessageReceived?: (message: VerumChatMessage) => void;
}

export function useWebsocketChat({
  backendUrl,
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

  const connect = useCallback(() => {
    if (!enabled || (!leadId && !waId) || !token) {
      return;
    }

    try {
      setConnectionStatus("connecting");
      setError(null);

      const socket = io(`${backendUrl}/chat`, {
        auth: { token },
        query: { waId, leadId },
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        reconnectionAttempts: 5,
        transports: ["websocket", "polling"],
      });

      socket.on("connect", () => {
        setConnectionStatus("connected");
        setError(null);
      });

      socket.on("connected", () => {
        setConnectionStatus("connected");
      });

      socket.on("new_message", (rawMsg) => {
        const rawType = String(rawMsg.senderType || "").toLowerCase();
        const senderType: VerumChatMessage["senderType"] =
          rawType === "lead" ? "lead" : rawType === "bot" ? "bot" : "executive";

        const senderName =
          rawMsg.senderName ||
          (senderType === "lead"
            ? "Cliente"
            : senderType === "bot"
              ? "Bot IA"
              : "Ejecutivo");

        const chatMessage: VerumChatMessage = {
          id:
            rawMsg.id ||
            `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          content: rawMsg.message ?? "",
          senderType,
          senderName,
          timestamp: rawMsg.timestamp || new Date().toISOString(),
          leadId: rawMsg.leadId ?? leadId ?? "",
          waId: rawMsg.waId ?? waId,
          conversationId: rawMsg.conversationId ?? conversationId,
          attachmentUrl: rawMsg.attachmentUrl,
          attachmentType: rawMsg.attachmentType,
          isRead: false,
          messageStatus: "delivered",
          metadata: rawMsg.metadata,
        };

        setMessages((prev) => {
          if (prev.some((m) => m.id === chatMessage.id)) {
            return prev;
          }
          return [...prev, chatMessage];
        });

        onMessageReceived?.(chatMessage);
      });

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
    waId,
    token,
    conversationId,
    onMessageReceived,
  ]);

  useEffect(() => {
    if (enabled && token) {
      connect();
    }
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [enabled, token, connect]);

  const sendMessage = useCallback(
    (messageText: string) => {
      if (!socketRef.current || socketRef.current.disconnected) {
        throw new Error("Socket no conectado");
      }
      if (!waId) {
        throw new Error("waId requerido");
      }

      socketRef.current.emit("send_message", {
        waId,
        leadId,
        message: messageText,
        conversationId,
      });
    },
    [waId, leadId, conversationId],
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
  };
}
```

---

## 6. Estrategia de Unión de Historial (REST + Real-Time)

Para una experiencia sin parpadeos ni duplicados:

```typescript
// 1. Cargar historial de BD
const [historicalMessages, setHistoricalMessages] = useState<VerumChatMessage[]>([]);

// 2. Escuchar en tiempo real vía WebSocket
const { messages: wsMessages, sendMessage, isConnected } = useWebsocketChat({ ... });

// 3. Fusión y deduplicación en memoria
const allMessages = useMemo(() => {
  const map = new Map<string, VerumChatMessage>();

  // Primero los mensajes históricos
  historicalMessages.forEach((m) => map.set(m.id, m));

  // Los mensajes de socket agregan nuevos o actualizan estados
  wsMessages.forEach((m) => map.set(m.id, m));

  // Orden cronológico ascendente (el más antiguo primero, el más reciente al final)
  return Array.from(map.values()).sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );
}, [historicalMessages, wsMessages]);
```

---

## 7. Respuestas Rápidas (Quick Replies) Comerciales

El módulo incluye accesos directos para agilizar el contacto:

```typescript
export interface QuickReplyTemplate {
  key: string;
  label: string;
  icon: string;
  message: (leadFirstName: string) => string;
}

export const CRM_QUICK_REPLIES: QuickReplyTemplate[] = [
  {
    key: "greeting",
    label: "Saludar y presentarse",
    icon: "pi-user",
    message: (name) =>
      `¡Hola ${name || ""}! Te saluda tu ejecutivo de VestApp. ¿En qué te puedo asesorar hoy?`,
  },
  {
    key: "schedule_visit",
    label: "Agendar visita",
    icon: "pi-calendar",
    message: (name) =>
      `Hola ${name || ""}, ¿te gustaría coordinar una visita a nuestro showroom o departamento piloto esta semana?`,
  },
  {
    key: "request_data",
    label: "Solicitar datos / RUT",
    icon: "pi-id-card",
    message: (name) =>
      `Hola ${name || ""}, para enviarte la cotización detallada con subsidio o crédito hipotecario, ¿me podrías compartir tu RUT y correo electrónico?`,
  },
  {
    key: "send_brochure",
    label: "Enviar Brochure",
    icon: "pi-file-pdf",
    message: (name) =>
      `Estimado(a) ${name || ""}, te comparto el catálogo y ficha técnica de los modelos disponibles.`,
  },
];
```

---

## 8. Guía de Adaptación para React Native / Expo (Mobile)

Para implementar esta funcionalidad en **`vestapp-crm-mobile`** o cualquier app móvil React Native:

### 8.1 Dependencias Recomendadas

```bash
npm install socket.io-client axios date-fns
# o con expo:
npx expo install @react-native-async-storage/async-storage
```

### 8.2 Componente de Pantalla de Chat Mobile (Ejemplo Expo/React Native)

```tsx
import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  StyleSheet,
  SafeAreaView,
} from "react-native";
import { useWebsocketChat } from "./hooks/useWebsocketChat";
import { format } from "date-fns";

export function MobileLeadChatScreen({ route, navigation }: any) {
  const { lead, token, backendUrl } = route.params;
  const [inputText, setInputText] = useState("");
  const [history, setHistory] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const flatListRef = useRef<FlatList>(null);

  const {
    messages: wsMessages,
    sendMessage,
    isConnected,
  } = useWebsocketChat({
    backendUrl,
    token,
    leadId: lead.id,
    waId: lead.waId,
    enabled: true,
  });

  // Carga inicial de historial
  useEffect(() => {
    async function loadHistory() {
      try {
        setLoadingHistory(true);
        // Llamada a tu API REST
        const res = await fetch(
          `${backendUrl}/api/messages/conversation/${lead.conversationId}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          },
        );
        const data = await res.json();
        setHistory(data.messages || []);
      } catch (err) {
        console.error("Error cargando historial:", err);
      } finally {
        setLoadingHistory(false);
      }
    }
    loadHistory();
  }, [lead.conversationId]);

  const messages = useMemo(() => {
    const map = new Map();
    history.forEach((m) => map.set(m.id, m));
    wsMessages.forEach((m) => map.set(m.id, m));
    return Array.from(map.values()).sort(
      (a, b) =>
        new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
    );
  }, [history, wsMessages]);

  const handleSend = () => {
    if (!inputText.trim() || !isConnected) return;
    sendMessage(inputText.trim());
    setInputText("");
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>
            {lead.name || `Lead +${lead.waId}`}
          </Text>
          <Text style={styles.headerSubtitle}>
            {isConnected ? "🟢 Conectado (WhatsApp)" : "🟡 Conectando..."}
          </Text>
        </View>
      </View>

      {/* Message List */}
      {loadingHistory ? (
        <ActivityIndicator style={{ flex: 1 }} size="large" color="#8b5cf6" />
      ) : (
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          onContentSizeChange={() =>
            flatListRef.current?.scrollToEnd({ animated: true })
          }
          renderItem={({ item }) => {
            const isMe = item.senderType === "executive";
            const isBot = item.senderType === "bot";
            return (
              <View
                style={[
                  styles.bubbleContainer,
                  isMe
                    ? styles.myMessageContainer
                    : styles.theirMessageContainer,
                ]}
              >
                <View
                  style={[
                    styles.bubble,
                    isMe
                      ? styles.myBubble
                      : isBot
                        ? styles.botBubble
                        : styles.leadBubble,
                  ]}
                >
                  <Text
                    style={[styles.senderName, isMe && { color: "#e0e7ff" }]}
                  >
                    {isBot ? `🤖 ${item.senderName}` : item.senderName}
                  </Text>
                  <Text
                    style={[styles.messageText, isMe && { color: "#ffffff" }]}
                  >
                    {item.content}
                  </Text>
                  <Text
                    style={[styles.timestamp, isMe && { color: "#e0e7ff" }]}
                  >
                    {format(new Date(item.timestamp), "HH:mm")}
                  </Text>
                </View>
              </View>
            );
          }}
        />
      )}

      {/* Input Bar */}
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
      >
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            value={inputText}
            onChangeText={setInputText}
            placeholder="Escribe un mensaje..."
            placeholderTextColor="#9ca3af"
            multiline
          />
          <TouchableOpacity
            style={[
              styles.sendButton,
              (!inputText.trim() || !isConnected) && styles.sendDisabled,
            ]}
            disabled={!inputText.trim() || !isConnected}
            onPress={handleSend}
          >
            <Text style={styles.sendButtonText}>Enviar</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fafc" },
  header: {
    padding: 16,
    backgroundColor: "#ffffff",
    borderBottomWidth: 1,
    borderColor: "#e2e8f0",
  },
  headerTitle: { fontSize: 17, fontWeight: "700", color: "#0f172a" },
  headerSubtitle: { fontSize: 12, color: "#64748b", marginTop: 2 },
  bubbleContainer: { marginVertical: 4, paddingHorizontal: 12, width: "100%" },
  myMessageContainer: { alignItems: "flex-end" },
  theirMessageContainer: { alignItems: "flex-start" },
  bubble: { maxWidth: "80%", padding: 12, borderRadius: 16 },
  myBubble: { backgroundColor: "#7c3aed" },
  botBubble: {
    backgroundColor: "#dcfce7",
    borderWidth: 1,
    borderColor: "#86efac",
  },
  leadBubble: { backgroundColor: "#e2e8f0" },
  senderName: {
    fontSize: 11,
    fontWeight: "600",
    marginBottom: 2,
    color: "#475569",
  },
  messageText: { fontSize: 15, color: "#1e293b", lineHeight: 20 },
  timestamp: {
    fontSize: 10,
    alignSelf: "flex-end",
    marginTop: 4,
    color: "#64748b",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    backgroundColor: "#ffffff",
    borderTopWidth: 1,
    borderColor: "#e2e8f0",
  },
  input: {
    flex: 1,
    backgroundColor: "#f1f5f9",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    maxHeight: 100,
    fontSize: 15,
    color: "#0f172a",
  },
  sendButton: {
    marginLeft: 10,
    backgroundColor: "#7c3aed",
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  sendDisabled: { backgroundColor: "#cbd5e1" },
  sendButtonText: { color: "#ffffff", fontWeight: "600", fontSize: 14 },
});
```

---

## 9. Lista de Comprobación para Implementación (Checklist)

- [ ] **Configuración del Entorno:**
  - `NEXT_PUBLIC_BACKEND_URL` / `API_URL` apuntando al backend con Socket.IO habilitado.
  - `CRM_API_KEY` para llamadas administrativas / Webhooks.
  - Gestión del JWT del usuario para handshake de Socket.IO (`auth: { token }`).
- [ ] **Manejo de Salas Socket.IO:**
  - El cliente debe conectarse con `query: { waId, leadId }` para que el servidor lo asigne a las salas correspondientes (`chat:<waId>` y `lead:<leadId>`).
- [ ] **Deduplicación de Mensajes:**
  - Validar siempre si un mensaje ya existe por su `id` antes de agregarlo al estado.
- [ ] **Diferenciación Visual de Emisores:**
  - `lead`: Gris/Neutral, a la izquierda.
  - `bot`: Verde suave con prefijo 🤖, a la derecha/izquierda.
  - `executive`: Degradado Morado/Azul, a la derecha.
  - `system`: Centrado con texto descriptivo.
- [ ] **Soporte Offline & Reconexión:**
  - Configurar `reconnection: true` en `socket.io-client` y mostrar indicador visual de presencia/conexión.
- [ ] **Handoff Ejecutivo:**
  - Posibilidad de desactivar el bot temporalmente cuando el ejecutivo toma la conversación y reactivarlo con `end-handoff`.
