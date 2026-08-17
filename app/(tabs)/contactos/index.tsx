import React, { useState, useMemo, useEffect, useCallback } from "react";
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
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import {
  Search,
  User,
  Phone,
  MessageSquare,
  Home,
  DollarSign,
} from "lucide-react-native";
import { Badge } from "../../../components/ui/Badge";
import { ThemeToggle } from "../../../components/ui/ThemeToggle";
import { LeadCommercialContext } from "../../../types";
import { crmApi } from "../../../services/api";
import { useAuth } from "../../../context/AuthContext";
import { useAppTheme } from "../../../context/ThemeContext";

const formatPhoneNumber = (val?: string) => {
  if (!val) return "";
  const clean = val.replace(/@s\.whatsapp\.net$/, "").replace(/^\++/, "");
  return `+${clean}`;
};

export default function ContactosScreen() {
  const router = useRouter();
  const { token } = useAuth();
  const { colors, isDark } = useAppTheme();

  const [leads, setLeads] = useState<LeadCommercialContext[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<string>("all");

  const loadLeads = useCallback(async () => {
    try {
      const res = await crmApi.getConversations(
        { limit: 100 },
        token || undefined,
      );
      if (res && res.conversations) {
        const mappedLeads: LeadCommercialContext[] = res.conversations.map(
          (c) => ({
            id: c.id,
            name: c.lead?.name || c.clientName || `+${c.waId}`,
            waId: c.waId,
            phoneNumber: c.waId ? `+${c.waId}` : "",
            statusInteraction:
              c.statusInteraction || c.lead?.statusInteraction || "WARM",
            crmStatus: c.status || "active",
            budget: c.lead?.budget,
            propertyInterest: c.lead?.propertyInterest,
            purchaseTimeline: "En evaluación",
          }),
        );
        setLeads(mappedLeads);
      }
    } catch (err) {
      console.warn("Error loading leads:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      loadLeads();
    }, [loadLeads]),
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadLeads();
  }, [loadLeads]);

  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      const matchesSearch =
        search === "" ||
        lead.name.toLowerCase().includes(search.toLowerCase()) ||
        lead.waId.includes(search) ||
        lead.propertyInterest?.toLowerCase().includes(search.toLowerCase());

      let matchesTab = true;
      if (activeTab === "hot") {
        matchesTab = lead.statusInteraction === "HOT";
      } else if (activeTab === "warm") {
        matchesTab = lead.statusInteraction === "WARM";
      } else if (activeTab === "cold") {
        matchesTab = lead.statusInteraction === "COLD";
      }

      return matchesSearch && matchesTab;
    });
  }, [leads, search, activeTab]);

  const handleOpenChat = (item: LeadCommercialContext) => {
    router.push({
      pathname: "/chats/[id]",
      params: {
        id: item.id,
        waId: item.waId,
        leadId: item.id,
        leadName: item.name,
        propertyInterest: item.propertyInterest,
        statusInteraction: item.statusInteraction,
        budget: item.budget ? String(item.budget) : undefined,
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

      {/* Header */}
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
              Directorio de Leads
            </Text>
            <Text
              style={{ color: colors.textSecondary }}
              className="text-[11px] mt-0.5"
            >
              {filteredLeads.length} contactos registrados
            </Text>
          </View>

          <ThemeToggle size={16} />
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
            placeholder="Buscar por nombre, WA +569... o proyecto"
            placeholderTextColor={isDark ? "#64748b" : "#94a3b8"}
            value={search}
            onChangeText={setSearch}
            style={{ color: colors.textPrimary }}
            className="ml-2 flex-1 text-xs"
          />
        </View>

        {/* Tab filters */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mt-2.5 -mx-4 px-4"
          contentContainerStyle={{ paddingRight: 16 }}
        >
          {[
            { id: "all", label: "Todos" },
            { id: "hot", label: "🔥 HOT" },
            { id: "warm", label: "⚡ WARM" },
            { id: "cold", label: "❄️ COLD" },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                onPress={() => setActiveTab(tab.id)}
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
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* List */}
      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#7c3aed" />
          <Text
            style={{ color: colors.textSecondary }}
            className="text-xs mt-2"
          >
            Cargando contactos...
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredLeads}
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
                <User size={24} color="#64748b" />
              </View>
              <Text
                style={{ color: colors.textPrimary }}
                className="text-sm font-bold text-center"
              >
                No hay contactos registrados
              </Text>
              <Text
                style={{ color: colors.textMuted }}
                className="text-xs text-center mt-1.5"
              >
                Las conversaciones activas aparecerán automáticamente aquí.
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View
              style={{
                backgroundColor: colors.card,
                borderColor: colors.border,
              }}
              className="mb-3.5 rounded-2xl border p-4 shadow-sm"
            >
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center space-x-3 flex-1 min-w-0">
                  <View
                    style={{
                      backgroundColor: isDark ? "#1e293b" : "#e0f2fe",
                      borderColor: isDark ? "#334155" : "#bae6fd",
                    }}
                    className="h-10 w-10 rounded-xl border items-center justify-center flex-shrink-0"
                  >
                    <User size={18} color={isDark ? "#38bdf8" : "#0284c7"} />
                  </View>
                  <View className="flex-1 min-w-0">
                    <View className="flex-row items-center space-x-1.5">
                      <Text
                        style={{ color: colors.textPrimary }}
                        className="text-sm font-bold flex-1 min-w-0"
                        numberOfLines={1}
                      >
                        {item.name}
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
                      WhatsApp {formatPhoneNumber(item.waId)}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Commercial Context Details */}
              <View
                style={{
                  backgroundColor: colors.cardSecondary,
                  borderColor: colors.border,
                }}
                className="mt-3 rounded-xl p-3 border space-y-1.5"
              >
                {item.propertyInterest && (
                  <View className="flex-row items-center">
                    <Home size={13} color={isDark ? "#94a3b8" : "#64748b"} />
                    <Text
                      style={{ color: colors.textPrimary }}
                      className="text-xs ml-2 font-medium flex-1 min-w-0"
                      numberOfLines={1}
                    >
                      Interés: {item.propertyInterest}
                    </Text>
                  </View>
                )}
                {item.budget && (
                  <View className="flex-row items-center">
                    <DollarSign size={13} color="#10b981" />
                    <Text className="text-xs text-emerald-500 ml-2 font-semibold">
                      Presupuesto: {item.budget}
                    </Text>
                  </View>
                )}
              </View>

              {/* Action buttons */}
              <View className="mt-3 flex-row space-x-2">
                <TouchableOpacity
                  onPress={() => handleOpenChat(item)}
                  style={{ backgroundColor: "#7c3aed" }}
                  className="flex-1 flex-row items-center justify-center rounded-xl py-2.5 active:opacity-90 shadow-sm"
                >
                  <MessageSquare size={14} color="#ffffff" />
                  <Text className="ml-1.5 text-xs font-bold text-white">
                    Abrir WhatsApp Chat
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={{
                    backgroundColor: colors.cardSecondary,
                    borderColor: colors.border,
                  }}
                  className="flex-row items-center justify-center rounded-xl border px-3 py-2"
                >
                  <Phone size={14} color="#0284c7" />
                  <Text className="ml-1 text-[11px] font-bold text-sky-500">
                    Llamar
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}
