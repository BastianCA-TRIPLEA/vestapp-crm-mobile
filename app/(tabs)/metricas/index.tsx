import React from "react";
import {
  View,
  Text,
  ScrollView,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  TrendingUp,
  Bot,
  CheckCircle2,
  Users,
  Target,
  Clock,
  ThumbsUp,
  MessageCircle,
  Headphones,
  ArrowUpRight,
  Sparkles,
  LogOut,
  User,
} from "lucide-react-native";
import { ThemeToggle } from "../../../components/ui/ThemeToggle";
import { UserProfileModal } from "../../../components/ui/UserProfileModal";
import { useAppTheme } from "../../../context/ThemeContext";
import { useAuth } from "../../../context/AuthContext";
import { useRouter } from "expo-router";
import { TouchableOpacity, Alert } from "react-native";

interface FunnelStep {
  id: string;
  stepNumber: number;
  label: string;
  count: string;
  percentage: string;
  percentageNum: number;
  barColor: string;
}

const FUNNEL_STEPS: FunnelStep[] = [
  {
    id: "step-1",
    stepNumber: 1,
    label: "Total Mensajes Entrantes",
    count: "1.450",
    percentage: "100%",
    percentageNum: 100,
    barColor: "#0284c7",
  },
  {
    id: "step-2",
    stepNumber: 2,
    label: "Leads Calificados (Presupuesto)",
    count: "412",
    percentage: "28.4%",
    percentageNum: 28.4,
    barColor: "#7c3aed",
  },
  {
    id: "step-3",
    stepNumber: 3,
    label: "Handoff Ejecutivo & Visitas",
    count: "142",
    percentage: "9.8%",
    percentageNum: 9.8,
    barColor: "#6366f1",
  },
  {
    id: "step-4",
    stepNumber: 4,
    label: "Reservas / Cierres Comerciales",
    count: "38",
    percentage: "2.6%",
    percentageNum: 2.6,
    barColor: "#10b981",
  },
];

export default function MetricasScreen() {
  const { colors, isDark } = useAppTheme();
  const { user, logout } = useAuth();
  const router = useRouter();
  const [profileModalVisible, setProfileModalVisible] = React.useState(false);

  const handleLogout = () => {
    Alert.alert(
      "Cerrar Sesión",
      "¿Estás seguro de que deseas salir de tu cuenta en VestApp CRM?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Cerrar Sesión",
          style: "destructive",
          onPress: async () => {
            await logout();
            router.replace("/(auth)/login");
          },
        },
      ]
    );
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

      <UserProfileModal
        visible={profileModalVisible}
        onClose={() => setProfileModalVisible(false)}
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
              Rendimiento & IA
            </Text>
            <Text
              style={{ color: colors.textSecondary }}
              className="text-[11px] mt-0.5"
            >
              Métricas de conversión y automatización
            </Text>
          </View>

          <View className="flex-row items-center space-x-1.5">
            <ThemeToggle size={16} />
            <TouchableOpacity
              onPress={() => setProfileModalVisible(true)}
              style={{
                backgroundColor: isDark ? "#1e293b" : "#e0f2fe",
                borderColor: isDark ? "#38bdf8" : "#0284c7",
              }}
              className="h-7 w-7 rounded-full border items-center justify-center shadow-sm"
            >
              <User size={14} color={isDark ? "#38bdf8" : "#0284c7"} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 36,
        }}
      >
        {/* Real-time Efficiency Header */}
        <View
          style={{
            backgroundColor: colors.card,
            borderColor: colors.borderSubtle,
          }}
          className="mb-5 rounded-2xl border p-4 shadow-sm"
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center space-x-2 flex-1 mr-2 min-w-0">
              <View
                style={{ backgroundColor: "rgba(124, 58, 237, 0.15)" }}
                className="rounded-xl p-2 items-center justify-center flex-shrink-0"
              >
                <TrendingUp size={18} color="#7c3aed" />
              </View>
              <View className="flex-1 min-w-0">
                <Text
                  style={{ color: colors.textPrimary }}
                  className="text-xs font-bold"
                  numberOfLines={1}
                >
                  Eficiencia Omnicanal
                </Text>
                <Text
                  style={{ color: colors.textSecondary }}
                  className="text-[10px]"
                  numberOfLines={1}
                >
                  Embudo de atención y ventas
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
              className="rounded-lg px-2 py-0.5 border flex-row items-center flex-shrink-0"
            >
              <ArrowUpRight size={12} color="#10b981" />
              <Text
                style={{ color: isDark ? "#6ee7b7" : "#047857" }}
                className="text-[10px] font-bold ml-0.5"
              >
                +24% Mes
              </Text>
            </View>
          </View>
        </View>

        {/* Funnel Section */}
        <Text
          style={{ color: colors.textMuted }}
          className="mb-2 text-[10px] font-bold uppercase tracking-wider"
        >
          Embudo de Conversión de Leads
        </Text>

        <View
          style={{
            backgroundColor: colors.card,
            borderColor: colors.border,
          }}
          className="mb-4 rounded-2xl border p-3 shadow-sm"
        >
          <View className="space-y-3">
            {FUNNEL_STEPS.map((step) => (
              <View key={step.id} className="mb-1.5">
                <View className="flex-row items-center justify-between mb-1">
                  <View className="flex-row items-center space-x-1.5 flex-1 mr-1.5 min-w-0">
                    <View
                      style={{ backgroundColor: colors.cardSecondary }}
                      className="h-5 w-5 rounded-full items-center justify-center flex-shrink-0"
                    >
                      <Text
                        style={{ color: colors.textSecondary }}
                        className="text-[10px] font-bold"
                      >
                        {step.stepNumber}
                      </Text>
                    </View>
                    <Text
                      style={{ color: colors.textPrimary }}
                      className="text-[11px] font-semibold flex-1 min-w-0"
                      numberOfLines={1}
                    >
                      {step.label}
                    </Text>
                  </View>

                  <View className="flex-row items-center space-x-1.5 flex-shrink-0">
                    <Text
                      style={{ color: colors.textPrimary }}
                      className="text-[11px] font-bold"
                    >
                      {step.count}
                    </Text>
                    <View
                      style={{
                        backgroundColor: isDark
                          ? "rgba(124, 58, 237, 0.2)"
                          : "rgba(243, 232, 255, 0.9)",
                        borderColor: isDark ? "#7c3aed" : "#c084fc",
                      }}
                      className="rounded px-1.5 py-0.5 border"
                    >
                      <Text
                        style={{ color: isDark ? "#d8b4fe" : "#7c3aed" }}
                        className="text-[9px] font-bold"
                      >
                        {step.percentage}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Progress bar container */}
                <View
                  style={{ backgroundColor: colors.cardSecondary }}
                  className="h-1.5 w-full rounded-full overflow-hidden"
                >
                  <View
                    style={{
                      width: `${step.percentageNum}%`,
                      backgroundColor: step.barColor,
                    }}
                    className="h-full rounded-full"
                  />
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Operational IA Metrics */}
        <Text
          style={{ color: colors.textMuted }}
          className="mb-2 text-[10px] font-bold uppercase tracking-wider"
        >
          Desempeño Operativo del Bot
        </Text>

        <View className="space-y-2">
          <View
            style={{
              backgroundColor: colors.card,
              borderColor: colors.border,
            }}
            className="rounded-2xl border p-3 shadow-sm flex-row items-center justify-between mb-2"
          >
            <View className="flex-row items-center space-x-2.5 flex-1 min-w-0 mr-2">
              <View
                style={{ backgroundColor: "rgba(16, 185, 129, 0.15)" }}
                className="h-8 w-8 rounded-xl items-center justify-center flex-shrink-0"
              >
                <Bot size={16} color="#10b981" />
              </View>
              <View className="flex-1 min-w-0">
                <Text
                  style={{ color: colors.textPrimary }}
                  className="text-xs font-bold"
                  numberOfLines={1}
                >
                  Resolución Automática
                </Text>
                <Text
                  style={{ color: colors.textSecondary }}
                  className="text-[10px]"
                  numberOfLines={1}
                >
                  Interacciones resueltas por IA
                </Text>
              </View>
            </View>
            <Text className="text-sm font-bold text-emerald-500 flex-shrink-0">
              92.4%
            </Text>
          </View>

          <View
            style={{
              backgroundColor: colors.card,
              borderColor: colors.border,
            }}
            className="rounded-2xl border p-3 shadow-sm flex-row items-center justify-between mb-2"
          >
            <View className="flex-row items-center space-x-2.5 flex-1 min-w-0 mr-2">
              <View
                style={{ backgroundColor: "rgba(2, 132, 199, 0.15)" }}
                className="h-8 w-8 rounded-xl items-center justify-center flex-shrink-0"
              >
                <Clock size={16} color="#0284c7" />
              </View>
              <View className="flex-1 min-w-0">
                <Text
                  style={{ color: colors.textPrimary }}
                  className="text-xs font-bold"
                  numberOfLines={1}
                >
                  Tiempo Primer Mensaje
                </Text>
                <Text
                  style={{ color: colors.textSecondary }}
                  className="text-[10px]"
                  numberOfLines={1}
                >
                  Respuesta instantánea WA
                </Text>
              </View>
            </View>
            <Text className="text-sm font-bold text-sky-500 flex-shrink-0">
              &lt; 3 seg
            </Text>
          </View>

          <View
            style={{
              backgroundColor: colors.card,
              borderColor: colors.border,
            }}
            className="rounded-2xl border p-3 shadow-sm flex-row items-center justify-between mb-2"
          >
            <View className="flex-row items-center space-x-2.5 flex-1 min-w-0 mr-2">
              <View
                style={{ backgroundColor: "rgba(124, 58, 237, 0.15)" }}
                className="h-8 w-8 rounded-xl items-center justify-center flex-shrink-0"
              >
                <ThumbsUp size={16} color="#7c3aed" />
              </View>
              <View className="flex-1 min-w-0">
                <Text
                  style={{ color: colors.textPrimary }}
                  className="text-xs font-bold"
                  numberOfLines={1}
                >
                  Satisfacción del Lead
                </Text>
                <Text
                  style={{ color: colors.textSecondary }}
                  className="text-[10px]"
                  numberOfLines={1}
                >
                  Calificación de respuesta
                </Text>
              </View>
            </View>
            <Text className="text-sm font-bold text-purple-500 flex-shrink-0">
              4.8 / 5
            </Text>
          </View>
        </View>

        {/* User Account & Logout Section */}
        <Text
          style={{ color: colors.textMuted }}
          className="mt-4 mb-2 text-[10px] font-bold uppercase tracking-wider"
        >
          Cuenta & Sesión
        </Text>

        <View
          style={{
            backgroundColor: colors.card,
            borderColor: colors.border,
          }}
          className="rounded-2xl border p-4 shadow-sm mb-4"
        >
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center space-x-2.5 flex-1 min-w-0 mr-2">
              <View
                style={{
                  backgroundColor: isDark ? "#1e293b" : "#e0f2fe",
                  borderColor: isDark ? "#38bdf8" : "#0284c7",
                }}
                className="h-10 w-10 rounded-full border items-center justify-center flex-shrink-0"
              >
                <User
                  size={20}
                  color={isDark ? "#38bdf8" : "#0284c7"}
                />
              </View>
              <View className="flex-1 min-w-0">
                <Text
                  style={{ color: colors.textPrimary }}
                  className="text-xs font-bold"
                  numberOfLines={1}
                >
                  {user
                    ? `${user.firstName || ""} ${user.lastName || ""}`.trim() ||
                      user.email
                    : "Ejecutivo Comercial"}
                </Text>
                <Text
                  style={{ color: colors.textSecondary }}
                  className="text-[10px]"
                  numberOfLines={1}
                >
                  {user?.email || "correo@vestapp.cl"}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={() => setProfileModalVisible(true)}
              style={{
                backgroundColor: colors.cardSecondary,
                borderColor: colors.border,
              }}
              className="rounded-lg border px-2 py-1 flex-shrink-0"
            >
              <Text
                style={{ color: colors.textPrimary }}
                className="text-[10px] font-semibold"
              >
                Ver Perfil
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={handleLogout}
            style={{
              backgroundColor: isDark
                ? "rgba(225, 29, 72, 0.15)"
                : "rgba(254, 226, 226, 0.9)",
              borderColor: isDark ? "#e11d48" : "#fca5a5",
            }}
            className="flex-row items-center justify-center rounded-xl p-2.5 border active:opacity-80"
          >
            <LogOut size={15} color="#e11d48" />
            <Text className="ml-2 text-xs font-bold text-rose-500">
              Cerrar Sesión
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
