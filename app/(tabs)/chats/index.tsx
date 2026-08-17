import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Animated,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import { io, Socket } from "socket.io-client";
import {
  Search,
  Bot,
  User,
  ChevronRight,
  MessageSquare,
  Sparkles,
  RotateCw,
} from "lucide-react-native";
import { Badge } from "../../../components/ui/Badge";
import { ThemeToggle } from "../../../components/ui/ThemeToggle";
import { Conversation, SenderType } from "../../../types";
import { crmApi } from "../../../services/api";
import { useAuth } from "../../../context/AuthContext";
import { useAppTheme } from "../../../context/ThemeContext";
import { ENV } from "../../../config/env";
import { parseMessageContent, formatDateTime } from "../../../utils/messageParser";
import { format } from "date-fns";

type FilterType = "all" | "hot" | "warm" | "cold";

const formatPhoneNumber = (val?: string) => {
  if (!val) return "";
  const clean = val.replace(/@s\.whatsapp\.net$/, "").replace(/^\++/, "");
  return `+${clean}`;
};

const FILTERS: { id: FilterType; label: string }[] = [
  { id: "all", label: "Todos" },
  { id: "hot", label: "🔥 HOT" },
  { id: "warm", label: "⚡ WARM" },
  { id: "cold", label: "❄️ COLD" },
];

export default function ChatsListScreen() {
  const router = useRouter();
  const { token } = useAuth();
  const { colors, isDark } = useAppTheme();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isManualReloading, setIsManualReloading] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterType>("all");
  const [search, setSearch] = useState("");

  const loadConversations = useCallback(
    async (showLoadingSpinner = false) => {
      if (showLoadingSpinner) setLoading(true);
      try {
        const res = await crmApi.getConversations(
          { limit: 50 },
          token || undefined
        );
        if (res && res.conversations) {
          setConversations(res.conversations);
        }
      } catch (err) {
        console.warn("Error fetching conversations:", err);
      } finally {
        setLoading(false);
        setRefreshing(false);
        setIsManualReloading(false);
      }
    },
    [token]
  );

  // Recarga automática al entrar en foco + polling periódico cada 8 segundos como respaldo
  useFocusEffect(
    useCallback(() => {
      loadConversations();

      const pollInterval = setInterval(() => {
        loadConversations();
      }, 8000);

      return () => clearInterval(pollInterval);
    }, [loadConversations])
  );

  const handleManualReload = async () => {
    setIsManualReloading(true);
    await loadConversations();
  };

  // Escuchar mensajes y actualizaciones de leads en tiempo real con Socket.IO
  useEffect(() => {
    let socket: Socket | null = null;
    try {
      socket = io(`${ENV.BACKEND_URL}/chat`, {
        auth: {
          token: token || "demo-jwt-token",
          apiKey: ENV.CRM_API_KEY,
        },
        extraHeaders: {
          "x-api-key": ENV.CRM_API_KEY,
          Authorization: `Bearer ${token || ""}`,
        },
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        reconnectionAttempts: 10,
        transports: ["websocket", "polling"],
      });

      const handleLiveMessage = (rawMsg: any) => {
        if (!rawMsg) return;

        const convId = rawMsg.conversationId || rawMsg.conversation?.id;
        const cleanWa = (rawMsg.waId || rawMsg.phoneNumber || "").replace(
          /@s\.whatsapp\.net$/,
          ""
        );
        const { cleanContent, formattedDateTime } = parseMessageContent(
          rawMsg.message ?? rawMsg.content ?? "",
          rawMsg.timestamp || rawMsg.createdAt
        );

        const rawType = String(rawMsg.senderType || "").toLowerCase();
        const senderType: SenderType =
          rawType === "lead"
            ? "lead"
            : rawType === "bot"
            ? "bot"
            : "executive";

        setConversations((prev) => {
          const idx = prev.findIndex(
            (c) =>
              (convId && c.id === convId) ||
              (cleanWa && c.waId === cleanWa) ||
              (rawMsg.leadId && c.leadId === rawMsg.leadId)
          );

          if (idx !== -1) {
            const current = prev[idx];
            const updated: Conversation = {
              ...current,
              updatedAt: new Date().toISOString(),
              unreadCount:
                (current.unreadCount || 0) + (senderType === "lead" ? 1 : 0),
              lastMessage: {
                content: cleanContent,
                timestamp: formattedDateTime,
                senderType,
              },
            };
            const next = [...prev];
            next.splice(idx, 1);
            return [updated, ...next];
          } else {
            loadConversations();
            return prev;
          }
        });
      };

      // Múltiples eventos del Gateway
      socket.on("new_message", handleLiveMessage);
      socket.on("message", handleLiveMessage);
      socket.on("chat_message", handleLiveMessage);
      socket.on("receive_message", handleLiveMessage);

      socket.on("chat:status_updated", () => {
        loadConversations();
      });

      socket.on("status_update", () => {
        loadConversations();
      });

      socket.on("lead:updated", () => {
        loadConversations();
      });
    } catch (err) {
      console.warn("Socket listener error in chats list:", err);
    }

    return () => {
      if (socket) {
        socket.disconnect();
      }
    };
  }, [token, loadConversations]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadConversations();
  }, [loadConversations]);

  const filteredConversations = useMemo(() => {
    return conversations.filter((conv) => {
      const name = conv.lead?.name || conv.clientName || "";
      const waId = conv.waId || "";
      const prop = conv.lead?.propertyInterest || "";

      const matchesSearch =
        search.trim() === "" ||
        name.toLowerCase().includes(search.toLowerCase()) ||
        waId.includes(search) ||
        prop.toLowerCase().includes(search.toLowerCase());

      let matchesFilter = true;
      if (activeFilter === "hot") {
        matchesFilter = conv.statusInteraction === "HOT";
      } else if (activeFilter === "warm") {
        matchesFilter = conv.statusInteraction === "WARM";
      } else if (activeFilter === "cold") {
        matchesFilter = conv.statusInteraction === "COLD";
      }

      return matchesSearch && matchesFilter;
    });
  }, [conversations, search, activeFilter]);

  const handleOpenChat = (item: Conversation) => {
    router.push({
      pathname: "/chats/[id]",
      params: {
        id: item.id,
        waId: item.waId,
        leadId: item.leadId || item.lead?.id,
        leadName: item.lead?.name || item.clientName,
        propertyInterest: item.lead?.propertyInterest,
        statusInteraction: item.statusInteraction,
        budget: item.lead?.budget ? String(item.lead.budget) : undefined,
      },
    });
  };

  return (
    <SafeAreaView
      edges={["top"]}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <StatusBar
        barStyle={isDark ? "light-content" : "dark-content"}
        backgroundColor={colors.background}
      />

      {/* Screen Header */}
      <View
        style={{
          backgroundColor: colors.card,
          borderBottomColor: colors.border,
          borderBottomWidth: 1,
        }}
        className="px-4 pt-3 pb-2.5"
      >
        <View className="flex-row items-center justify-between">
          <View className="flex-1 mr-2 min-w-0">
            <Text
              style={{ color: colors.textPrimary }}
              className="text-xl font-bold"
              numberOfLines={1}
            >
              Bandeja de Chats
            </Text>
            <Text
              style={{ color: colors.textSecondary }}
              className="text-[11px] mt-0.5"
            >
              {filteredConversations.length} conversaciones activas
            </Text>
          </View>

          <View className="flex-row items-center space-x-1.5 flex-shrink-0">
            {/* Live Indicator Pill */}
            <View
              style={{
                backgroundColor: isDark
                  ? "rgba(6, 78, 59, 0.8)"
                  : "rgba(209, 250, 229, 0.9)",
                borderColor: isDark ? "#065f46" : "#a7f3d0",
              }}
              className="flex-row items-center rounded-xl border px-2.5 py-1"
            >
              <View className="h-1.5 w-1.5 rounded-full bg-emerald-400 mr-1" />
              <Text
                style={{ color: isDark ? "#6ee7b7" : "#065f46" }}
                className="text-[10px] font-bold"
              >
                Live
              </Text>
            </View>

            {/* Reload Button */}
            <TouchableOpacity
              onPress={handleManualReload}
              disabled={isManualReloading}
              style={{
                backgroundColor: isDark ? "#1e293b" : "#e0f2fe",
                borderColor: isDark ? "#334155" : "#bae6fd",
              }}
              className="h-8 w-8 rounded-xl border items-center justify-center shadow-sm active:opacity-75"
            >
              {isManualReloading ? (
                <ActivityIndicator size="small" color="#7c3aed" />
              ) : (
                <RotateCw
                  size={15}
                  color={isDark ? "#38bdf8" : "#0284c7"}
                />
              )}
            </TouchableOpacity>

            <ThemeToggle size={16} />
          </View>
        </View>

        {/* Search */}
        <View
          style={{
            backgroundColor: colors.inputBg,
            borderColor: colors.border,
          }}
          className="mt-2.5 flex-row items-center rounded-xl border px-3 py-2"
        >
          <Search size={16} color={isDark ? "#94a3b8" : "#64748b"} />
          <TextInput
            placeholder="Buscar por cliente, WhatsApp o proyecto"
            placeholderTextColor={isDark ? "#64748b" : "#94a3b8"}
            value={search}
            onChangeText={setSearch}
            style={{ color: colors.textPrimary }}
            className="ml-2 flex-1 text-xs"
          />
        </View>

        {/* Filters */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mt-2.5 -mx-4 px-4"
          contentContainerStyle={{ paddingRight: 16 }}
        >
          {FILTERS.map((f) => {
            const isActive = activeFilter === f.id;
            return (
              <TouchableOpacity
                key={f.id}
                onPress={() => setActiveFilter(f.id)}
                style={
                  isActive
                    ? {
                        backgroundColor: "#7c3aed",
                        borderColor: "#6d28d9",
                      }
                    : {
                        backgroundColor: colors.cardSecondary,
                        borderColor: colors.border,
                      }
                }
                className="mr-1.5 rounded-lg px-3 py-1 border"
              >
                <Text
                  style={{
                    color: isActive ? "#ffffff" : colors.textSecondary,
                    fontWeight: isActive ? "700" : "500",
                  }}
                  className="text-[11px]"
                >
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Conversations List */}
      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#7c3aed" />
          <Text
            style={{ color: colors.textSecondary }}
            className="text-xs mt-2"
          >
            Cargando conversaciones...
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredConversations}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 16,
            paddingBottom: 36,
            flexGrow: 1,
          }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#7c3aed"
            />
          }
          ListEmptyComponent={
            <View className="flex-1 items-center justify-center py-16 px-6">
              <View
                style={{
                  backgroundColor: colors.cardSecondary,
                  borderColor: colors.border,
                }}
                className="h-14 w-14 rounded-2xl border items-center justify-center mb-3"
              >
                <MessageSquare size={24} color="#64748b" />
              </View>
              <Text
                style={{ color: colors.textPrimary }}
                className="text-sm font-bold text-center"
              >
                No hay conversaciones activas
              </Text>
              <Text
                style={{ color: colors.textMuted }}
                className="text-xs text-center mt-1.5"
              >
                Las nuevas conversaciones de WhatsApp aparecerán aquí en tiempo
                real.
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const displayName =
              item.lead?.name || item.clientName || `Cliente #${item.id.slice(0, 6)}`;
            const timeFormatted = item.updatedAt
              ? format(new Date(item.updatedAt), "dd/MM HH:mm")
              : "";
            const phoneText = formatPhoneNumber(item.waId);

            return (
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => handleOpenChat(item)}
                style={{
                  backgroundColor: colors.card,
                  borderColor:
                    item.statusInteraction === "HOT"
                      ? "rgba(244, 63, 94, 0.35)"
                      : colors.border,
                }}
                className="mb-3.5 rounded-2xl border p-4 shadow-sm"
              >
                <View className="flex-row items-start justify-between">
                  {/* Avatar + Info */}
                  <View className="flex-row items-center space-x-3 flex-1 min-w-0 mr-2">
                    <View
                      style={{
                        backgroundColor: isDark ? "#1e293b" : "#e0f2fe",
                        borderColor: isDark ? "#334155" : "#bae6fd",
                      }}
                      className="h-10 w-10 rounded-xl border items-center justify-center"
                    >
                      <User
                        size={18}
                        color={isDark ? "#38bdf8" : "#0284c7"}
                      />
                    </View>
                    <View className="flex-1 min-w-0">
                      <View className="flex-row items-center space-x-1.5">
                        <Text
                          style={{ color: colors.textPrimary }}
                          className="text-sm font-bold flex-1 min-w-0"
                          numberOfLines={1}
                        >
                          {displayName}
                        </Text>
                        <Badge
                          interactionStatus={item.statusInteraction}
                          size="sm"
                        />
                      </View>
                      <Text
                        style={{ color: colors.textSecondary }}
                        className="text-xs mt-0.5"
                        numberOfLines={1}
                      >
                        WhatsApp {phoneText}
                        {item.lead?.propertyInterest
                          ? ` • ${item.lead.propertyInterest}`
                          : ""}
                      </Text>
                    </View>
                  </View>

                  {/* Timestamp & Unread */}
                  <View className="items-end flex-shrink-0">
                    <Text
                      style={{ color: colors.textMuted }}
                      className="text-[10px] font-medium"
                    >
                      {timeFormatted}
                    </Text>
                    {(item.unreadCount || 0) > 0 && (
                      <View className="mt-1.5 h-4 min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1">
                        <Text className="text-[9px] font-bold text-white">
                          {item.unreadCount}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>

                {/* Last message preview */}
                {item.lastMessage?.content ? (
                  <View
                    style={{
                      backgroundColor: colors.cardSecondary,
                      borderColor: colors.border,
                    }}
                    className="mt-3 rounded-xl p-2.5 border"
                  >
                    <Text
                      style={{ color: colors.textSecondary }}
                      className="text-xs"
                      numberOfLines={1}
                    >
                      {item.lastMessage.content}
                    </Text>
                  </View>
                ) : null}

                {/* Footer */}
                <View
                  style={{ borderTopColor: colors.border }}
                  className="mt-3 flex-row items-center justify-between border-t pt-2.5"
                >
                  <View className="flex-row items-center space-x-1.5">
                    {item.isHandoffActive ? (
                      <Badge
                        customLabel="👤 Handoff"
                        variant="purple"
                        size="sm"
                      />
                    ) : (
                      <Badge
                        customLabel="🤖 Bot"
                        variant="success"
                        size="sm"
                      />
                    )}
                  </View>
                  <View className="flex-row items-center">
                    <Text className="text-xs font-semibold text-purple-500 mr-0.5">
                      Abrir Chat
                    </Text>
                    <ChevronRight size={14} color="#a855f7" />
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}
