import React, { createContext, useContext, useState, useEffect } from "react";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useColorScheme as useNativeWindColorScheme } from "nativewind";

export type ThemeMode = "dark" | "light";

export interface ThemeColors {
  background: string;
  card: string;
  cardSecondary: string;
  border: string;
  borderSubtle: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  inputBg: string;
  accentPurple: string;
  accentCyan: string;
  accentMagenta: string;
  accentGreen: string;
  accentAmber: string;
  accentRose: string;
  tabBarBg: string;
  tabBarBorder: string;
  isDark: boolean;
}

export const DARK_THEME: ThemeColors = {
  background: "#020617", // Slate 950
  card: "#0f172a", // Slate 900
  cardSecondary: "#1e293b", // Slate 800
  border: "#1e293b",
  borderSubtle: "rgba(124, 58, 237, 0.25)",
  textPrimary: "#f8fafc",
  textSecondary: "#94a3b8",
  textMuted: "#64748b",
  inputBg: "#0f172a",
  accentPurple: "#7c3aed",
  accentCyan: "#06b6d4",
  accentMagenta: "#a917ee",
  accentGreen: "#10b981",
  accentAmber: "#f59e0b",
  accentRose: "#f43f5e",
  tabBarBg: "#0f172a",
  tabBarBorder: "#1e293b",
  isDark: true,
};

export const LIGHT_THEME: ThemeColors = {
  background: "#f8fafc", // Slate 50
  card: "#ffffff",
  cardSecondary: "#f1f5f9", // Slate 100
  border: "#e2e8f0",
  borderSubtle: "rgba(124, 58, 237, 0.15)",
  textPrimary: "#0f172a",
  textSecondary: "#475569",
  textMuted: "#94a3b8",
  inputBg: "#f1f5f9",
  accentPurple: "#7c3aed",
  accentCyan: "#0284c7",
  accentMagenta: "#9333ea",
  accentGreen: "#059669",
  accentAmber: "#d97706",
  accentRose: "#e11d48",
  tabBarBg: "#ffffff",
  tabBarBorder: "#e2e8f0",
  isDark: false,
};

interface ThemeContextType {
  theme: ThemeMode;
  isDark: boolean;
  colors: ThemeColors;
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_STORAGE_KEY = "@vestapp_theme_mode";

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [theme, setThemeState] = useState<ThemeMode>("dark");
  const { colorScheme, setColorScheme } = useNativeWindColorScheme();

  useEffect(() => {
    async function loadTheme() {
      try {
        const savedTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (savedTheme === "light" || savedTheme === "dark") {
          setThemeState(savedTheme);
          if (setColorScheme) setColorScheme(savedTheme);
        }
      } catch (err) {
        console.warn("Error loading theme:", err);
      }
    }
    loadTheme();
  }, [setColorScheme]);

  const setTheme = async (newTheme: ThemeMode) => {
    setThemeState(newTheme);
    if (setColorScheme) setColorScheme(newTheme);
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, newTheme);
    } catch (err) {
      console.warn("Error saving theme:", err);
    }
  };

  const toggleTheme = () => {
    const nextTheme: ThemeMode = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
  };

  const colors = theme === "dark" ? DARK_THEME : LIGHT_THEME;

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark: theme === "dark",
        colors,
        toggleTheme,
        setTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useAppTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useAppTheme must be used within a ThemeProvider");
  }
  return context;
};
