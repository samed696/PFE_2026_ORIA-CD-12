import { Dimensions } from "react-native";
import { Screen } from "../types";

export const { width: SCREEN_WIDTH } = Dimensions.get("window");
export const IS_SMALL = SCREEN_WIDTH < 370;

export const BAC_TYPES = ["MATH", "SVT", "INFO", "ECO", "TECH", "LETTRES", "SPORT"];

export interface ScreenConfig {
  id: Screen;
  label: string;
  icon: "grid-outline" | "options-outline" | "chatbubble-ellipses-outline" | "map-outline" | "notifications-outline";
  iconActive: "grid" | "options" | "chatbubble-ellipses" | "map" | "notifications";
}

export const SCREENS: ScreenConfig[] = [
  { id: "dashboard", label: "Accueil", icon: "grid-outline", iconActive: "grid" },
  { id: "test", label: "Test", icon: "options-outline", iconActive: "options" },
  { id: "chatbot", label: "Chat", icon: "chatbubble-ellipses-outline", iconActive: "chatbubble-ellipses" },
  { id: "roadmaps", label: "Roadmap", icon: "map-outline", iconActive: "map" },
  { id: "notifications", label: "Alertes", icon: "notifications-outline", iconActive: "notifications" },
];

export const ACCENTS = ["#2563eb", "#10b981", "#f59e0b", "#8b5cf6", "#06b6d4", "#ef4444", "#ec4899", "#14b8a6"];

export const parseNumber = (value: string): number => {
  const normalized = Number(value.replace(",", "."));
  return Number.isFinite(normalized) ? normalized : 0;
};

export const formatDate = (dateStr?: string): string => {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
};
