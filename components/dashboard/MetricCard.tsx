import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { LucideIcon } from "lucide-react-native";
import { useAppTheme } from "../../context/ThemeContext";

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: {
    value: string;
    isPositive: boolean;
  };
  icon: LucideIcon;
  accentColor?: "sky" | "emerald" | "amber" | "violet" | "rose";
  onPress?: () => void;
}

export function MetricCard({
  title,
  value,
  subtitle,
  trend,
  icon: Icon,
  accentColor = "sky",
  onPress,
}: MetricCardProps) {
  const { colors, isDark } = useAppTheme();

  const colorMap = {
    sky: {
      border: isDark ? "rgba(2, 132, 199, 0.3)" : "rgba(2, 132, 199, 0.2)",
      iconBg: isDark ? "rgba(2, 132, 199, 0.2)" : "rgba(224, 242, 254, 0.9)",
      iconColor: isDark ? "#38bdf8" : "#0284c7",
    },
    emerald: {
      border: isDark ? "rgba(16, 185, 129, 0.3)" : "rgba(16, 185, 129, 0.2)",
      iconBg: isDark ? "rgba(16, 185, 129, 0.2)" : "rgba(209, 250, 229, 0.9)",
      iconColor: isDark ? "#34d399" : "#059669",
    },
    amber: {
      border: isDark ? "rgba(245, 158, 11, 0.3)" : "rgba(245, 158, 11, 0.2)",
      iconBg: isDark ? "rgba(245, 158, 11, 0.2)" : "rgba(254, 243, 199, 0.9)",
      iconColor: isDark ? "#fbbf24" : "#d97706",
    },
    violet: {
      border: isDark ? "rgba(124, 58, 237, 0.3)" : "rgba(124, 58, 237, 0.2)",
      iconBg: isDark ? "rgba(124, 58, 237, 0.2)" : "rgba(243, 232, 255, 0.9)",
      iconColor: isDark ? "#c084fc" : "#7c3aed",
    },
    rose: {
      border: isDark ? "rgba(244, 63, 94, 0.3)" : "rgba(244, 63, 94, 0.2)",
      iconBg: isDark ? "rgba(244, 63, 94, 0.2)" : "rgba(255, 228, 230, 0.9)",
      iconColor: isDark ? "#fb7185" : "#e11d48",
    },
  };

  const scheme = colorMap[accentColor];

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      disabled={!onPress}
      style={{
        backgroundColor: colors.card,
        borderColor: scheme.border,
      }}
      className="flex-1 rounded-2xl border p-3.5 shadow-sm"
    >
      <View className="flex-row items-center justify-between">
        <Text
          style={{ color: colors.textSecondary }}
          className="text-[11px] font-bold uppercase tracking-wider flex-1 mr-1.5"
          numberOfLines={1}
        >
          {title}
        </Text>
        <View
          style={{ backgroundColor: scheme.iconBg }}
          className="h-7 w-7 rounded-lg items-center justify-center"
        >
          <Icon size={15} color={scheme.iconColor} />
        </View>
      </View>

      <View className="mt-2">
        <Text
          style={{ color: colors.textPrimary }}
          className="text-xl font-bold tracking-tight"
        >
          {value}
        </Text>
        {subtitle && (
          <Text
            style={{ color: colors.textSecondary }}
            className="mt-0.5 text-[11px]"
            numberOfLines={1}
          >
            {subtitle}
          </Text>
        )}
        {trend && (
          <View className="mt-1 flex-row items-center">
            <Text
              className={`text-[11px] font-semibold ${
                trend.isPositive ? "text-emerald-500" : "text-rose-500"
              }`}
              numberOfLines={1}
            >
              {trend.isPositive ? "↑ " : "• "}
              {trend.value}
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}
