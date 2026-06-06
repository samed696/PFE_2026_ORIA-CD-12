import { useState } from "react";
import { View, Text, ScrollView, Pressable, RefreshControl, Modal, StatusBar } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "../context/AppContext";
import { styles } from "../utils/styles";
import { ACCENTS, SCREENS } from "../utils/constants";
import { RoadmapCard } from "../types";
import ScreenHeader from "../components/ScreenHeader";
import Card from "../components/ui/Card";
import SectionTitle from "../components/ui/SectionTitle";
import ProgressBar from "../components/ui/ProgressBar";
import Tag from "../components/ui/Tag";
import EmptyState from "../components/ui/EmptyState";

export default function RoadmapScreen() {
  const { theme, roadmaps, refresh, refreshing, logout, unreadCount, profile } = useApp();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [showRoadmapDetail, setShowRoadmapDetail] = useState<RoadmapCard | null>(null);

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
          title={SCREENS.find((s) => s.id === "roadmaps")?.label ?? "Roadmap"}
          profile={profile}
          onLogout={logout}
          unreadCount={unreadCount}
        />

        {roadmaps.length === 0 ? (
          <Card theme={theme}>
            <SectionTitle theme={theme} icon="map-outline" title="Roadmaps" />
            <EmptyState
              theme={theme}
              icon="map-outline"
              title="Aucune roadmap"
              text="Les roadmaps apparaîtront après avoir synchronisé ton profil."
            />
          </Card>
        ) : (
          <View style={styles.stack}>
            <Card theme={theme}>
              <SectionTitle
                theme={theme}
                icon="map-outline"
                title="Parcours recommandés"
                right={`${roadmaps.length}`}
              />
              <Text style={[styles.mutedText, { color: theme.muted, marginBottom: 4 }]}>
                Clique sur une roadmap pour voir les détails
              </Text>

              {roadmaps.map((item: RoadmapCard, index: number) => {
                const key = item.domain ?? item.field ?? String(index);
                const open = expanded === key;
                const color = ACCENTS[index % ACCENTS.length];

                return (
                  <Pressable
                    key={key}
                    onPress={() => setExpanded(open ? null : key)}
                    style={({ pressed }) => [
                      styles.roadmapCard,
                      {
                        borderColor: open ? color : theme.border,
                        backgroundColor: theme.surfaceSoft,
                        opacity: pressed ? 0.9 : 1,
                      },
                    ]}
                  >
                    <View style={{ flexDirection: "row", gap: 14, alignItems: "flex-start" }}>
                      <View style={[styles.roadmapIconBox, { backgroundColor: color }]}>
                        <Ionicons name={item.icon === ">" ? "map" : "map-outline"} size={20} color="#fff" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={styles.rowBetween}>
                          <Text style={[styles.cardTitle, { color: theme.text, flex: 1 }]}>{item.field ?? item.domain}</Text>
                          <Ionicons name={open ? "chevron-up-circle" : "chevron-down-circle"} size={22} color={color} />
                        </View>
                        <Text style={[styles.mutedText, { color: theme.muted, marginTop: 4 }]}>
                          {item.description ?? item.demand ?? "Parcours recommandé"}
                        </Text>
                        <View style={{ marginTop: 8 }}>
                          <ProgressBar theme={theme} value={item.relevanceScore ?? 70 + index * 3} color={color} />
                        </View>

                        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                          {item.difficulty && <Tag theme={theme} text={item.difficulty} color={color} />}
                          {item.demand && <Tag theme={theme} text={item.demand} color={theme.success} />}
                        </View>

                        {open && (
                          <View style={[styles.expandedBlock, { borderTopColor: theme.border }]}>
                            <Text style={[styles.bodyText, { color: theme.text }]}>
                              {item.description ?? "Parcours complet avec étapes progressives."}
                            </Text>
                            <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
                              <View style={{ flex: 1 }}>
                                <Text style={[styles.mutedText, { color: theme.muted, fontSize: 11 }]}>Difficulté</Text>
                                <Text style={[styles.cardTitle, { color: theme.text, fontSize: 13 }]}>{item.difficulty ?? "Progressif"}</Text>
                              </View>
                              <View style={{ flex: 1 }}>
                                <Text style={[styles.mutedText, { color: theme.muted, fontSize: 11 }]}>Demande</Text>
                                <Text style={[styles.cardTitle, { color: theme.text, fontSize: 13 }]}>{item.demand ?? "Élevée"}</Text>
                              </View>
                            </View>
                            <Pressable
                              onPress={() => setShowRoadmapDetail(item)}
                              style={[styles.inlineButton, { backgroundColor: color }]}
                            >
                              <Text style={styles.inlineButtonText}>Voir les détails complets</Text>
                              <Ionicons name="arrow-forward" size={14} color="#fff" />
                            </Pressable>
                          </View>
                        )}
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </Card>
          </View>
        )}
      </ScrollView>

      {/* Roadmap Detail Modal */}
      <Modal
        visible={!!showRoadmapDetail}
        transparent
        animationType="slide"
        onRequestClose={() => setShowRoadmapDetail(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.surface }]}>
            <View style={[styles.modalHandle, { backgroundColor: theme.border }]} />
            <ScrollView showsVerticalScrollIndicator={false}>
              {showRoadmapDetail && (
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

                  {[
                    { title: "Débutant", icon: "leaf-outline" as const, color: "#10b981", items: ["Concepts de base", "Introduction au domaine", "Ressources d'apprentissage"] },
                    { title: "Intermédiaire", icon: "trending-up-outline" as const, color: "#f59e0b", items: ["Projets pratiques", "Exercices avancés", "Mise en situation"] },
                    { title: "Avancé", icon: "rocket-outline" as const, color: "#8b5cf6", items: ["Spécialisation", "Portfolio", "Certification"] },
                  ].map((section, idx) => (
                    <View key={idx} style={[styles.sectionCard, { backgroundColor: theme.surfaceSoft, borderColor: theme.border }]}>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                        <Ionicons name={section.icon} size={22} color={section.color} />
                        <Text style={[styles.cardTitle, { color: theme.text }]}>{section.title}</Text>
                      </View>
                      {section.items.map((itemText, i) => (
                        <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 }}>
                          <View style={[styles.bulletDot, { backgroundColor: section.color }]} />
                          <Text style={[styles.bodyText, { color: theme.muted }]}>{itemText}</Text>
                        </View>
                      ))}
                    </View>
                  ))}
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}
