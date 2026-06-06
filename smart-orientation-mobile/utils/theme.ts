import { Platform } from "react-native";
import { Theme } from "../types";

export const makeTheme = (dark: boolean): Theme => ({
  dark,
  bg: dark ? "#020617" : "#f6f8fc",
  surface: dark ? "#0f172a" : "#ffffff",
  surfaceSoft: dark ? "#111c31" : "#eef4ff",
  surfaceAlt: dark ? "#1a2440" : "#f1f5f9",
  text: dark ? "#f8fafc" : "#0f172a",
  muted: dark ? "#94a3b8" : "#64748b",
  border: dark ? "#1e293b" : "#e2e8f0",
  primary: "#2563eb",
  primarySoft: dark ? "#172554" : "#dbeafe",
  primaryDark: "#1d4ed8",
  secondary: "#8b5cf6",
  success: "#10b981",
  warning: "#f59e0b",
  danger: "#ef4444",
});

export const shadowStyle = (theme: Theme) => ({
  shadowColor: theme.dark ? "#000" : "#0f172a",
  shadowOpacity: theme.dark ? 0.4 : 0.08,
  shadowRadius: 18,
  shadowOffset: { width: 0, height: 8 },
  elevation: Platform.OS === "android" ? (theme.dark ? 8 : 4) : 5,
});
