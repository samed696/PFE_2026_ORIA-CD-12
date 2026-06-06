import { View, Text, ScrollView, Pressable, RefreshControl, StatusBar } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "../context/AppContext";
import type { NotificationItem } from "../types";
import { styles } from "../utils/styles";
import { formatDate, SCREENS } from "../utils/constants";
import ScreenHeader from "../components/ScreenHeader";
import Card from "../components/ui/Card";
import SectionTitle from "../components/ui/SectionTitle";
import EmptyState from "../components/ui/EmptyState";

export default function NotificationsScreen() {
  const { theme, notifications, refresh, refreshing, markNotificationRead, logout, unreadCount, profile } = useApp();

  return (
    <View style={[styles.screen, { backgroundColor: theme.bg }]}>
      <StatusBar barStyle={theme.dark ? "light-content" : "dark-content"} />
      <ScrollView
        contentContainerStyle={styles.contentWithTabs}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={theme.primary} colors={[theme.primary]} />}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          theme={theme}
          title={SCREENS.find((s) => s.id === "notifications")?.label ?? "Alertes"}
          profile={profile}
          onLogout={logout}
          unreadCount={unreadCount}
        />

        <Card theme={theme}>
          <SectionTitle
            theme={theme}
            icon="notifications-outline"
            title="Notifications"
            right={unreadCount > 0 ? `${unreadCount} non lue(s)` : undefined}
          />
          {notifications.length === 0 ? (
            <EmptyState
              theme={theme}
              icon="mail-open-outline"
              title="Boîte vide"
              text="Aucune notification pour le moment."
            />
          ) : (
            <>
              {unreadCount > 0 && (
                <View style={{ flexDirection: "row", justifyContent: "flex-end" }}>
                  <Pressable onPress={refresh} style={[styles.linkButton, { borderColor: theme.primary }]}>
                    <Ionicons name="refresh" size={14} color={theme.primary} />
                    <Text style={[styles.linkButtonText, { color: theme.primary }]}>Actualiser</Text>
                  </Pressable>
                </View>
              )}
              {notifications.map((item: NotificationItem) => {
                const unread = !item.readAt;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => markNotificationRead(item.id)}
                    style={({ pressed }) => [
                      styles.notificationCard,
                      {
                        opacity: pressed ? 0.8 : 1,
                        backgroundColor: unread ? theme.primarySoft : theme.surfaceSoft,
                        borderColor: unread ? theme.primary : theme.border,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.notificationIcon,
                        {
                          backgroundColor: unread ? theme.primary : theme.surface,
                          borderColor: unread ? theme.primary : theme.border,
                        },
                      ]}
                    >
                      <Ionicons
                        name={unread ? "mail-unread-outline" : "mail-open-outline"}
                        size={18}
                        color={unread ? "#fff" : theme.muted}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={styles.rowBetween}>
                        <Text style={[styles.cardTitle, { color: theme.text, flex: 1 }]}>{item.title}</Text>
                        {item.createdAt && (
                          <Text style={[styles.mutedText, { color: theme.muted, fontSize: 11 }]}>{formatDate(item.createdAt)}</Text>
                        )}
                      </View>
                      <Text style={[styles.mutedText, { color: theme.muted, marginTop: 2 }]}>{item.message}</Text>
                    </View>
                    {unread && <View style={[styles.unreadDot, { backgroundColor: theme.primary }]} />}
                  </Pressable>
                );
              })}
            </>
          )}
        </Card>
      </ScrollView>
    </View>
  );
}
