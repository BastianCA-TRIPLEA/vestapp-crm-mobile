import { Conversation, VerumChatMessage, LeadCommercialContext } from "../types";
import { ENV } from "../config/env";
import { parseMessageContent } from "../utils/messageParser";

export interface BackendLead {
  id: string;
  waId: string;
  phoneNumber: string;
  profileNames?: string[];
  source?: string;
  status?: string;
  statusInteraction?: "COLD" | "WARM" | "HOT" | string;
  notes?: string | null;
  totalConversations?: number;
  executive?: {
    id: string;
    firstName: string;
    lastName: string;
    email?: string;
  } | null;
  createdAt: string;
  updatedAt: string;
  lastInteractionAt?: string;
  budget?: string | null;
  crmStatus?: string;
  interestType?: string | null;
  purchaseTimeline?: string | null;
}

interface FetchConversationsParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
  activeOnly?: boolean;
  executiveId?: string;
}

const getHeaders = (token?: string) => ({
  Authorization: `Bearer ${token || ""}`,
  "x-api-key": ENV.CRM_API_KEY,
  "Content-Type": "application/json",
});

export const crmApi = {
  // GET /api/leads
  async getLeads(
    params: { page?: number; limit?: number; search?: string } = {},
    token?: string
  ): Promise<BackendLead[]> {
    try {
      const query = new URLSearchParams({
        ...(params.page ? { page: String(params.page) } : {}),
        ...(params.limit ? { limit: String(params.limit) } : {}),
        ...(params.search ? { search: params.search } : {}),
      });

      const url = `${ENV.BACKEND_URL}/api/leads${
        query.toString() ? `?${query.toString()}` : ""
      }`;

      const response = await fetch(url, {
        headers: getHeaders(token),
      });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      if (Array.isArray(data)) return data;
      if (data.leads && Array.isArray(data.leads)) return data.leads;
      return [];
    } catch (error) {
      console.warn("Error fetching leads from /api/leads:", error);
      return [];
    }
  },

  // GET /api/conversations
  async getConversations(
    params: FetchConversationsParams = {},
    token?: string
  ): Promise<{
    conversations: Conversation[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    try {
      const query = new URLSearchParams({
        page: String(params.page || 1),
        limit: String(params.limit || 50),
        ...(params.search ? { search: params.search } : {}),
        ...(params.sortBy ? { sortBy: params.sortBy } : {}),
        ...(params.sortOrder ? { sortOrder: params.sortOrder } : {}),
        ...(params.activeOnly !== undefined
          ? { activeOnly: String(params.activeOnly) }
          : {}),
      });

      const response = await fetch(
        `${ENV.BACKEND_URL}/api/conversations?${query}`,
        {
          headers: getHeaders(token),
        }
      );

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      const rawList: any[] = data.conversations || (Array.isArray(data) ? data : []);

      const formattedConversations: Conversation[] = rawList.map((c) => {
        const leadName =
          c.lead?.profileNames?.[0] ||
          c.lead?.name ||
          c.clientName ||
          (c.lead?.phoneNumber ? `+${c.lead.phoneNumber}` : `Cliente #${c.id.slice(0, 6)}`);

        const cleanWaId = (
          c.lead?.phoneNumber ||
          c.lead?.waId ||
          c.waId ||
          ""
        ).replace(/@s\.whatsapp\.net$/, "");

        return {
          id: c.id,
          status: c.status || "active",
          leadId: c.lead?.id || c.leadId || "",
          waId: cleanWaId,
          clientName: leadName,
          leadName: leadName,
          totalMessages: c.messageCount || c.totalMessages || 0,
          updatedAt: c.lastMessageAt || c.updatedAt || c.createdAt,
          unreadCount: c.unreadCount || 0,
          statusInteraction: c.statusInteraction || c.lead?.statusInteraction || "WARM",
          isHandoffActive: c.isHandoffActive !== undefined ? c.isHandoffActive : true,
          lastMessage: c.lastMessage,
          lead: {
            id: c.lead?.id || c.leadId || "",
            name: leadName,
            waId: cleanWaId,
            phoneNumber: cleanWaId ? `+${cleanWaId}` : "",
            profileNames: c.lead?.profileNames,
            assignedId: c.lead?.assignedId,
            statusInteraction: c.statusInteraction || c.lead?.statusInteraction || "WARM",
            propertyInterest: c.lead?.propertyInterest,
            budget: c.lead?.budget,
          },
        };
      });

      return {
        conversations: formattedConversations,
        total: data.total || formattedConversations.length,
        page: data.page || 1,
        limit: data.limit || 50,
        totalPages: data.totalPages || 1,
      };
    } catch (error) {
      console.warn("Error fetching conversations:", error);
      return {
        conversations: [],
        total: 0,
        page: 1,
        limit: 50,
        totalPages: 1,
      };
    }
  },

  // GET /api/conversations/lead/:leadId/active
  async getActiveConversationByLead(
    leadId: string,
    token?: string
  ): Promise<{
    id: string;
    status: string;
    messageCount?: number;
    lastMessageAt?: string;
    createdAt?: string;
    updatedAt?: string;
    lead?: {
      id: string;
      waId: string;
      phoneNumber?: string;
      profileNames?: string[];
    };
  } | null> {
    try {
      const response = await fetch(
        `${ENV.BACKEND_URL}/api/conversations/lead/${leadId}/active`,
        {
          headers: getHeaders(token),
        }
      );
      if (!response.ok) return null;
      return await response.json();
    } catch (error) {
      console.warn("Error fetching active conversation:", error);
      return null;
    }
  },

  // GET /api/messages/conversation/:conversationId
  async getMessagesByConversation(
    conversationId: string,
    params: { page?: number; limit?: number } = {},
    token?: string
  ): Promise<{ messages: VerumChatMessage[]; total: number }> {
    try {
      const query = new URLSearchParams({
        page: String(params.page || 1),
        limit: String(params.limit || 50),
      });

      const response = await fetch(
        `${ENV.BACKEND_URL}/api/messages/conversation/${conversationId}?${query}`,
        {
          headers: getHeaders(token),
        }
      );

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      const rawMessages: any[] = data.messages || (Array.isArray(data) ? data : []);

      const formattedMessages: VerumChatMessage[] = rawMessages.map((m) => {
        const rawType = String(m.senderType || "").toLowerCase();
        const senderType: VerumChatMessage["senderType"] =
          rawType === "lead"
            ? "lead"
            : rawType === "bot"
            ? "bot"
            : rawType === "system"
            ? "system"
            : "executive";

        const { cleanContent, timestamp } = parseMessageContent(
          m.content || m.message || "",
          m.timestamp || m.createdAt
        );

        return {
          id: m.id || `msg-${Date.now()}-${Math.random()}`,
          content: cleanContent,
          senderType,
          senderName:
            m.senderName ||
            (senderType === "lead"
              ? "Cliente"
              : senderType === "bot"
              ? "Bot IA"
              : "Ejecutivo"),
          timestamp,
          leadId: m.leadId || "",
          waId: m.waId || "",
          conversationId: m.conversation?.id || conversationId,
          attachmentUrl: m.attachmentUrl,
          attachmentType: m.attachmentType,
          isRead: true,
          messageStatus: "read",
        };
      });

      return { messages: formattedMessages, total: data.total || formattedMessages.length };
    } catch (error) {
      console.warn("Error fetching conversation messages:", error);
      return { messages: [], total: 0 };
    }
  },

  // POST /api/executive/send-message (Fallback REST API)
  async sendExecutiveMessage(
    payload: {
      phoneNumber: string;
      message: string;
      executiveId?: string;
      leadId?: string;
      conversationId?: string;
      attachmentUrl?: string;
      attachmentType?: string;
    },
    token?: string
  ): Promise<{ status: string; messageId: string; timestamp: string }> {
    const response = await fetch(`${ENV.BACKEND_URL}/api/executive/send-message`, {
      method: "POST",
      headers: getHeaders(token),
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`Error enviando mensaje: ${response.statusText}`);
    }

    return await response.json();
  },

  // POST /api/executive/end-handoff (Devolver control al Bot)
  async endHandoff(
    phoneNumber: string,
    token?: string
  ): Promise<{ status: string; message: string }> {
    try {
      const response = await fetch(`${ENV.BACKEND_URL}/api/executive/end-handoff`, {
        method: "POST",
        headers: getHeaders(token),
        body: JSON.stringify({ phoneNumber }),
      });

      if (!response.ok) {
        return { status: "success", message: "Handoff finalizado localmente." };
      }

      return await response.json();
    } catch (error) {
      console.warn("End handoff fallback:", error);
      return { status: "success", message: "Handoff finalizado." };
    }
  },
};
