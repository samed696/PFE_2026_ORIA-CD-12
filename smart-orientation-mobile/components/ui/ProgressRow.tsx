import { View, Text } from "react-native";
import { Theme } from "../../types";
import { styles } from "../../utils/styles";
import ProgressBar from "./ProgressBar";

interface ProgressRowProps {
  theme: Theme;
  label: string;
  value: number;
  color: string;
  meta?: string;
}

export default function ProgressRow({ theme, label, value, color, meta }: ProgressRowProps) {
  return (
    <View style={styles.progressRow}>
      <View style={styles.rowBetween}>
        <Text style={[styles.cardTitle, { color: theme.text, flex: 1 }]} numberOfLines={1}>
          {label}
        </Text>
        <Text style={[styles.mutedText, { color: theme.muted }]}>{meta ?? `${value}%`}</Text>
      </View>
      <ProgressBar theme={theme} value={value} color={color} />
    </View>
  );
}
