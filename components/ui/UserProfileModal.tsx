import React, { useState } from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  Pressable,
} from "react-native";
import {
  User,
  LogOut,
  X,
  Mail,
  Building2,
  Moon,
  Sun,
  Server,
  AlertTriangle,
} from "lucide-react-native";
import { useRouter } from "expo-router";
import { useAuth } from "../../context/AuthContext";
import { useAppTheme } from "../../context/ThemeContext";

interface UserProfileModalProps {
  visible: boolean;
  onClose: () => void;
}

export function UserProfileModal({ visible, onClose }: UserProfileModalProps) {
  const { user, logout } = useAuth();
  const { colors, isDark, toggleTheme } = useAppTheme();
  const router = useRouter();
  const [confirmingLogout, setConfirmingLogout] = useState(false);

  const handleConfirmLogout = async () => {
    try {
      setConfirmingLogout(false);
      onClose();
      await logout();
      router.replace("/(auth)/login");
    } catch (err) {
      console.warn("Error during logout:", err);
    }
  };

  const handleClose = () => {
    setConfirmingLogout(false);
    onClose();
  };

  const fullName = user
    ? `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.email
    : "Ejecutivo Comercial";

  const userRole = user?.roles?.[0]?.name || "Ejecutivo Comercial";
  const companyName = user?.company?.name || "VestApp Inmobiliario";

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <Pressable
        onPress={handleClose}
        style={{ backgroundColor: "rgba(0, 0, 0, 0.65)" }}
        className="flex-1 justify-center items-center px-4"
      >
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={{
            backgroundColor: colors.card,
            borderColor: colors.border,
          }}
          className="w-full max-w-sm rounded-3xl border p-5 shadow-2xl"
        >
          {/* Header with Close */}
          <View className="flex-row items-center justify-between pb-3 border-b border-slate-700/20">
            <Text
              style={{ color: colors.textPrimary }}
              className="text-base font-bold"
            >
              Perfil de Usuario
            </Text>
            <TouchableOpacity
              onPress={handleClose}
              style={{ backgroundColor: colors.cardSecondary }}
              className="p-1.5 rounded-full active:opacity-70"
            >
              <X size={16} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* User Avatar & Info */}
          <View className="items-center my-3.5">
            <View
              style={{
                backgroundColor: isDark ? "#1e293b" : "#e0f2fe",
                borderColor: isDark ? "#38bdf8" : "#0284c7",
              }}
              className="h-16 w-16 rounded-full border-2 items-center justify-center mb-2 shadow-sm"
            >
              <User size={32} color={isDark ? "#38bdf8" : "#0284c7"} />
            </View>
            <Text
              style={{ color: colors.textPrimary }}
              className="text-base font-bold text-center"
            >
              {fullName}
            </Text>
            <View
              style={{
                backgroundColor: isDark
                  ? "rgba(124, 58, 237, 0.2)"
                  : "rgba(243, 232, 255, 0.9)",
                borderColor: isDark ? "#7c3aed" : "#c084fc",
              }}
              className="mt-1 rounded-full border px-2.5 py-0.5"
            >
              <Text
                style={{ color: isDark ? "#d8b4fe" : "#7c3aed" }}
                className="text-[10px] font-bold"
              >
                {userRole}
              </Text>
            </View>
          </View>

          {/* Detail Items */}
          <View
            style={{
              backgroundColor: colors.cardSecondary,
              borderColor: colors.border,
            }}
            className="rounded-2xl p-3 border space-y-2 mb-3.5"
          >
            <View className="flex-row items-center space-x-2">
              <Mail size={14} color={colors.textSecondary} />
              <Text
                style={{ color: colors.textSecondary }}
                className="text-xs flex-1 min-w-0"
                numberOfLines={1}
              >
                {user?.email || "correo@vestapp.cl"}
              </Text>
            </View>

            <View className="flex-row items-center space-x-2">
              <Building2 size={14} color={colors.textSecondary} />
              <Text
                style={{ color: colors.textSecondary }}
                className="text-xs flex-1 min-w-0"
                numberOfLines={1}
              >
                {companyName}
              </Text>
            </View>

            <View className="flex-row items-center space-x-2">
              <Server size={14} color="#10b981" />
              <Text
                className="text-[11px] text-emerald-500 font-medium flex-1 min-w-0"
                numberOfLines={1}
              >
                Servidor: Conectado
              </Text>
            </View>
          </View>

          {/* Quick Settings: Theme */}
          <TouchableOpacity
            onPress={toggleTheme}
            style={{
              backgroundColor: colors.cardSecondary,
              borderColor: colors.border,
            }}
            className="flex-row items-center justify-between rounded-xl p-3 border mb-3 active:opacity-75"
          >
            <View className="flex-row items-center space-x-2">
              {isDark ? (
                <Moon size={16} color="#38bdf8" />
              ) : (
                <Sun size={16} color="#eab308" />
              )}
              <Text
                style={{ color: colors.textPrimary }}
                className="text-xs font-semibold"
              >
                Modo {isDark ? "Oscuro" : "Claro"}
              </Text>
            </View>
            <Text
              style={{ color: colors.textSecondary }}
              className="text-xs font-medium"
            >
              Cambiar
            </Text>
          </TouchableOpacity>

          {/* Logout Section with Inline Confirmation */}
          {confirmingLogout ? (
            <View
              style={{
                backgroundColor: isDark
                  ? "rgba(225, 29, 72, 0.15)"
                  : "rgba(254, 226, 226, 0.9)",
                borderColor: isDark ? "#e11d48" : "#fca5a5",
              }}
              className="rounded-2xl border p-3"
            >
              <View className="flex-row items-center space-x-1.5 mb-2">
                <AlertTriangle size={15} color="#e11d48" />
                <Text className="text-xs font-bold text-rose-500">
                  ¿Seguro que deseas salir?
                </Text>
              </View>
              <View className="flex-row items-center space-x-2">
                <TouchableOpacity
                  onPress={() => setConfirmingLogout(false)}
                  style={{
                    backgroundColor: colors.cardSecondary,
                    borderColor: colors.border,
                  }}
                  className="flex-1 py-2 rounded-xl border items-center active:opacity-75"
                >
                  <Text
                    style={{ color: colors.textPrimary }}
                    className="text-xs font-semibold"
                  >
                    Cancelar
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleConfirmLogout}
                  style={{ backgroundColor: "#e11d48" }}
                  className="flex-1 py-2 rounded-xl items-center active:opacity-75 shadow-sm"
                >
                  <Text className="text-xs font-bold text-white">
                    Sí, Salir
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <TouchableOpacity
              onPress={() => setConfirmingLogout(true)}
              style={{
                backgroundColor: isDark
                  ? "rgba(225, 29, 72, 0.12)"
                  : "rgba(254, 226, 226, 0.8)",
                borderColor: isDark ? "#e11d48" : "#fca5a5",
              }}
              className="flex-row items-center justify-center rounded-xl p-3 border active:opacity-75"
            >
              <LogOut size={16} color="#e11d48" />
              <Text className="ml-2 text-xs font-bold text-rose-500">
                Cerrar Sesión
              </Text>
            </TouchableOpacity>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}
