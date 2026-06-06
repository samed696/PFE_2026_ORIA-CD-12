import { Pressable, Text, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Theme } from "../../types";
import { styles } from "../../utils/styles";

interface ActionButtonProps {
  theme: Theme;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  gradient?: boolean;
}

export default function ActionButton({
  theme,
  label,
  onPress,
  disabled,
  icon,
  gradient,
}: ActionButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: gradient ? theme.primaryDark : theme.primary,
          opacity: disabled ? 0.5 : pressed ? 0.88 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
      ]}
    >
      {icon && <Ionicons name={icon} size={18} color="#fff" />}
      <Text style={styles.buttonText}>{label}</Text>
      {disabled && <ActivityIndicator size="small" color="#fff" style={{ marginLeft: 6 }} />}
    </Pressable>
  );
}
