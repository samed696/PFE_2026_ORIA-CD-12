import { View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Theme } from "../../types";
import { shadowStyle } from "../../utils/theme";
import { styles } from "../../utils/styles";

interface MetricCardProps {
  theme: Theme;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  color: string;
}

export default function MetricCard({ theme, icon, label, value, color }: MetricCardProps) {
  return (
    <View
      style={[
        styles.metricCard,
        shadowStyle(theme),
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}
    >
      <View style={[styles.metricIcon, { backgroundColor: theme.primarySoft }]}>
        <Ionicons name={icon} size={18} color={color} />
      </View>
      <Text style={[styles.metricValue, { color: theme.text }]}>{String(value)}</Text>
      <Text style={[styles.mutedText, { color: theme.muted, fontSize: 11 }]}>{label}</Text>
    </View>
  );
}
