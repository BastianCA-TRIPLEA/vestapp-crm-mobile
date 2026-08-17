import React from "react";
import { Tabs } from "expo-router";
import { Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  LayoutDashboard,
  MessageSquare,
  Users,
  TrendingUp,
} from "lucide-react-native";
import { useAppTheme } from "../../context/ThemeContext";

export default function TabLayout() {
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();

  const isIos = Platform.OS === "ios";
  const bottomInset = insets.bottom;
  const tabBarHeight = isIos
    ? 84
    : 58 + (bottomInset > 0 ? bottomInset : 8);
  const paddingBottom = bottomInset > 0 ? bottomInset : isIos ? 24 : 8;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: isDark ? "#38bdf8" : "#7c3aed",
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.tabBarBg,
          borderTopColor: colors.tabBarBorder,
          borderTopWidth: 1,
          height: tabBarHeight,
          paddingBottom: paddingBottom,
          paddingTop: 6,
          elevation: 8,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: isDark ? 0.25 : 0.06,
          shadowRadius: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
          marginTop: 2,
        },
        sceneStyle: {
          backgroundColor: colors.background,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Dashboard",
          tabBarIcon: ({ color, size, focused }) => (
            <View
              className={`items-center justify-center ${
                focused ? "scale-105" : ""
              }`}
            >
              <LayoutDashboard
                size={size ?? 22}
                color={color}
                strokeWidth={focused ? 2.5 : 2}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="chats/index"
        options={{
          title: "Chats",
          tabBarIcon: ({ color, size, focused }) => (
            <View
              className={`items-center justify-center ${
                focused ? "scale-105" : ""
              }`}
            >
              <MessageSquare
                size={size ?? 22}
                color={color}
                strokeWidth={focused ? 2.5 : 2}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="contactos/index"
        options={{
          title: "Contactos",
          tabBarIcon: ({ color, size, focused }) => (
            <View
              className={`items-center justify-center ${
                focused ? "scale-105" : ""
              }`}
            >
              <Users
                size={size ?? 22}
                color={color}
                strokeWidth={focused ? 2.5 : 2}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="metricas/index"
        options={{
          title: "Métricas",
          tabBarIcon: ({ color, size, focused }) => (
            <View
              className={`items-center justify-center ${
                focused ? "scale-105" : ""
              }`}
            >
              <TrendingUp
                size={size ?? 22}
                color={color}
                strokeWidth={focused ? 2.5 : 2}
              />
            </View>
          ),
        }}
      />
    </Tabs>
  );
}
