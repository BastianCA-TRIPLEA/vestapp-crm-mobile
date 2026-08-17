import { create } from "zustand";
import { InteractionStatus, ConnectionStatus } from "../types";

export type ChatFilterType =
  | "all"
  | "hot"
  | "warm"
  | "bot"
  | "handoff"
  | "unread";

interface ChatState {
  activeFilter: ChatFilterType;
  searchQuery: string;
  selectedChatId: string | null;
  connectionStatus: ConnectionStatus;
  handoffStates: Record<string, boolean>;

  setActiveFilter: (filter: ChatFilterType) => void;
  setSearchQuery: (query: string) => void;
  setSelectedChatId: (id: string | null) => void;
  setConnectionStatus: (status: ConnectionStatus) => void;
  setHandoffState: (chatId: string, isHandoff: boolean) => void;
}

export const useChatStore = create<ChatState>((set) => ({
  activeFilter: "all",
  searchQuery: "",
  selectedChatId: null,
  connectionStatus: "connected",
  handoffStates: {},

  setActiveFilter: (filter) => set({ activeFilter: filter }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setSelectedChatId: (id) => set({ selectedChatId: id }),
  setConnectionStatus: (status) => set({ connectionStatus: status }),
  setHandoffState: (chatId, isHandoff) =>
    set((state) => ({
      handoffStates: {
        ...state.handoffStates,
        [chatId]: isHandoff,
      },
    })),
}));
