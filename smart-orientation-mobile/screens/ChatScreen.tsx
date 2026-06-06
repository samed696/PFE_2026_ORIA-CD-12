import { useState, useRef, useEffect } from "react";
import {
  View, Text, TextInput, ScrollView, RefreshControl,
  Pressable, StatusBar, ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ChatMessage, RoadmapCard } from "../types";
import { useApp } from "../context/AppContext";
import { chatApi } from "../services/api";
import { styles } from "../utils/styles";
import { SCREENS } from "../utils/constants";
import ScreenHeader from "../components/ScreenHeader";
import ChatBubble from "../components/ui/ChatBubble";
import TypingIndicator from "../components/ui/TypingIndicator";
import EmptyState from "../components/ui/EmptyState";
import ProgressBar from "../components/ui/ProgressBar";

export default function ChatScreen() {
  const {
    theme, profile, roadmaps, refresh, refreshing,
    logout, unreadCount, token,
  } = useApp();
  const [chatMessage, setChatMessage] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    { id: "welcome", role: "assistant", content: "Bonjour 👋 Je suis ton assistant d'orientation. Pose-moi des questions sur tes choix, tes scores ou tes roadmaps !" },
  ]);
  const [busy, setBusy] = useState(false);
  const [showRoadmapDetail, setShowRoadmapDetail] = useState<RoadmapCard | null>(null);
  const scrollRef = useRef<ScrollView>(null);
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
  }, [chatMessages, busy]);

  const askChat = async () => {
    const message = chatMessage.trim();
    if (!message) return;
    setChatMessage("");
    const userMsg: ChatMessage = { id: `${Date.now()}-u`, role: "user", content: message };
    setChatMessages((items) => [...items, userMsg]);
    setBusy(true);
    try {
      const data = await chatApi.sendMessage(token, message, {
        bacType: profile?.bacType,
        score: profile?.FG,
        name: profile?.name,
      });
      const reply = data.reply ?? data.response ?? "Je n'ai pas compris ta question. Peux-tu reformuler ?";
      setChatMessages((items) => [...items, { id: `${Date.now()}-a`, role: "assistant", content: reply }]);
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : "Service indisponible";
      setChatMessages((items) => [...items, {
        id: `${Date.now()}-err`,
        role: "assistant",
        content: `❌ Désolé, je n'ai pas pu répondre. ${errMsg}`,
      }]);
    } finally {
      setBusy(false);
    }
  };

  const handleSend = () => {
    if (chatMessage.trim() && !busy) {
      askChat();
      inputRef.current?.focus();
    }
  };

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
          title={SCREENS.find((s) => s.id === "chatbot")?.label ?? "Chat"}
          profile={profile}
          onLogout={logout}
          unreadCount={unreadCount}
        />

        <View style={[styles.chatContainer, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={[styles.chatHeader, { borderBottomColor: theme.border }]}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View style={[styles.chatAvatar, { backgroundColor: theme.primary }]}>
                <Ionicons name="sparkles" size={18} color="#fff" />
              </View>
              <View>
                <Text style={[styles.cardTitle, { color: theme.text }]}>Assistant IA</Text>
                <Text style={[styles.mutedText, { color: busy ? theme.primary : theme.success, fontSize: 11 }]}>
                  {busy ? "En train d'écrire..." : "En ligne"}
                </Text>
              </View>
            </View>
            {busy && <ActivityIndicator size="small" color={theme.primary} />}
          </View>

          <ScrollView
            ref={scrollRef}
            style={styles.chatPane}
            contentContainerStyle={styles.chatContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {chatMessages.length === 0 && (
              <EmptyState
                theme={theme}
                icon="chatbubble-ellipses-outline"
                title="Commence la conversation"
                text="Pose une question sur ton orientation"
                compact
              />
            )}
            {chatMessages.map((message: ChatMessage) => (
              <ChatBubble key={message.id} theme={theme} message={message} />
            ))}
            {busy && <TypingIndicator theme={theme} />}
          </ScrollView>

          {/* Roadmap Suggestions */}
          {roadmaps.length > 0 && !busy && (
            <View style={{ paddingHorizontal: 12, paddingVertical: 8 }}>
              <Text style={[styles.mutedText, { color: theme.muted, marginBottom: 8, fontSize: 11, fontWeight: "800", textTransform: "uppercase" }]}>
                Roadmaps disponibles
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                {roadmaps.slice(0, 5).map((item: RoadmapCard, index: number) => (
                  <Pressable
                    key={item.domain ?? item.field ?? index}
                    onPress={() => setShowRoadmapDetail(item)}
                    style={({ pressed }) => [
                      styles.chatRoadmapCard,
                      {
                        backgroundColor: theme.surfaceSoft,
                        borderColor: theme.border,
                        opacity: pressed ? 0.8 : 1,
                        transform: [{ scale: pressed ? 0.97 : 1 }],
                      },
                    ]}
                  >
                    <Text style={styles.chatRoadmapIcon}>{item.icon ?? "📚"}</Text>
                    <Text style={[styles.chatRoadmapTitle, { color: theme.text }]} numberOfLines={1}>
                      {item.field ?? item.domain}
                    </Text>
                    <Text style={[styles.chatRoadmapMeta, { color: theme.muted }]} numberOfLines={1}>
                      {item.demand ?? "Voir la roadmap"}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}

          <View style={[styles.chatInputBar, { backgroundColor: theme.surfaceSoft, borderColor: theme.border }]}>
            <TextInput
              ref={inputRef}
              style={[styles.chatInput, { color: theme.text }]}
              placeholder="Pose une question..."
              placeholderTextColor={theme.muted}
              value={chatMessage}
              onChangeText={setChatMessage}
              multiline
              maxLength={500}
              onSubmitEditing={handleSend}
              blurOnSubmit
            />
            <Pressable
              onPress={handleSend}
              disabled={busy || !chatMessage.trim()}
              style={({ pressed }) => [
                styles.sendButton,
                {
                  opacity: busy || !chatMessage.trim() ? 0.5 : pressed ? 0.8 : 1,
                  backgroundColor: theme.primary,
                  transform: [{ scale: pressed ? 0.95 : 1 }],
                },
              ]}
            >
              {busy ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Ionicons name="send" size={18} color="#fff" />
              )}
            </Pressable>
          </View>
        </View>

        {/* Roadmap Detail Modal */}
        {showRoadmapDetail && (
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: theme.surface }]}>
              <View style={[styles.modalHandle, { backgroundColor: theme.border }]} />
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={{ padding: 4 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                    <Text style={[styles.heading, { color: theme.text, flex: 1 }]}>{showRoadmapDetail.field ?? showRoadmapDetail.domain}</Text>
                    <Pressable onPress={() => setShowRoadmapDetail(null)} style={[styles.closeButton, { backgroundColor: theme.surfaceSoft }]}>
                      <Ionicons name="close" size={22} color={theme.text} />
                    </Pressable>
                  </View>

                  <View style={[styles.detailHeader, { backgroundColor: theme.surfaceSoft }]}>
                    <Text style={[styles.mutedText, { color: theme.muted }]}>Description</Text>
                    <Text style={[styles.bodyText, { color: theme.text, marginTop: 4 }]}>
                      {showRoadmapDetail.description ?? showRoadmapDetail.demand ?? "Parcours complet pour maîtriser ce domaine"}
                    </Text>
                  </View>

                  <View style={{ marginVertical: 16 }}>
                    <View style={styles.rowBetween}>
                      <Text style={[styles.cardTitle, { color: theme.text }]}>Progression recommandée</Text>
                      <Text style={[styles.badgeText, { color: theme.primary }]}>{showRoadmapDetail.relevanceScore ?? 75}%</Text>
                    </View>
                    <ProgressBar theme={theme} value={showRoadmapDetail.relevanceScore ?? 75} color={theme.primary} />
                  </View>
                </View>
              </ScrollView>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

