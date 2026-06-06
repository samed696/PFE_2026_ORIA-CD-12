import { View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Theme, ChatMessage } from "../../types";
import { styles } from "../../utils/styles";
import MarkdownText from "./MarkdownText";

interface ChatBubbleProps {
  theme: Theme;
  message: ChatMessage;
}

export default function ChatBubble({ theme, message }: ChatBubbleProps) {
  const user = message.role === "user";
  return (
    <View style={[styles.messageRow, user && styles.messageRowUser]}>
      {!user && (
        <View style={[styles.avatar, { backgroundColor: theme.primary }]}>
          <Ionicons name="sparkles" size={14} color="#fff" />
        </View>
      )}
      <View
        style={[
          styles.bubble,
          user ? styles.userBubble : styles.assistantBubble,
          { backgroundColor: user ? theme.primary : theme.surfaceSoft },
        ]}
      >
        {user && (
          <Text style={[styles.bubbleMeta, { color: "rgba(255,255,255,0.7)" }]}>Toi</Text>
        )}
        <MarkdownText
          text={message.content}
          color={user ? "#fff" : theme.text}
          mutedColor={user ? "#dbeafe" : theme.muted}
        />
        <Text
          style={[
            styles.bubbleTime,
            { color: user ? "rgba(255,255,255,0.6)" : theme.muted },
          ]}
        >
          {new Date(Number(message.id.split("-")[0]) || Date.now()).toLocaleTimeString("fr-FR", {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </Text>
      </View>
    </View>
  );
}
