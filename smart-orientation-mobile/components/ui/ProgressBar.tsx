import { View } from "react-native";
import { Theme } from "../../types";
import { styles } from "../../utils/styles";

interface ProgressBarProps {
  theme: Theme;
  value: number;
  color: string;
}

export default function ProgressBar({ theme, value, color }: ProgressBarProps) {
  return (
    <View style={[styles.progressTrack, { backgroundColor: theme.dark ? "#1e293b" : "#e2e8f0" }]}>
      <View
        style={[
          styles.progressFill,
          { width: `${Math.max(2, Math.min(100, value))}%`, backgroundColor: color },
        ]}
      />
    </View>
  );
}
