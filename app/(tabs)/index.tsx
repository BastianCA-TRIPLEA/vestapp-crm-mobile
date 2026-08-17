import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import {
  Users,
  Clock,
  CalendarCheck,
  Bot,
  AlertTriangle,
  ChevronRight,
  Zap,
  MessageCircle,
  Headphones,
  User,
} from "lucide-react-native";
import { MetricCard } from "../../components/dashboard/MetricCard";
import { Badge } from "../../components/ui/Badge";
import { ThemeToggle } from "../../components/ui/ThemeToggle";
import { UserProfileModal } from "../../components/ui/UserProfileModal";
import { Conversation } from "../../types";
import { crmApi } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { useAppTheme } from "../../context/ThemeContext";

const formatPhoneNumber = (val?: string) => {
  if (!val) return "";
  const clean = val.replace(/@s\.whatsapp\.net$/, "").replace(/^\++/, "");
  return `+${clean}`;
};

export default function DashboardScreen() {
  const router = useRouter();
  const { token } = useAuth();
  const { colors, isDark } = useAppTheme();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [profileModalVisible, setProfileModalVisible] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const res = await crmApi.getConversations(
        { limit: 50 },
        token || undefined
      );
      if (res && res.conversations) {
        setConversations(res.conversations);
      }
    } catch (err) {
      console.warn("Error cargando dashboard desde /api/conversations:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  const urgentConversations = conversations.filter(
    (c) =>
      c.statusInteraction === "HOT" ||
      c.statusInteraction === "WARM" ||
      (c.unreadCount && c.unreadCount > 0)
  );

  const hotCount = conversations.filter(
    (c) => c.statusInteraction === "HOT"
  ).length;
  const warmCount = conversations.filter(
    (c) => c.statusInteraction === "WARM"
  ).length;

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

      {/* Top Header */}
      <View
        style={{
          backgroundColor: colors.card,
          borderBottomColor: colors.border,
          borderBottomWidth: 1,
        }}
        className="flex-row items-center justify-between px-4 py-3"
      >
        <View className="flex-row items-center space-x-2.5">
          <View
            style={{ backgroundColor: "#ffffff" }}
            className="h-8 w-24 rounded-lg items-center justify-center p-1 border border-slate-200 shadow-sm"
          >
            <Image
              source={require("../../assets/logo.png")}
              style={{ width: "100%", height: "100%" }}
              resizeMode="contain"
            />
          </View>
          <View
            style={{
              backgroundColor: "rgba(124, 58, 237, 0.12)",
              borderColor: "rgba(124, 58, 237, 0.25)",
            }}
            className="rounded-md px-2 py-0.5 border"
          >
            <Text className="text-[10px] font-bold text-purple-400">
              CRM CHATS
            </Text>
          </View>
        </View>

        {/* Right: Live Pill + Theme Switcher + User Profile */}
        <View className="flex-row items-center space-x-2">
          <View
            style={{
              backgroundColor: isDark
                ? "rgba(6, 78, 59, 0.7)"
                : "rgba(209, 250, 229, 0.9)",
              borderColor: isDark ? "#065f46" : "#a7f3d0",
            }}
            className="flex-row items-center rounded-full border px-2.5 py-1"
          >
            <View className="mr-1 h-1.5 w-1.5 rounded-full bg-emerald-400" />
            <Text
              style={{ color: isDark ? "#6ee7b7" : "#065f46" }}
              className="text-[10px] font-bold"
            >
              Live
            </Text>
          </View>
          <ThemeToggle size={16} />
          <TouchableOpacity
            onPress={() => setProfileModalVisible(true)}
            style={{
              backgroundColor: isDark ? "#1e293b" : "#e0f2fe",
              borderColor: isDark ? "#38bdf8" : "#0284c7",
            }}
            className="h-8 w-8 rounded-full border items-center justify-center shadow-sm active:opacity-75"
          >
            <User size={15} color={isDark ? "#38bdf8" : "#0284c7"} />
          </TouchableOpacity>
        </View>
      </View>

      <UserProfileModal
        visible={profileModalVisible}
        onClose={() => setProfileModalVisible(false)}
      />

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 36,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#7c3aed"
          />
        }
      >
        {/* Realtime Overview Banner */}
        <View
          style={{
            backgroundColor: colors.card,
            borderColor: colors.border,
          }}
          className="mb-5 overflow-hidden rounded-2xl border p-4 shadow-sm"
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center space-x-3 flex-1 mr-2 min-w-0">
              <View
                style={{ backgroundColor: "rgba(124, 58, 237, 0.15)" }}
                className="rounded-xl p-2.5 items-center justify-center"
              >
                <MessageCircle size={20} color="#7c3aed" />
              </View>
              <View className="flex-1 min-w-0">
                <Text
                  style={{ color: colors.textPrimary }}
                  className="text-sm font-bold"
                  numberOfLines={1}
                >
                  WhatsApp CRM Gateway
                </Text>
                <Text
                  style={{ color: colors.textSecondary }}
                  className="text-[11px] mt-0.5"
                  numberOfLines={1}
                >
                  Bot + Intervención de Ejecutivos
                </Text>
              </View>
            </View>

            <View
              style={{
                backgroundColor: isDark
                  ? "rgba(6, 78, 59, 0.8)"
                  : "rgba(209, 250, 229, 0.9)",
                borderColor: isDark ? "#047857" : "#6ee7b7",
              }}
              className="rounded-lg px-2.5 py-1 border flex-row items-center flex-shrink-0"
            >
              <Zap size={12} color="#10b981" />
              <Text
                style={{ color: isDark ? "#6ee7b7" : "#047857" }}
                className="text-[11px] font-bold ml-1"
              >
                Activo
              </Text>
            </View>
          </View>
        </View>

        {/* KPI Grid Section */}
        <Text
          style={{ color: colors.textMuted }}
          className="mb-3 text-[11px] font-bold uppercase tracking-wider"
        >
          Métricas Comerciales en Tiempo Real
        </Text>

        <View className="mb-3 flex-row space-x-3">
          <MetricCard
            title="Chats Activos"
            value={String(conversations.length)}
            trend={{ value: `${conversations.length} activos`, isPositive: true }}
            icon={Users}
            accentColor="sky"
            onPress={() => router.push("/(tabs)/chats")}
          />
          <MetricCard
            title="Leads HOT 🔥"
            value={String(hotCount)}
            trend={{ value: "Prioridad", isPositive: true }}
            icon={Headphones}
            accentColor="violet"
            onPress={() => router.push("/(tabs)/chats")}
          />
        </View>

        <View className="mb-5 flex-row space-x-3">
          <MetricCard
            title="En Negociación"
            value={String(warmCount)}
            trend={{ value: "WARM", isPositive: true }}
            icon={Clock}
            accentColor="emerald"
          />
          <MetricCard
            title="Calificados"
            value={String(hotCount + warmCount)}
            trend={{ value: "Alta intención", isPositive: true }}
            icon={CalendarCheck}
            accentColor="amber"
          />
        </View>

        {/* Priority Attention Section */}
        <View className="mb-3.5 flex-row items-center justify-between">
          <View className="flex-row items-center space-x-1.5 flex-1 mr-2 min-w-0">
            <AlertTriangle size={15} color="#fb7185" />
            <Text
              className="text-xs font-bold uppercase tracking-wider text-rose-500"
              numberOfLines={1}
            >
              Atención Prioritaria ({urgentConversations.length})
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => router.push("/(tabs)/chats")}
            className="flex-row items-center flex-shrink-0 active:opacity-75"
          >
            <Text className="text-xs font-semibold text-purple-500 mr-0.5">
              Ver todos
            </Text>
            <ChevronRight size={14} color="#a855f7" />
          </TouchableOpacity>
        </View>

        {loading ? (
          <View className="py-8 items-center justify-center">
            <ActivityIndicator size="small" color="#7c3aed" />
          </View>
        ) : urgentConversations.length === 0 ? (
          <View
            style={{
              backgroundColor: colors.card,
              borderColor: colors.border,
            }}
            className="rounded-2xl border p-6 items-center justify-center mb-4"
          >
            <Text
              style={{ color: colors.textPrimary }}
              className="text-sm font-semibold"
            >
              No hay alertas pendientes
            </Text>
            <Text
              style={{ color: colors.textMuted }}
              className="text-xs text-center mt-1.5"
            >
              Todas las conversaciones han sido atendidas o están gestionadas por
              el Bot.
            </Text>
          </View>
        ) : (
          <View className="space-y-3">
            {urgentConversations.slice(0, 5).map((conv) => {
              const displayName =
                conv.lead?.name || conv.clientName || `Cliente #${conv.id.slice(0, 6)}`;
              const phoneText = formatPhoneNumber(conv.waId);

              return (
                <TouchableOpacity
                  key={conv.id}
                  activeOpacity={0.75}
                  onPress={() => handleOpenChat(conv)}
                  style={{
                    backgroundColor: colors.card,
                    borderColor:
                      conv.statusInteraction === "HOT"
                        ? "rgba(244, 63, 94, 0.35)"
                        : colors.border,
                  }}
                  className="rounded-2xl border p-4 shadow-sm mb-3.5"
                >
                  <View className="flex-row items-center justify-between mb-1.5">
                    <View className="flex-1 mr-2 min-w-0">
                      <View className="flex-row items-center space-x-2">
                        <Text
                          style={{ color: colors.textPrimary }}
                          className="text-sm font-bold flex-1 min-w-0"
                          numberOfLines={1}
                        >
                          {displayName}
                        </Text>
                        <Badge
                          interactionStatus={conv.statusInteraction}
                          size="sm"
                        />
                      </View>
                      <Text
                        style={{ color: colors.textSecondary }}
                        className="text-xs mt-1"
                        numberOfLines={1}
                      >
                        WhatsApp {phoneText}
                        {conv.lead?.propertyInterest
                          ? ` • ${conv.lead.propertyInterest}`
                          : ""}
                      </Text>
                    </View>
                  </View>

                  {conv.lastMessage?.content ? (
                    <View
                      style={{
                        backgroundColor: colors.cardSecondary,
                        borderColor: colors.border,
                      }}
                      className="mt-2.5 mb-1 rounded-xl p-2.5 border"
                    >
                      <Text
                        style={{ color: colors.textSecondary }}
                        className="text-xs"
                        numberOfLines={1}
                      >
                        {conv.lastMessage.content}
                      </Text>
                    </View>
                  ) : null}

                  <View
                    style={{ borderTopColor: colors.border }}
                    className="mt-3 flex-row items-center justify-between border-t pt-2.5"
                  >
                    <View className="flex-row items-center space-x-1.5">
                      <Badge
                        customLabel={
                          conv.isHandoffActive ? "👤 Handoff" : "🤖 Bot"
                        }
                        variant="purple"
                        size="sm"
                      />
                    </View>
                    <View className="flex-row items-center">
                      <Text className="text-xs font-semibold text-purple-500 mr-0.5">
                        Atender en WhatsApp
                      </Text>
                      <ChevronRight size={14} color="#a855f7" />
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
