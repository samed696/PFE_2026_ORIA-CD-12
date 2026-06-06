import { StyleSheet, Platform, StatusBar } from "react-native";
import { IS_SMALL, SCREEN_WIDTH } from "./constants";

export const styles = StyleSheet.create({
  screen: { flex: 1 },
  authShell: {
    flexGrow: 1,
    justifyContent: "center",
    padding: SCREEN_WIDTH < 370 ? 16 : 24,
    gap: 16,
  },
  contentWithTabs: {
    padding: SCREEN_WIDTH < 370 ? 12 : 16,
    gap: 16,
    paddingBottom: Platform.OS === "android" ? 120 : 108,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
    paddingTop: Platform.OS === "android" ? (StatusBar.currentHeight ?? 24) + 4 : 0,
  },
  eyebrow: { fontSize: 11, fontWeight: "800", textTransform: "uppercase", letterSpacing: 0.8 },
  title: { fontSize: IS_SMALL ? 26 : 30, fontWeight: "900" },
  subtitle: { marginTop: 2, fontSize: 14, fontWeight: "500" },
  heroTitle: { fontSize: 30, fontWeight: "900", textAlign: "center", marginTop: 12 },
  heroSubtitle: { fontSize: 14, textAlign: "center", lineHeight: 22, paddingHorizontal: 20, marginTop: 4 },
  brandMark: {
    alignSelf: "center",
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: "#2563eb",
    alignItems: "center",
    justifyContent: "center",
  },
  brandText: { color: "#fff", fontWeight: "900", fontSize: 28 },

  // Cards
  card: { borderRadius: 24, padding: 16, gap: 14, borderWidth: 1 },
  fillCard: { minHeight: 520 },
  stack: { gap: 16 },

  // Hero Card
  heroCard: {
    overflow: "hidden",
    borderRadius: 28,
    padding: 22,
    minHeight: 160,
    backgroundColor: "#1d4ed8",
    justifyContent: "space-between",
  },
  heroGlow1: {
    position: "absolute",
    right: -40,
    top: -30,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  heroGlow2: {
    position: "absolute",
    right: 20,
    bottom: -50,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  heroCardLabel: { color: "#bfdbfe", fontSize: 11, fontWeight: "800", textTransform: "uppercase", letterSpacing: 1 },
  heroCardTitle: { color: "#fff", fontSize: IS_SMALL ? 24 : 28, fontWeight: "900", marginTop: 8 },
  heroCardText: { color: "#dbeafe", marginTop: 6, fontSize: 14, fontWeight: "700" },
  heroBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  heroBadgeText: { color: "#fff", fontWeight: "900", fontSize: 13 },
  heroProgress: { height: 5, borderRadius: 999, marginTop: 12, overflow: "hidden" },
  heroProgressFill: { height: "100%", borderRadius: 999 },

  // Analytics
  analyticsGrid: { flexDirection: "row", gap: 10 },
  metricCard: { flex: 1, borderRadius: 20, borderWidth: 1, padding: 13, gap: 8 },
  metricIcon: { width: 34, height: 34, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  metricValue: { fontSize: IS_SMALL ? 20 : 24, fontWeight: "900" },

  // Quick Action
  quickActionCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 20,
    borderWidth: 1.5,
    padding: 16,
    gap: 12,
  },

  // Section
  sectionTitle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionIcon: { width: 34, height: 34, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  sectionBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  heading: { fontSize: 18, fontWeight: "900" },
  inline: { flexDirection: "row", alignItems: "center", gap: 10 },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  flex: { flex: 1 },
  fieldLabel: { fontSize: 12, fontWeight: "800", marginBottom: 4 },

  // Text
  mutedText: { fontSize: 13, lineHeight: 18 },
  bodyText: { fontSize: 13, lineHeight: 19 },
  cardTitle: { fontSize: 15, fontWeight: "800" },
  badgeText: { fontSize: 12, fontWeight: "900" },

  // Input
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  inputInner: { fontSize: 15, padding: 0 },
  inputCompact: { flex: 1, minWidth: "47%" },
  twoColumns: { flexDirection: "row", flexWrap: "wrap", gap: 10 },

  // Button
  button: {
    minHeight: 50,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 16,
  },
  buttonText: { color: "#fff", fontWeight: "900", fontSize: 15 },
  link: { fontWeight: "800", fontSize: 14 },
  centerPress: { alignItems: "center", paddingVertical: 8 },
  iconButton: { width: 44, height: 44, borderRadius: 16, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  linkButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  linkButtonText: { fontSize: 12, fontWeight: "900" },
  inlineButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginTop: 12,
  },
  inlineButtonText: { color: "#fff", fontWeight: "800", fontSize: 13 },

  // Progress
  progressRow: { gap: 6 },
  progressTrack: { height: 8, borderRadius: 999, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 999 },

  // Chips
  chipWrap: { flexDirection: "row", gap: 8, paddingVertical: 4 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9 },
  chipText: { fontSize: 12, fontWeight: "900" },

  // Questions
  questionCard: { borderRadius: 20, borderWidth: 1, padding: 14, gap: 10 },
  questionHeader: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  questionNumber: { width: 28, height: 28, borderRadius: 10, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  questionIndex: { fontWeight: "900", fontSize: 12 },
  questionText: { flex: 1, fontSize: 14, fontWeight: "700", lineHeight: 20 },

  // Score
  scoreLabels: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 4, marginBottom: 6 },
  scoreLabelText: { fontSize: 11, fontWeight: "800" },
  scoreChoices: { flexDirection: "row", justifyContent: "space-between" },
  scoreDot: { width: IS_SMALL ? 34 : 38, height: IS_SMALL ? 34 : 38, borderRadius: 14, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  scoreText: { fontWeight: "900", fontSize: 13 },

  // Domain Results
  domainResult: { borderRadius: 18, borderWidth: 1, padding: 13, gap: 10 },
  resultIcon: { width: 38, height: 38, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  topBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  topBadgeText: { color: "#fff", fontWeight: "900", fontSize: 10 },

  // Chat
  chatContainer: { borderRadius: 24, borderWidth: 1, overflow: "hidden" },
  chatHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    borderBottomWidth: 1,
  },
  chatAvatar: { width: 36, height: 36, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  chatPane: { maxHeight: 420, minHeight: 200 },
  chatContent: { gap: 10, padding: 14 },
  messageRow: { flexDirection: "row", alignItems: "flex-end", gap: 8, maxWidth: "88%" },
  messageRowUser: { alignSelf: "flex-end" },
  avatar: { width: 26, height: 26, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  bubble: { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10, maxWidth: "100%" },
  userBubble: { borderBottomRightRadius: 4 },
  assistantBubble: { borderBottomLeftRadius: 4 },
  bubbleMeta: { fontSize: 9, fontWeight: "800", marginBottom: 4, textTransform: "uppercase" },
  bubbleTime: { fontSize: 9, marginTop: 4, textAlign: "right" },
  markdownLine: { fontSize: 14, lineHeight: 21 },
  boldText: { fontWeight: "900" },
  typingRow: { flexDirection: "row", alignItems: "center", gap: 8, padding: 4 },
  typingBubble: {
    flexDirection: "row",
    gap: 5,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    borderBottomLeftRadius: 4,
  },
  typingDot: { width: 8, height: 8, borderRadius: 4 },
  chatRoadmapCard: { width: 140, borderWidth: 1, borderRadius: 18, padding: 12, gap: 6 },
  chatRoadmapIcon: { fontSize: 22, textAlign: "center" },
  chatRoadmapTitle: { fontWeight: "900", fontSize: 13, textAlign: "center" },
  chatRoadmapMeta: { fontSize: 11, textAlign: "center" },
  chatInputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
    borderWidth: 1,
    borderRadius: 20,
    padding: 8,
    margin: 8,
  },
  chatInput: { flex: 1, maxHeight: 80, minHeight: 34, paddingHorizontal: 8, paddingVertical: 6, fontSize: 15 },
  sendButton: { width: 40, height: 40, borderRadius: 14, alignItems: "center", justifyContent: "center" },

  // Roadmaps
  roadmapCard: { borderRadius: 20, borderWidth: 1, padding: 14, marginBottom: 10 },
  roadmapIconBox: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  expandedBlock: { marginTop: 12, paddingTop: 12, gap: 8, borderTopWidth: 1 },

  // Roadmap Detail
  detailHeader: { borderRadius: 18, padding: 16, marginBottom: 8 },
  sectionCard: { borderRadius: 18, borderWidth: 1, padding: 14, gap: 6, marginBottom: 10 },
  bulletDot: { width: 6, height: 6, borderRadius: 3 },

  // Tags
  tag: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  tagText: { fontSize: 11, fontWeight: "900" },

  // Notifications
  notificationCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderRadius: 20,
    padding: 13,
    marginBottom: 8,
  },
  notificationIcon: { width: 38, height: 38, borderRadius: 14, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  unreadDot: { width: 10, height: 10, borderRadius: 5 },

  // Empty & Error
  emptyState: { alignItems: "center", gap: 8, padding: 22, borderRadius: 18 },
  emptyStateCompact: { padding: 16, gap: 6 },
  errorState: { flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 1, borderRadius: 16, padding: 14 },
  errorText: { flex: 1, fontWeight: "700", fontSize: 13 },
  retryButton: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  retryText: { color: "#fff", fontWeight: "800", fontSize: 11 },

  // Skeleton
  skeletonCard: { borderRadius: 22, borderWidth: 1, padding: 16, gap: 12 },
  skeletonCompact: { padding: 12 },
  skeletonLine: { height: 14, borderRadius: 999 },

  // Badge (used by ScreenHeader)
  badgeSmall: {
    position: "absolute",
    top: -4,
    right: 4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
    zIndex: 10,
  },
  badgeSmallText: { color: "#fff", fontWeight: "900", fontSize: 10 },

  // Modal
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  modalContent: {
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    maxHeight: "85%",
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 20,
  },
  closeButton: { width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center" },
});
