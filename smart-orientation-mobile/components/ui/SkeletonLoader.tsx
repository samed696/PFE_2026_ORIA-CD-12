import { View } from "react-native";
import { Theme } from "../../types";
import { styles } from "../../utils/styles";

interface SkeletonLoaderProps {
  theme: Theme;
  compact?: boolean;
}

export default function SkeletonLoader({ theme, compact }: SkeletonLoaderProps) {
  return (
    <View
      style={[
        styles.skeletonCard,
        compact && styles.skeletonCompact,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}
    >
      <View
        style={[
          styles.skeletonLine,
          { backgroundColor: theme.surfaceSoft, width: "45%" },
        ]}
      />
      <View
        style={[
          styles.skeletonLine,
          { backgroundColor: theme.surfaceSoft, width: "86%" },
        ]}
      />
      <View
        style={[
          styles.skeletonLine,
          { backgroundColor: theme.surfaceSoft, width: "68%" },
        ]}
      />
      <View
        style={[
          styles.skeletonLine,
          { backgroundColor: theme.surfaceSoft, width: "32%" },
        ]}
      />
    </View>
  );
}
