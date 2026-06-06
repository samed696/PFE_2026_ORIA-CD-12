import { useState, useRef } from "react";
import { View, Text, ScrollView, RefreshControl, StatusBar } from "react-native";
import { useApp } from "../context/AppContext";
import { styles } from "../utils/styles";
import { SCREENS } from "../utils/constants";
import ScreenHeader from "../components/ScreenHeader";
import Card from "../components/ui/Card";
import ActionButton from "../components/ui/ActionButton";
import SectionTitle from "../components/ui/SectionTitle";
import ProgressBar from "../components/ui/ProgressBar";
import ScoreSlider from "../components/ui/ScoreSlider";
import DomainResultCard from "../components/ui/DomainResultCard";
import SkeletonLoader from "../components/ui/SkeletonLoader";
import { DomainScore } from "../types";

export default function OrientationTestScreen() {
  const {
    theme, questions, latest, loading, busyAction, error, refresh, refreshing,
    submitTest, logout, unreadCount, profile,
  } = useApp();
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const scrollRef = useRef<ScrollView>(null);

  const answered = questions.filter((q) => (answers[q.id] ?? 0) > 0).length;
  const progress = questions.length ? Math.round((answered / questions.length) * 100) : 0;
  const results = Array.isArray(latest?.dominantDomains) ? latest.dominantDomains : [];
  const maxScore = Math.max(...results.map((item: DomainScore) => Number(item.score) || 0), 1);

  return (
    <View style={[styles.screen, { backgroundColor: theme.bg }]}>
      <StatusBar barStyle={theme.dark ? "light-content" : "dark-content"} />
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.contentWithTabs}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={theme.primary} colors={[theme.primary]} />}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          theme={theme}
          title={SCREENS.find((s) => s.id === "test")?.label ?? "Test"}
          profile={profile}
          onLogout={logout}
          unreadCount={unreadCount}
        />
        {loading && <SkeletonLoader theme={theme} />}

        <View style={styles.stack}>
          <Card theme={theme}>
            <SectionTitle
              theme={theme}
              icon="options-outline"
              title="Test d'orientation"
              right={questions.length > 0 ? `${answered}/${questions.length}` : undefined}
            />
            <ProgressBar theme={theme} value={progress} color={theme.primary} />
            {progress > 0 && progress < 100 && (
              <Text style={[styles.mutedText, { color: theme.muted, textAlign: "center" }]}>
                {progress}% complété - Réponds à toutes les questions
              </Text>
            )}

            {questions.length === 0 ? (
              <SkeletonLoader theme={theme} compact />
            ) : (
              <ScrollView
                style={{ maxHeight: 460 }}
                showsVerticalScrollIndicator={false}
                nestedScrollEnabled
              >
                {questions.map((question, index) => (
                  <View
                    key={question.id}
                    style={[
                      styles.questionCard,
                      {
                        borderColor: answers[question.id] ? theme.primary : theme.border,
                        backgroundColor: answers[question.id] ? theme.primarySoft : theme.surfaceSoft,
                      },
                    ]}
                  >
                    <View style={styles.questionHeader}>
                      <View style={[styles.questionNumber, { backgroundColor: answers[question.id] ? theme.primary : theme.surface, borderColor: theme.border }]}>
                        <Text style={[styles.questionIndex, { color: answers[question.id] ? "#fff" : theme.muted }]}>
                          {index + 1}
                        </Text>
                      </View>
                      <Text style={[styles.questionText, { color: theme.text }]}>{question.label}</Text>
                    </View>
                    <ScoreSlider
                      theme={theme}
                      value={answers[question.id] ?? 0}
                      onChange={(value: number) => setAnswers((current) => ({ ...current, [question.id]: value }))}
                    />
                  </View>
                ))}
              </ScrollView>
            )}

            <ActionButton
              theme={theme}
              label={busyAction === "test" ? "Enregistrement..." : "📝 Enregistrer le test"}
              onPress={() => submitTest(answers)}
              disabled={busyAction === "test" || questions.length === 0}
              icon="send-outline"
            />
          </Card>

          {results.length > 0 && (
            <Card theme={theme}>
              <SectionTitle theme={theme} icon="ribbon-outline" title="Résultats du test" />
              {results.slice(0, 4).map((item: DomainScore, index: number) => {
                const percent = Math.round(((Number(item.score) || 0) / maxScore) * 100);
                return (
                  <DomainResultCard
                    key={item.domain}
                    theme={theme}
                    item={item}
                    percent={percent}
                    index={index}
                  />
                );
              })}
            </Card>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
