import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Theme } from "../../types";
import { styles } from "../../utils/styles";

interface TypingIndicatorProps {
  theme: Theme;
}

export default function TypingIndicator({ theme }: TypingIndicatorProps) {
  return (
    <View style={styles.typingRow}>
      <View style={[styles.avatar, { backgroundColor: theme.primary }]}>
        <Ionicons name="sparkles" size={14} color="#fff" />
      </View>
      <View style={[styles.typingBubble, { backgroundColor: theme.surfaceSoft }]}>
        {[0, 1, 2].map((item) => (
          <View
            key={item}
            style={[
              styles.typingDot,
              {
                backgroundColor: theme.primary,
                opacity: 0.4 + item * 0.2,
              },
            ]}
          />
        ))}
      </View>
    </View>
  );
}
