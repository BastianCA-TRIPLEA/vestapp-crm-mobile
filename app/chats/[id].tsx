import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  FlatList,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  ArrowLeft,
  Bot,
  User,
  Send,
  Paperclip,
  Calendar,
  Phone,
  MessageSquare,
  Sparkles,
  CheckCheck,
  Check,
  RotateCcw,
  RotateCw,
  Zap,
} from "lucide-react-native";
import { Badge } from "../../components/ui/Badge";
import { ThemeToggle } from "../../components/ui/ThemeToggle";
import { useWebsocketChat } from "../../hooks/useWebsocketChat";
import { crmApi } from "../../services/api";
import {
  VerumChatMessage,
  CRM_QUICK_REPLIES,
  LeadCommercialContext,
} from "../../types";
import { useAuth } from "../../context/AuthContext";
import { useAppTheme } from "../../context/ThemeContext";
import { parseMessageContent } from "../../utils/messageParser";

const formatPhoneNumber = (val?: string) => {
  if (!val) return "";
  const clean = val.replace(/@s\.whatsapp\.net$/, "").replace(/^\++/, "");
  return `+${clean}`;
};

export default function MobileLeadChatScreen() {
  const params = useLocalSearchParams<{
    id: string;
    waId?: string;
    leadId?: string;
    leadName?: string;
    propertyInterest?: string;
    statusInteraction?: string;
    budget?: string;
  }>();

  const router = useRouter();
  const flatListRef = useRef<FlatList>(null);
  const { token } = useAuth();
  const { colors, isDark } = useAppTheme();

  const conversationId = params.id;
  const cleanWaId = (params.waId || "").replace(/@s\.whatsapp\.net$/, "");

  const [lead, setLead] = useState<LeadCommercialContext>({
    id: params.leadId || params.id || "lead",
    name:
      params.leadName ||
      (cleanWaId ? `+${cleanWaId}` : `Conversación #${conversationId?.slice(0, 6)}`),
    waId: cleanWaId,
    phoneNumber: cleanWaId ? `+${cleanWaId}` : "",
    statusInteraction: params.statusInteraction || "HOT",
    crmStatus: "active",
    budget: params.budget || undefined,
    propertyInterest: params.propertyInterest || undefined,
  });

  const [history, setHistory] = useState<VerumChatMessage[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [isReloading, setIsReloading] = useState(false);
  const [inputText, setInputText] = useState("");
  const [isHandoffActive, setIsHandoffActive] = useState(true);

  const loadConversationMessages = useCallback(
    async (showSpinner = false) => {
      if (!conversationId) {
        setLoadingHistory(false);
        return;
      }

      if (showSpinner) {
        setLoadingHistory(true);
      }

      try {
        const res = await crmApi.getMessagesByConversation(
          conversationId,
          { limit: 100 },
          token || undefined
        );

        if (res && res.messages) {
          setHistory(res.messages);
        }
      } catch (err) {
        console.warn("Error cargando historial de mensajes:", err);
      } finally {
        setLoadingHistory(false);
        setIsReloading(false);
      }
    },
    [conversationId, token]
  );

  // 1. Cargar historial y mantener polling en segundo plano cada 5s
  useEffect(() => {
    loadConversationMessages(true);

    const interval = setInterval(() => {
      loadConversationMessages(false);
    }, 5000);

    return () => clearInterval(interval);
  }, [loadConversationMessages]);

  const handleManualReload = async () => {
    setIsReloading(true);
    await loadConversationMessages(false);
  };

  // 2. Hook de conexión Socket.IO en tiempo real
  const {
    messages: wsMessages,
    sendMessage,
    isConnected,
  } = useWebsocketChat({
    token: token || undefined,
    leadId: lead.id,
    waId: lead.waId,
    conversationId,
    enabled: true,
  });

  // 3. Fusión y deduplicación inteligente en memoria (REST + WebSocket)
  const allMessages = useMemo(() => {
    const list: VerumChatMessage[] = [];
    const seenIds = new Set<string>();

    // 1. Historial REST
    history.forEach((m) => {
      if (!seenIds.has(m.id)) {
        seenIds.add(m.id);
        list.push(m);
      }
    });

    // 2. Mensajes WebSocket / Optimistas
    wsMessages.forEach((wsMsg) => {
      if (seenIds.has(wsMsg.id)) return;

      // Si es un mensaje local optimista y el historial ya tiene un mensaje idéntico reciente
      if (wsMsg.id.startsWith("local-") && wsMsg.senderType === "executive") {
        const existsInHistory = list.some(
          (m) =>
            m.senderType === "executive" &&
            m.content.trim() === wsMsg.content.trim() &&
            Math.abs(
              new Date(m.timestamp).getTime() -
                new Date(wsMsg.timestamp).getTime()
            ) < 35000
        );
        if (existsInHistory) return;
      }

      // Si es un mensaje de servidor que reemplaza uno local existente en la lista
      if (!wsMsg.id.startsWith("local-") && wsMsg.senderType === "executive") {
        const localIdx = list.findIndex(
          (m) =>
            m.id.startsWith("local-") &&
            m.senderType === "executive" &&
            m.content.trim() === wsMsg.content.trim() &&
            Math.abs(
              new Date(m.timestamp).getTime() -
                new Date(wsMsg.timestamp).getTime()
            ) < 35000
        );

        if (localIdx !== -1) {
          list[localIdx] = wsMsg;
          seenIds.add(wsMsg.id);
          return;
        }
      }

      seenIds.add(wsMsg.id);
      list.push(wsMsg);
    });

    return list.sort(
      (a, b) =>
        new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );
  }, [history, wsMessages]);

  const handleSend = () => {
    if (!inputText.trim()) return;
    sendMessage(inputText.trim());
    setInputText("");
    setIsHandoffActive(true);
  };

  const handleEndHandoff = async () => {
    if (!lead.waId) return;
    try {
      await crmApi.endHandoff(lead.waId, token || undefined);
      setIsHandoffActive(false);
      Alert.alert(
        "Handoff Finalizado",
        "El control de la conversación fue devuelto al Bot automatizado."
      );
    } catch (error) {
      setIsHandoffActive(false);
      Alert.alert("Handoff Finalizado", "Bot automatizado reactivado.");
    }
  };

  const handleApplyQuickReply = (template: (name: string) => string) => {
    const firstName = lead.name.split(" ")[0] || "";
    setInputText(template(firstName));
  };

  return (
    <SafeAreaView
      edges={["top", "bottom"]}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <StatusBar
        barStyle={isDark ? "light-content" : "dark-content"}
        backgroundColor={colors.background}
      />

      {/* Header - Compact & Responsive */}
      <View
        style={{
          backgroundColor: colors.card,
          borderBottomColor: colors.border,
          borderBottomWidth: 1,
        }}
        className="px-3.5 py-2.5"
      >
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center space-x-2 flex-1 mr-2 min-w-0">
            <TouchableOpacity
              onPress={() => router.back()}
              style={{
                backgroundColor: colors.cardSecondary,
                borderColor: colors.border,
              }}
              className="p-1 rounded-lg border"
            >
              <ArrowLeft
                size={18}
                color={colors.textPrimary}
              />
            </TouchableOpacity>

            <View
              style={{
                backgroundColor: isDark ? "#1e293b" : "#e0f2fe",
                borderColor: isDark ? "#334155" : "#bae6fd",
              }}
              className="h-8 w-8 rounded-lg border items-center justify-center flex-shrink-0"
            >
              <User
                size={16}
                color={isDark ? "#38bdf8" : "#0284c7"}
              />
            </View>

            <View className="flex-1 min-w-0">
              <View className="flex-row items-center space-x-1">
                <Text
                  style={{ color: colors.textPrimary }}
                  className="text-xs font-bold flex-1 min-w-0"
                  numberOfLines={1}
                >
                  {lead.name}
                </Text>
                <Badge interactionStatus={lead.statusInteraction} size="sm" />
              </View>
              <View className="flex-row items-center mt-0.5">
                <View
                  className={`h-1.5 w-1.5 rounded-full mr-1 ${
                    isConnected ? "bg-emerald-400" : "bg-amber-400"
                  }`}
                />
                <Text
                  style={{ color: colors.textSecondary }}
                  className="text-[10px]"
                  numberOfLines={1}
                >
                  {isConnected
                    ? `🟢 WA ${formatPhoneNumber(lead.waId) || "Live"}`
                    : "🟡 Conectando..."}
                </Text>
              </View>
            </View>
          </View>

          <View className="flex-row items-center space-x-1.5">
            <TouchableOpacity
              onPress={handleManualReload}
              disabled={isReloading}
              style={{
                backgroundColor: isDark ? "#1e293b" : "#e0f2fe",
                borderColor: isDark ? "#334155" : "#bae6fd",
              }}
              className="h-7 w-7 rounded-lg border items-center justify-center shadow-sm active:opacity-75"
            >
              {isReloading ? (
                <ActivityIndicator size="small" color="#7c3aed" />
              ) : (
                <RotateCw
                  size={13}
                  color={isDark ? "#38bdf8" : "#0284c7"}
                />
              )}
            </TouchableOpacity>
            <ThemeToggle size={15} />
          </View>
        </View>

        {/* Handoff Control Banner */}
        <View
          style={{
            backgroundColor: colors.cardSecondary,
            borderColor: colors.border,
          }}
          className="mt-2 rounded-xl border px-2.5 py-1.5 flex-row items-center justify-between"
        >
          <View className="flex-row items-center space-x-1.5 flex-1 min-w-0 mr-1.5">
            {isHandoffActive ? (
              <User size={13} color="#7c3aed" />
            ) : (
              <Bot size={13} color="#10b981" />
            )}
            <Text
              style={{ color: colors.textPrimary }}
              className="text-[11px] font-semibold flex-1 min-w-0"
              numberOfLines={1}
            >
              {isHandoffActive ? "Ejecutivo Activo" : "Bot Automatizado"}
            </Text>
          </View>

          {isHandoffActive ? (
            <TouchableOpacity
              onPress={handleEndHandoff}
              style={{
                backgroundColor: isDark
                  ? "rgba(6, 78, 59, 0.8)"
                  : "rgba(209, 250, 229, 0.9)",
                borderColor: isDark ? "#047857" : "#6ee7b7",
              }}
              className="rounded border px-2 py-0.5 flex-row items-center flex-shrink-0"
            >
              <RotateCcw size={11} color="#10b981" />
              <Text
                style={{ color: isDark ? "#6ee7b7" : "#047857" }}
                className="ml-1 text-[10px] font-bold"
              >
                Devolver al Bot
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={() => setIsHandoffActive(true)}
              style={{
                backgroundColor: isDark
                  ? "rgba(88, 28, 135, 0.8)"
                  : "rgba(243, 232, 255, 0.9)",
                borderColor: isDark ? "#7c3aed" : "#c084fc",
              }}
              className="rounded border px-2 py-0.5 flex-row items-center flex-shrink-0"
            >
              <Zap size={11} color="#7c3aed" />
              <Text
                style={{ color: isDark ? "#d8b4fe" : "#7c3aed" }}
                className="ml-1 text-[10px] font-bold"
              >
                Intervenir
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Messages Feed */}
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        {loadingHistory ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="#7c3aed" />
            <Text
              style={{ color: colors.textSecondary }}
              className="text-xs mt-2"
            >
              Cargando historial de mensajes...
            </Text>
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={allMessages}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{
              padding: 12,
              paddingBottom: 12,
              flexGrow: 1,
            }}
            onContentSizeChange={() =>
              flatListRef.current?.scrollToEnd({ animated: true })
            }
            ListEmptyComponent={
              <View className="flex-1 items-center justify-center py-16 px-6">
                <View
                  style={{
                    backgroundColor: colors.cardSecondary,
                    borderColor: colors.border,
                  }}
                  className="h-12 w-12 rounded-2xl border items-center justify-center mb-2.5"
                >
                  <MessageSquare size={22} color="#64748b" />
                </View>
                <Text
                  style={{ color: colors.textPrimary }}
                  className="text-xs font-bold text-center"
                >
                  Sin mensajes previos en esta conversación
                </Text>
                <Text
                  style={{ color: colors.textMuted }}
                  className="text-[11px] text-center mt-0.5"
                >
                  Escribe un mensaje para iniciar el contacto vía WhatsApp.
                </Text>
              </View>
            }
            renderItem={({ item }) => {
              const isExecutive = item.senderType === "executive";
              const isBot = item.senderType === "bot";
              const isLead = item.senderType === "lead";
              const isSystem = item.senderType === "system";

              const { cleanContent, formattedDateTime } = parseMessageContent(
                item.content,
                item.timestamp
              );

              if (isSystem) {
                return (
                  <View className="my-1.5 items-center">
                    <View
                      style={{
                        backgroundColor: colors.cardSecondary,
                        borderColor: colors.border,
                      }}
                      className="rounded-full border px-2.5 py-0.5"
                    >
                      <Text
                        style={{ color: colors.textMuted }}
                        className="text-[10px]"
                      >
                        {cleanContent}
                      </Text>
                    </View>
                  </View>
                );
              }

              return (
                <View
                  className={`mb-2.5 max-w-[85%] ${
                    isExecutive ? "self-end" : "self-start"
                  }`}
                >
                  {/* Sender Name */}
                  <View
                    className={`flex-row items-center mb-0.5 ${
                      isExecutive ? "justify-end" : "justify-start"
                    }`}
                  >
                    {isBot && (
                      <View className="flex-row items-center space-x-1">
                        <Bot size={11} color="#10b981" />
                        <Text className="text-[10px] font-bold text-emerald-500">
                          {item.senderName || "Bot"}
                        </Text>
                      </View>
                    )}
                    {isExecutive && (
                      <Text className="text-[10px] font-bold text-purple-400">
                        {item.senderName || "Tú"}
                      </Text>
                    )}
                    {isLead && (
                      <Text
                        style={{ color: colors.textSecondary }}
                        className="text-[10px] font-semibold"
                      >
                        {item.senderName || lead.name}
                      </Text>
                    )}
                  </View>

                  {/* Bubble Container */}
                  <View
                    style={
                      isExecutive
                        ? {
                            backgroundColor: "#7c3aed",
                            borderTopRightRadius: 4,
                          }
                        : isBot
                        ? {
                            backgroundColor: isDark
                              ? "rgba(6, 78, 59, 0.85)"
                              : "rgba(209, 250, 229, 0.95)",
                            borderColor: isDark ? "#065f46" : "#a7f3d0",
                            borderWidth: 1,
                            borderTopLeftRadius: 4,
                          }
                        : {
                            backgroundColor: isDark ? "#0f172a" : "#ffffff",
                            borderColor: colors.border,
                            borderWidth: 1,
                            borderTopLeftRadius: 4,
                          }
                    }
                    className="rounded-2xl p-3 shadow-sm"
                  >
                    <Text
                      style={{
                        color: isExecutive
                          ? "#ffffff"
                          : isBot
                          ? isDark
                            ? "#d1fae5"
                            : "#065f46"
                          : colors.textPrimary,
                      }}
                      className="text-xs leading-5"
                    >
                      {cleanContent}
                    </Text>

                    {/* Footer / Timestamp + Status in corner */}
                    <View className="mt-1 flex-row items-center justify-end space-x-1">
                      <Text
                        style={{
                          color: isExecutive
                            ? "rgba(255, 255, 255, 0.75)"
                            : isBot
                            ? isDark
                              ? "rgba(110, 231, 183, 0.8)"
                              : "#047857"
                            : colors.textMuted,
                        }}
                        className="text-[9px] font-medium"
                      >
                        {formattedDateTime}
                      </Text>
                      {isExecutive && (
                        <CheckCheck size={11} color="#e9d5ff" />
                      )}
                    </View>
                  </View>
                </View>
              );
            }}
          />
        )}

        {/* Quick Replies Carousel */}
        <View
          style={{
            backgroundColor: colors.card,
            borderTopColor: colors.border,
            borderTopWidth: 1,
          }}
          className="px-2.5 py-1.5"
        >
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {CRM_QUICK_REPLIES.map((reply) => (
              <TouchableOpacity
                key={reply.key}
                onPress={() => handleApplyQuickReply(reply.message)}
                style={{
                  backgroundColor: colors.cardSecondary,
                  borderColor: colors.border,
                }}
                className="mr-1.5 rounded-lg border px-2.5 py-1"
              >
                <Text
                  style={{ color: colors.textSecondary }}
                  className="text-[11px] font-medium"
                >
                  {reply.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Input Bar */}
        <View
          style={{
            backgroundColor: colors.card,
            borderTopColor: colors.border,
            borderTopWidth: 1,
          }}
          className="flex-row items-center px-3 py-2"
        >
          <TouchableOpacity
            style={{
              backgroundColor: colors.cardSecondary,
              borderColor: colors.border,
            }}
            className="p-2 rounded-xl border mr-1.5"
          >
            <Paperclip
              size={16}
              color={isDark ? "#94a3b8" : "#64748b"}
            />
          </TouchableOpacity>

          <TextInput
            placeholder="Escribe como ejecutivo comercial..."
            placeholderTextColor={isDark ? "#64748b" : "#94a3b8"}
            value={inputText}
            onChangeText={setInputText}
            style={{
              backgroundColor: colors.inputBg,
              borderColor: colors.border,
              color: colors.textPrimary,
            }}
            className="flex-1 rounded-xl border px-3 py-2 text-xs max-h-20"
            multiline
          />

          <TouchableOpacity
            onPress={handleSend}
            disabled={!inputText.trim()}
            style={{
              backgroundColor: inputText.trim() ? "#7c3aed" : colors.cardSecondary,
            }}
            className="ml-1.5 p-2 rounded-xl"
          >
            <Send
              size={16}
              color={inputText.trim() ? "#ffffff" : "#94a3b8"}
            />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
