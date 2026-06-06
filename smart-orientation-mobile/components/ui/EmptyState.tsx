import { View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Theme } from "../../types";
import { styles } from "../../utils/styles";

interface EmptyStateProps {
  theme: Theme;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  text: string;
  compact?: boolean;
}

export default function EmptyState({ theme, icon, title, text, compact }: EmptyStateProps) {
  return (
    <View
      style={[
        styles.emptyState,
        compact && styles.emptyStateCompact,
        { backgroundColor: theme.surfaceSoft },
      ]}
    >
      <Ionicons name={icon} size={compact ? 24 : 32} color={theme.primary} />
      <Text style={[styles.cardTitle, { color: theme.text }]}>{title}</Text>
      <Text
        style={[
          styles.mutedText,
          { color: theme.muted, textAlign: "center" },
        ]}
      >
        {text}
      </Text>
    </View>
  );
}
