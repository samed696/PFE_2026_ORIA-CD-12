import { View, Text, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Theme } from "../../types";
import { styles } from "../../utils/styles";

interface ErrorStateProps {
  theme: Theme;
  message: string;
  onRetry?: () => void;
}

export default function ErrorState({ theme, message, onRetry }: ErrorStateProps) {
  return (
    <View
      style={[
        styles.errorState,
        {
          borderColor: theme.danger,
          backgroundColor: theme.dark ? "#3f1212" : "#fef2f2",
        },
      ]}
    >
      <Ionicons name="warning-outline" size={20} color={theme.danger} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.errorText, { color: theme.danger }]}>{message}</Text>
      </View>
      {onRetry && (
        <Pressable
          onPress={onRetry}
          style={[styles.retryButton, { backgroundColor: theme.danger }]}
        >
          <Ionicons name="refresh" size={14} color="#fff" />
          <Text style={styles.retryText}>Réessayer</Text>
        </Pressable>
      )}
    </View>
  );
}
