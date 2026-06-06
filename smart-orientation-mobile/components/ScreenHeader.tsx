import { View, Text, Pressable, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Theme, Profile } from "../types";
import { styles } from "../utils/styles";

interface ScreenHeaderProps {
  theme: Theme;
  title: string;
  profile: Profile | null;
  onLogout: () => void;
  unreadCount: number;
}

export default function ScreenHeader({ theme, title, profile, onLogout, unreadCount }: ScreenHeaderProps) {
  return (
    <View style={styles.header}>
      <View style={{ flex: 1 }}>
        <Image
          source={require("../assets/logo-oria.png")}
          style={{ width: 100, height: 40, marginBottom: 8 }}
          resizeMode="contain"
        />
        <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
        <Text style={[styles.subtitle, { color: theme.muted }]}>
          {profile?.name ? `Bonjour ${profile.name}` : "Connecté"}
        </Text>
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        {unreadCount > 0 && (
          <View style={[styles.badgeSmall, { backgroundColor: theme.danger }]}>
            <Text style={styles.badgeSmallText}>{unreadCount > 9 ? "9+" : unreadCount}</Text>
          </View>
        )}
        <Pressable
          onPress={onLogout}
          style={({ pressed }) => [
            styles.iconButton,
            { backgroundColor: theme.surface, borderColor: theme.border, opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Ionicons name="log-out-outline" size={20} color={theme.text} />
        </Pressable>
      </View>
    </View>
  );
}
