// Tipos de remitente
export type SenderType = "lead" | "bot" | "executive" | "system";

// Estados de entrega del mensaje
export type MessageStatus = "sending" | "sent" | "delivered" | "read" | "failed";

// Estado de conexión del chat
export type ConnectionStatus = "disconnected" | "connecting" | "connected" | "error";

// Estado de interacción comercial
export type InteractionStatus = "COLD" | "WARM" | "HOT";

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
  createdAt?: string;
  updatedAt?: string;
  status: "initial" | "active" | "completed" | "archived" | string;
  leadId: string;
  clientId?: string;
  totalMessages: number;
  waId: string;
  clientName?: string;
  leadName?: string;
  unreadCount?: number;
  statusInteraction?: InteractionStatus;
  isHandoffActive?: boolean;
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
    statusInteraction?: InteractionStatus;
    propertyInterest?: string;
    budget?: number | string;
  };
}

// Item para el listado lateral / bandeja de entrada
export interface ChatListItem {
  id: string;
  name: string;
  lastMessage: string;
  lastMessageTime: string;
  lastMessageSenderType?: SenderType;
  unreadCount: number;
  status: "online" | "offline" | "away" | "busy";
  statusInteraction?: InteractionStatus;
  isHandoffActive?: boolean;
  avatar?: string;
  waId?: string;
  leadId: string;
  assignedId?: string;
  propertyInterest?: string;
}

// Datos del Lead con contexto comercial
export interface LeadCommercialContext {
  id: string;
  name: string;
  waId: string;
  phoneNumber: string;
  statusInteraction: InteractionStatus | string;
  crmStatus: string;
  budget?: number | string;
  purchaseTimeline?: string;
  source?: string;
  propertyInterest?: string;
  scheduledVisit?: {
    date: string;
    propertyAddress: string;
    status: "confirmed" | "pending" | "cancelled";
  };
  executive?: {
    id: string;
    firstName: string;
    lastName: string;
    email?: string;
  };
}

// Plantillas de respuesta rápida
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
    icon: "user",
    message: (name) =>
      `¡Hola ${name || ""}! Te saluda tu ejecutivo de VestApp. ¿En qué te puedo asesorar hoy?`,
  },
  {
    key: "schedule_visit",
    label: "Agendar visita",
    icon: "calendar",
    message: (name) =>
      `Hola ${name || ""}, ¿te gustaría coordinar una visita a nuestro showroom o departamento piloto esta semana?`,
  },
  {
    key: "request_data",
    label: "Solicitar datos / RUT",
    icon: "id-card",
    message: (name) =>
      `Hola ${name || ""}, para enviarte la cotización detallada con subsidio o crédito hipotecario, ¿me podrías compartir tu RUT y correo electrónico?`,
  },
  {
    key: "send_brochure",
    label: "Enviar Brochure",
    icon: "file-pdf",
    message: (name) =>
      `Estimado(a) ${name || ""}, te comparto el catálogo y ficha técnica de los modelos disponibles.`,
  },
];
