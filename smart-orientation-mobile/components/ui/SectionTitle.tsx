import { View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Theme } from "../../types";
import { styles } from "../../utils/styles";

interface SectionTitleProps {
  theme: Theme;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  right?: string;
}

export default function SectionTitle({ theme, icon, title, right }: SectionTitleProps) {
  return (
    <View style={styles.sectionTitle}>
      <View style={styles.inline}>
        <View style={[styles.sectionIcon, { backgroundColor: theme.primarySoft }]}>
          <Ionicons name={icon} size={18} color={theme.primary} />
        </View>
        <Text style={[styles.heading, { color: theme.text }]}>{title}</Text>
      </View>
      {right && (
        <View style={[styles.sectionBadge, { backgroundColor: theme.primarySoft }]}>
          <Text style={[styles.badgeText, { color: theme.primary }]}>{right}</Text>
        </View>
      )}
    </View>
  );
}
