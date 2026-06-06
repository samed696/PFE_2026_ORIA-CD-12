import { View, Text, Pressable, ScrollView, RefreshControl, StatusBar } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { NavigationProp, useNavigation } from "@react-navigation/native";
import { useApp } from "../context/AppContext";
import { styles } from "../utils/styles";
import { shadowStyle } from "../utils/theme";
import { ACCENTS, SCREENS, BAC_TYPES } from "../utils/constants";
import { DomainScore } from "../types";
import ScreenHeader from "../components/ScreenHeader";
import Card from "../components/ui/Card";
import Input from "../components/ui/Input";
import ActionButton from "../components/ui/ActionButton";
import MetricCard from "../components/ui/MetricCard";
import ProgressRow from "../components/ui/ProgressRow";
import SectionTitle from "../components/ui/SectionTitle";
import ChipGroup from "../components/ui/ChipGroup";
import SkeletonLoader from "../components/ui/SkeletonLoader";
import EmptyState from "../components/ui/EmptyState";
import ErrorState from "../components/ui/ErrorState";

export default function DashboardScreen() {
  const navigation = useNavigation<NavigationProp<Record<string, undefined>>>();
  const {
    theme, profile, profileForm, latest, loading, refreshing, busyAction, error,
    setProfileFormValue, saveProfile, downloadReport, refresh, logout, unreadCount,
  } = useApp();

  const domains = Array.isArray(latest?.dominantDomains) ? latest.dominantDomains : [];
  const maxScore = Math.max(...domains.map((item: DomainScore) => Number(item.score) || 0), 1);
  const completion = profile
    ? Math.round(
        ([profile.name, profile.bacType, profile.bacAverage, profile.gov].filter(Boolean).length / 4) * 100
      )
    : 0;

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
          title={SCREENS.find((s) => s.id === "dashboard")?.label ?? "Accueil"}
          profile={profile}
          onLogout={logout}
          unreadCount={unreadCount}
        />
        {loading && <SkeletonLoader theme={theme} />}
        {error ? <ErrorState theme={theme} message={error} onRetry={refresh} /> : null}

        <View style={styles.stack}>
          {/* Hero Card */}
          <View style={[styles.heroCard, shadowStyle(theme)]}>
            <View style={styles.heroGlow1} />
            <View style={styles.heroGlow2} />
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.heroCardLabel}>🎯 Recommendation principale</Text>
                <Text style={styles.heroCardTitle}>
                  {domains[0]?.domain ?? "Complète ton test"}
                </Text>
                <Text style={styles.heroCardText}>
                  Bac {profile?.bacType ?? "-"} · FG {profile?.FG ?? "-"}
                </Text>
              </View>
              <View style={[styles.heroBadge, { backgroundColor: "rgba(255,255,255,0.2)" }]}>
                <Text style={styles.heroBadgeText}>{completion}%</Text>
              </View>
            </View>
            <View style={[styles.heroProgress, { backgroundColor: "rgba(255,255,255,0.2)" }]}>
              <View style={[styles.heroProgressFill, { width: `${completion}%`, backgroundColor: "#fff" }]} />
            </View>
          </View>

          {/* Stats Grid */}
          <View style={styles.analyticsGrid}>
            <MetricCard
              theme={theme}
              icon="school-outline"
              label="Moyenne Bac"
              value={profile?.bacAverage ? `${profile.bacAverage}` : "-"}
              color={theme.primary}
            />
            <MetricCard
              theme={theme}
              icon="trending-up-outline"
              label="Score FG"
              value={profile?.FG != null ? `${profile.FG}` : "-"}
              color={theme.success}
            />
            <MetricCard
              theme={theme}
              icon="ribbon-outline"
              label="Test"
              value={latest?.id ? "✅" : "❌"}
              color={theme.warning}
            />
          </View>

          {/* Quick Actions */}
          {!latest?.id && !loading && (
            <Pressable
              onPress={() => navigation.navigate("Test")}
              style={[styles.quickActionCard, { backgroundColor: theme.primarySoft, borderColor: theme.primary }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: theme.primary }]}>Passe le test d'orientation</Text>
                <Text style={[styles.mutedText, { color: theme.primary, opacity: 0.7 }]}>
                  Découvre les filières qui te correspondent
                </Text>
              </View>
              <Ionicons name="arrow-forward-circle" size={32} color={theme.primary} />
            </Pressable>
          )}

          {/* Dominant Domains */}
          <Card theme={theme}>
            <SectionTitle
              theme={theme}
              icon="analytics-outline"
              title="Domaines recommandés"
              right={domains.length > 0 ? `${domains.length}` : undefined}
            />
            {domains.length === 0 ? (
              <EmptyState
                theme={theme}
                icon="analytics-outline"
                title="Aucun résultat"
                text="Passe le test d'orientation pour générer tes recommandations personnalisées."
                compact
              />
            ) : (
              domains.slice(0, 4).map((item: DomainScore, index: number) => {
                const percent = Math.round(((Number(item.score) || 0) / maxScore) * 100);
                return (
                  <ProgressRow
                    key={item.domain}
                    theme={theme}
                    label={item.domain}
                    value={percent}
                    color={ACCENTS[index % ACCENTS.length]}
                    meta={`${item.score}`}
                  />
                );
              })
            )}
            {latest?.report?.id && (
              <ActionButton
                theme={theme}
                label={busyAction === "report" ? "Préparation..." : "📄 Télécharger le rapport PDF"}
                onPress={downloadReport}
                disabled={busyAction === "report"}
                icon="download-outline"
              />
            )}
          </Card>

          {/* Profile Form */}
          <Card theme={theme}>
            <SectionTitle theme={theme} icon="person-outline" title="Mon Profil" right={completion > 0 ? `${completion}%` : undefined} />
            <Input
              theme={theme}
              placeholder="Nom complet"
              value={profileForm.name}
              onChangeText={(v: string) => setProfileFormValue("name", v)}
              leftIcon="person-outline"
            />
            <View style={{ marginVertical: 4 }}>
              <Text style={[styles.fieldLabel, { color: theme.muted }]}>Type de Bac</Text>
              <ChipGroup
                values={BAC_TYPES}
                selected={profileForm.bacType}
                onSelect={(type) => setProfileFormValue("bacType", type)}
                theme={theme}
              />
            </View>
            <View style={styles.twoColumns}>
              {([
                ["bacAverage", "Moyenne"],
                ["french", "Français"],
                ["english", "Anglais"],
                ["math", "Mathématiques"],
                ["physics", "Physique"],
                ["svt", "SVT"],
              ] as const).map(([key, label]) => (
                <Input
                  key={key}
                  theme={theme}
                  placeholder={label}
                  keyboardType="decimal-pad"
                  value={profileForm[key]}
                  onChangeText={(v: string) => setProfileFormValue(key, v)}
                  compact
                />
              ))}
            </View>
            <Input
              theme={theme}
              placeholder="Gouvernorat"
              value={profileForm.gov}
              onChangeText={(v: string) => setProfileFormValue("gov", v)}
              leftIcon="location-outline"
            />
            <ActionButton
              theme={theme}
              label={busyAction === "profile" ? "Enregistrement..." : "💾 Enregistrer le profil"}
              onPress={saveProfile}
              disabled={busyAction === "profile"}
              icon="checkmark-circle-outline"
            />
          </Card>
        </View>
      </ScrollView>
    </View>
  );
}
