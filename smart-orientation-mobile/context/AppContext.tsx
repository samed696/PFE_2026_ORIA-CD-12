import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from "react";
import { Alert, useColorScheme } from "react-native";
import * as SecureStore from "expo-secure-store";
import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
import { Profile, ProfileForm, Question, Theme, TestResult, RoadmapCard, NotificationItem } from "../types";
import { makeTheme } from "../utils/theme";
import { parseNumber } from "../utils/constants";
import {
  authApi,
  studentApi,
  testApi,
  chatApi,
  notifApi,
  reportApi,
  API_BASE_URL,
  ApiError,
} from "../services/api";

interface AppContextValue {
  token: string;
  email: string;
  profile: Profile | null;
  profileForm: ProfileForm;
  latest: TestResult | null;
  questions: Question[];
  roadmaps: RoadmapCard[];
  notifications: NotificationItem[];
  loading: boolean;
  refreshing: boolean;
  busyAction: string;
  error: string;
  theme: Theme;
  unreadCount: number;
  isRestoring: boolean;

  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  bootstrap: (jwt: string) => Promise<void>;
  refresh: () => Promise<void>;
  saveProfile: () => Promise<void>;
  setProfileFormValue: (key: keyof ProfileForm, value: string) => void;
  setBusyAction: (action: string) => void;
  setError: (err: string) => void;
  submitTest: (answers: Record<string, number>) => Promise<void>;
  downloadReport: () => Promise<void>;
  markNotificationRead: (id: number) => Promise<void>;
  updateNotifications: (items: NotificationItem[]) => void;
  updateRoadmaps: (items: RoadmapCard[]) => void;
  setLoading: (l: boolean) => void;
  setRefreshing: (r: boolean) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const colorScheme = useColorScheme();
  const theme = useMemo(() => makeTheme(colorScheme === "dark"), [colorScheme]);

  const [token, setToken] = useState("");
  const [email, setEmail] = useState("");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileForm, setProfileForm] = useState<ProfileForm>({
    name: "",
    bacType: "MATH",
    bacAverage: "0",
    french: "0",
    english: "0",
    math: "0",
    physics: "0",
    svt: "0",
    gov: "",
  });
  const [latest, setLatest] = useState<TestResult | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [roadmaps, setRoadmaps] = useState<RoadmapCard[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [isRestoring, setIsRestoring] = useState(true);
  const [busyAction, setBusyAction] = useState("");
  const [error, setError] = useState("");

  const unreadCount = useMemo(
    () => notifications.filter((n: NotificationItem) => !n.readAt).length,
    [notifications]
  );

  const loadProfile = useCallback(async (jwt: string): Promise<Profile | null> => {
    const data = await studentApi.getProfile(jwt);
    if (data) {
      setProfile(data);
      setProfileForm({
        name: data.name ?? "",
        bacType: data.bacType ?? "MATH",
        bacAverage: String(data.bacAverage ?? 0),
        french: String(data.french ?? 0),
        english: String(data.english ?? 0),
        math: String(data.math ?? 0),
        physics: String(data.physics ?? 0),
        svt: String(data.svt ?? 0),
        gov: data.gov ?? "",
      });
    } else {
      setProfile(null);
    }
    return data;
  }, []);

  const loadLatest = useCallback(async (jwt: string) => {
    const data = await testApi.getLatest(jwt);
    if (data?.id) setLatest(data);
    return data;
  }, []);

  const loadQuestions = useCallback(async () => {
    const data = await testApi.getQuestions();
    setQuestions(Array.isArray(data) ? data : []);
  }, []);

  const loadRoadmaps = useCallback(async (bacType: string, jwt: string) => {
    const data = await chatApi.getRoadmaps(jwt, bacType);
    setRoadmaps(Array.isArray(data.cards) ? data.cards : []);
  }, []);

  const loadNotifications = useCallback(async (jwt: string) => {
    const data = await notifApi.getMine(jwt);
    setNotifications(Array.isArray(data) ? data : []);
  }, []);

  const bootstrap = useCallback(async (jwt: string) => {
    setLoading(true);
    setError("");
    try {
      const loadedProfile = await loadProfile(jwt);
      const promises: Promise<unknown>[] = [
        loadLatest(jwt),
        loadQuestions(),
        loadNotifications(jwt),
      ];
      if (loadedProfile?.bacType) {
        promises.push(loadRoadmaps(loadedProfile.bacType, jwt));
      }
      await Promise.all(promises);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Chargement impossible.";
      setError(message);
      if (err instanceof ApiError && err.status === 401) {
        await logout();
      } else if (message.toLowerCase().includes("unauthorized")) {
        await logout();
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Restore token from secure store on mount
  useEffect(() => {
    SecureStore.getItemAsync("token").then((saved) => {
      if (saved) {
        setToken(saved);
        bootstrap(saved).finally(() => setIsRestoring(false));
      } else {
        setIsRestoring(false);
      }
    });
  }, [bootstrap]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await bootstrap(token);
  }, [token, bootstrap]);

  const login = useCallback(async (loginEmail: string, password: string) => {
    setBusyAction("auth");
    setError("");
    try {
      const data = await authApi.login(loginEmail, password);
      setEmail(loginEmail);
      await SecureStore.setItemAsync("token", data.access_token);
      setToken(data.access_token);
      await bootstrap(data.access_token);
    } finally {
      setBusyAction("");
    }
  }, [bootstrap]);

  const register = useCallback(async (regEmail: string, password: string) => {
    setBusyAction("auth");
    setError("");
    try {
      await authApi.register(regEmail, password);
      setEmail(regEmail);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Inscription impossible.";
      setError(message);
    } finally {
      setBusyAction("");
    }
  }, []);

  const logout = useCallback(async () => {
    await SecureStore.deleteItemAsync("token");
    setToken("");
    setEmail("");
    setProfile(null);
    setProfileForm({
      name: "", bacType: "MATH", bacAverage: "0", french: "0", english: "0",
      math: "0", physics: "0", svt: "0", gov: "",
    });
    setLatest(null);
    setNotifications([]);
    setRoadmaps([]);
    setQuestions([]);
    setError("");
  }, []);

  const saveProfile = useCallback(async () => {
    setBusyAction("profile");
    try {
      const payload = {
        name: profileForm.name.trim() || email,
        bacType: profileForm.bacType,
        bacAverage: parseNumber(profileForm.bacAverage),
        french: parseNumber(profileForm.french),
        english: parseNumber(profileForm.english),
        math: parseNumber(profileForm.math),
        physics: parseNumber(profileForm.physics),
        svt: parseNumber(profileForm.svt),
        gov: profileForm.gov.trim() || null,
      };
      const data = await studentApi.updateProfile(token, payload);
      setProfile(data);
      await loadRoadmaps(data?.bacType ?? "", token);
      Alert.alert("✅ Profil", "Profil enregistré avec succès.");
    } catch (err) {
      Alert.alert("Profil", err instanceof Error ? err.message : "Mise à jour impossible.");
    } finally {
      setBusyAction("");
    }
  }, [profileForm, email, token, loadRoadmaps]);

  const setProfileFormValue = useCallback((key: keyof ProfileForm, value: string) => {
    setProfileForm((prev) => ({ ...prev, [key]: value }));
  }, []);

  const submitTest = useCallback(async (answers: Record<string, number>) => {
    if (questions.length === 0) {
      Alert.alert("Test", "Questions non chargées.");
      return;
    }
    const answered = questions.filter((q) => answers[q.id] != null).length;
    if (answered < questions.length) {
      Alert.alert("Test incomplet", `Tu as répondu à ${answered}/${questions.length} questions. Réponds à toutes avant d'enregistrer.`);
      return;
    }
    const payload = {
      answers: questions.map((question) => ({
        questionId: question.id,
        label: question.label,
        value: answers[question.id] ?? 0,
        domains: question.domains,
        skills: question.skills,
      })),
    };
    setBusyAction("test");
    try {
      const data = await testApi.submitTest(token, payload);
      setLatest(data.test);
      Alert.alert("✅ Test terminé", "Tes résultats ont été enregistrés.");
    } catch (err) {
      Alert.alert("Test", err instanceof Error ? err.message : "Enregistrement impossible.");
    } finally {
      setBusyAction("");
    }
  }, [questions, token]);

  const downloadReport = useCallback(async () => {
    const reportId = latest?.report?.id;
    if (!reportId) {
      Alert.alert("Rapport", "Aucun rapport disponible. Passe d'abord le test d'orientation.");
      return;
    }
    setBusyAction("report");
    try {
      const target = `${FileSystem.documentDirectory}orientation-report-${reportId}.pdf`;
      const result = await FileSystem.downloadAsync(
        `${reportApi.getDownloadUrl(reportId)}`,
        target,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(result.uri);
      } else {
        Alert.alert("📄 Téléchargé", "Le rapport a été téléchargé.");
      }
    } catch (err) {
      console.warn(err);
      Alert.alert("Rapport PDF", "Téléchargement impossible.");
    } finally {
      setBusyAction("");
    }
  }, [latest, token]);

  const markNotificationRead = useCallback(async (id: number) => {
    try {
      const updated = await notifApi.markRead(token, id);
      setNotifications((items) => items.map((item) => (item.id === id ? updated : item)));
    } catch (err) {
      console.warn(err);
      Alert.alert("Notifications", "Impossible de marquer cette notification.");
    }
  }, [token]);

  const updateNotifications = useCallback((items: NotificationItem[]) => setNotifications(items), []);
  const updateRoadmaps = useCallback((items: RoadmapCard[]) => setRoadmaps(items), []);

  const value: AppContextValue = {
    token,
    email,
    profile,
    profileForm,
    latest,
    questions,
    roadmaps,
    notifications,
    loading,
    refreshing,
    busyAction,
    error,
    theme,
    unreadCount,
    isRestoring,
    login,
    register,
    logout,
    bootstrap,
    refresh,
    saveProfile,
    setProfileFormValue,
    setBusyAction,
    setError,
    submitTest,
    downloadReport,
    markNotificationRead,
    updateNotifications,
    updateRoadmaps,
    setLoading,
    setRefreshing,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
