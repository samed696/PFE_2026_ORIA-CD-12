import { useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  StatusBar,
  Pressable,
  Text,
  View,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "../context/AppContext";
import { styles } from "../utils/styles";
import { shadowStyle } from "../utils/theme";
import Input from "../components/ui/Input";
import ActionButton from "../components/ui/ActionButton";

export default function LoginScreen() {
  const { theme, login, register } = useApp();
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const handleAuth = async () => {
    setEmailError("");
    if (!email.trim() || password.length < 6) {
      Alert.alert("Authentification", "Email requis et mot de passe de 6 caractères minimum.");
      return;
    }
    if (!emailRegex.test(email.trim())) {
      setEmailError("Format d'email invalide");
      return;
    }
    setLoginLoading(true);
    try {
      if (authMode === "register") {
        await register(email.trim(), password);
        Alert.alert("Compte créé", "Vous pouvez maintenant vous connecter.");
        setAuthMode("login");
        return;
      }
      await login(email.trim(), password);
    } catch (err) {
      Alert.alert("Authentification", err instanceof Error ? err.message : "Échec de connexion");
    } finally {
      setLoginLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.bg }]}>
      <StatusBar barStyle={theme.dark ? "light-content" : "dark-content"} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView contentContainerStyle={styles.authShell} keyboardShouldPersistTaps="handled">
          <View style={{ alignItems: "center", marginBottom: 20 }}>
            <Image
              source={require("../assets/logo-oria.png")}
              style={{ width: 200, height: 100, marginBottom: 16 }}
              resizeMode="contain"
            />
            <Text style={[styles.heroTitle, { color: theme.text }]}>ORIA</Text>
            <Text style={[styles.heroSubtitle, { color: theme.muted }]}>
              {authMode === "login"
                ? "Connecte-toi pour retrouver ton parcours d'orientation."
                : "Crée ton espace et commence ton orientation personnalisée."}
            </Text>
          </View>

          <View style={[styles.card, shadowStyle(theme), { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={{ alignItems: "center", marginBottom: 8 }}>
              <Ionicons name={authMode === "login" ? "log-in-outline" : "person-add-outline"} size={32} color={theme.primary} />
              <Text style={[styles.heading, { color: theme.text, marginTop: 8 }]}>
                {authMode === "login" ? "Connexion" : "Inscription"}
              </Text>
            </View>

            <Input
              theme={theme}
              placeholder="Adresse email"
              value={email}
              onChangeText={(v) => { setEmail(v); setEmailError(""); }}
              autoCapitalize="none"
              keyboardType="email-address"
              leftIcon="mail-outline"
            />
            {emailError ? (
              <Text style={{ color: theme.danger, fontSize: 12, fontWeight: "700", marginTop: -8 }}>{emailError}</Text>
            ) : null}
            <Input
              theme={theme}
              placeholder="Mot de passe"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              leftIcon="lock-closed-outline"
            />

            <ActionButton
              theme={theme}
              label={loginLoading ? "Patientez..." : authMode === "login" ? "Se connecter" : "Créer mon compte"}
              onPress={handleAuth}
              disabled={loginLoading}
              icon={authMode === "login" ? "log-in-outline" : "person-add-outline"}
              gradient
            />

            <Pressable onPress={() => setAuthMode(authMode === "login" ? "register" : "login")} style={styles.centerPress}>
              <Text style={[styles.link, { color: theme.primary }]}>
                {authMode === "login" ? "Créer un compte" : "J'ai déjà un compte"}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
