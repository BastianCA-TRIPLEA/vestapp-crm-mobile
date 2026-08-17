import React from "react";
import { TouchableOpacity, View } from "react-native";
import { Sun, Moon } from "lucide-react-native";
import { useAppTheme } from "../../context/ThemeContext";

export function ThemeToggle({ size = 18 }: { size?: number }) {
  const { isDark, toggleTheme, colors } = useAppTheme();

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={toggleTheme}
      style={{
        backgroundColor: colors.cardSecondary,
        borderColor: colors.borderSubtle,
      }}
      className="h-9 w-9 rounded-xl border items-center justify-center shadow-sm"
    >
      {isDark ? (
        <Sun size={size} color="#f59e0b" />
      ) : (
        <Moon size={size} color="#7c3aed" />
      )}
    </TouchableOpacity>
  );
}
