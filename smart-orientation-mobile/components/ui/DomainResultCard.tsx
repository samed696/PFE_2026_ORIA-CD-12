import { View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Theme, DomainScore } from "../../types";
import { ACCENTS } from "../../utils/constants";
import { styles } from "../../utils/styles";
import ProgressBar from "./ProgressBar";

interface DomainResultCardProps {
  theme: Theme;
  item: DomainScore;
  percent: number;
  index: number;
}

export default function DomainResultCard({ theme, item, percent, index }: DomainResultCardProps) {
  const color = ACCENTS[index % ACCENTS.length];
  return (
    <View
      style={[
        styles.domainResult,
        { backgroundColor: theme.surfaceSoft, borderColor: theme.border },
      ]}
    >
      <View style={styles.rowBetween}>
        <View style={styles.inline}>
          <View style={[styles.resultIcon, { backgroundColor: color }]}>
            <Ionicons name="ribbon-outline" size={18} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>{item.domain}</Text>
            <Text style={[styles.mutedText, { color: theme.muted }]}>
              Compatibilité {percent}%
            </Text>
          </View>
        </View>
        {index === 0 && (
          <View style={[styles.topBadge, { backgroundColor: color }]}>
            <Ionicons name="star" size={12} color="#fff" />
            <Text style={styles.topBadgeText}>Top</Text>
          </View>
        )}
      </View>
      <ProgressBar theme={theme} value={percent} color={color} />
    </View>
  );
}
