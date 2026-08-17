import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  StatusBar,
  Image,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
} from "lucide-react-native";
import { useRouter } from "expo-router";
import { useAuth } from "../../context/AuthContext";
import { useAppTheme } from "../../context/ThemeContext";
import { ThemeToggle } from "../../components/ui/ThemeToggle";
import { SafeAreaView } from "react-native-safe-area-context";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const { login } = useAuth();
  const { isDark } = useAppTheme();
  const router = useRouter();

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      setErrorMessage("Por favor completa todos los campos requeridos.");
      return;
    }

    setLoading(true);
    setErrorMessage("");

    try {
      const result = await login(email, password);
      if (result.success) {
        router.replace("/(tabs)");
      } else {
        setErrorMessage(result.error || "Credenciales inválidas.");
      }
    } catch (err) {
      setErrorMessage("Error de conexión con el servidor.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="light-content"
        translucent
        backgroundColor="transparent"
      />

      {/* Fondo Gradiente Oficial VestApp */}
      <LinearGradient
        colors={["#229de3", "#7c3aed", "#a917ee"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Círculos difuminados de fondo */}
      <View style={styles.glowTop} />
      <View style={styles.glowBottom} />

      <SafeAreaView style={styles.safeArea}>
        {/* Top Header with Theme Switcher */}
        <View style={styles.topBar}>
          <View />
          <ThemeToggle size={16} />
        </View>

        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.keyboardView}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Tarjeta Flotante Glassmorphic */}
            <View
              style={[
                styles.glassCard,
                isDark
                  ? {
                      backgroundColor: "rgba(15, 23, 42, 0.94)",
                      borderColor: "rgba(124, 58, 237, 0.35)",
                    }
                  : {
                      backgroundColor: "rgba(255, 255, 255, 0.96)",
                      borderColor: "rgba(255, 255, 255, 0.8)",
                    },
              ]}
            >
              {/* Logo Oficial de VestApp */}
              <View style={styles.brandHeader}>
                <View
                  style={[
                    styles.logoContainer,
                    isDark && { backgroundColor: "#ffffff" },
                  ]}
                >
                  <Image
                    source={require("../../assets/logo.png")}
                    style={styles.brandLogo}
                    resizeMode="contain"
                  />
                </View>
                <Text
                  style={[
                    styles.brandSubtitle,
                    isDark ? { color: "#c084fc" } : { color: "#7c3aed" },
                  ]}
                >
                  CRM Inmobiliario Omnicanal
                </Text>
              </View>

              <View style={styles.welcomeSection}>
                <Text
                  style={[
                    styles.loginTitle,
                    isDark ? { color: "#ffffff" } : { color: "#0f172a" },
                  ]}
                >
                  Iniciar Sesión
                </Text>
                <Text
                  style={[
                    styles.loginSubtitle,
                    isDark ? { color: "#94a3b8" } : { color: "#64748b" },
                  ]}
                >
                  Ingresa tus credenciales para acceder a tus leads
                </Text>
              </View>

              {/* Banner de Error */}
              {errorMessage ? (
                <View style={styles.errorBanner}>
                  <AlertCircle
                    size={16}
                    color="#ef4444"
                    style={styles.errorIcon}
                  />
                  <Text style={styles.errorText}>{errorMessage}</Text>
                </View>
              ) : null}

              {/* Formulario */}
              <View style={styles.form}>
                {/* Campo Email */}
                <View style={styles.inputWrapper}>
                  <Text
                    style={[
                      styles.inputLabel,
                      isDark ? { color: "#cbd5e1" } : { color: "#334155" },
                    ]}
                  >
                    Email
                  </Text>
                  <View
                    style={[
                      styles.inputContainer,
                      isDark
                        ? {
                            backgroundColor: "#020617",
                            borderColor: "#334155",
                          }
                        : {
                            backgroundColor: "#ffffff",
                            borderColor: "#e2e8f0",
                          },
                    ]}
                  >
                    <Mail
                      size={18}
                      color={isDark ? "#94a3b8" : "#64748b"}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={[
                        styles.input,
                        isDark ? { color: "#ffffff" } : { color: "#0f172a" },
                      ]}
                      placeholder="correo@ejemplo.cl"
                      placeholderTextColor={isDark ? "#64748b" : "#94a3b8"}
                      value={email}
                      onChangeText={setEmail}
                      autoCapitalize="none"
                      keyboardType="email-address"
                      autoCorrect={false}
                      editable={!loading}
                    />
                  </View>
                </View>

                {/* Campo Contraseña */}
                <View style={styles.inputWrapper}>
                  <Text
                    style={[
                      styles.inputLabel,
                      isDark ? { color: "#cbd5e1" } : { color: "#334155" },
                    ]}
                  >
                    Contraseña
                  </Text>
                  <View
                    style={[
                      styles.inputContainer,
                      isDark
                        ? {
                            backgroundColor: "#020617",
                            borderColor: "#334155",
                          }
                        : {
                            backgroundColor: "#ffffff",
                            borderColor: "#e2e8f0",
                          },
                    ]}
                  >
                    <Lock
                      size={18}
                      color={isDark ? "#94a3b8" : "#64748b"}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={[
                        styles.input,
                        isDark ? { color: "#ffffff" } : { color: "#0f172a" },
                      ]}
                      placeholder="••••••••"
                      placeholderTextColor={isDark ? "#64748b" : "#94a3b8"}
                      value={password}
                      onChangeText={setPassword}
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                      editable={!loading}
                    />
                    <TouchableOpacity
                      onPress={() => setShowPassword(!showPassword)}
                      style={styles.eyeButton}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      {showPassword ? (
                        <EyeOff
                          size={18}
                          color={isDark ? "#94a3b8" : "#64748b"}
                        />
                      ) : (
                        <Eye size={18} color={isDark ? "#94a3b8" : "#64748b"} />
                      )}
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Botón Iniciar Sesión con Gradiente */}
                <TouchableOpacity
                  style={[
                    styles.loginButtonWrapper,
                    loading && styles.loginButtonDisabled,
                  ]}
                  onPress={handleLogin}
                  disabled={loading}
                  activeOpacity={0.85}
                >
                  <LinearGradient
                    colors={["#7c3aed", "#06b6d4"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.loginGradientButton}
                  >
                    {loading ? (
                      <View style={styles.loadingRow}>
                        <ActivityIndicator size="small" color="#ffffff" />
                        <Text style={styles.loginButtonText}>Iniciando...</Text>
                      </View>
                    ) : (
                      <Text style={styles.loginButtonText}>Iniciar Sesión</Text>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#020617",
  },
  safeArea: {
    flex: 1,
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 4,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  glowTop: {
    position: "absolute",
    top: -50,
    left: -30,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
  },
  glowBottom: {
    position: "absolute",
    bottom: -50,
    right: -30,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: "rgba(124, 58, 237, 0.3)",
  },
  glassCard: {
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 22,
    borderWidth: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 8,
  },
  brandHeader: {
    alignItems: "center",
    marginBottom: 12,
  },
  logoContainer: {
    width: 140,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
    borderRadius: 12,
    marginBottom: 4,
  },
  brandLogo: {
    width: "100%",
    height: "100%",
  },
  brandSubtitle: {
    fontSize: 10,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1.1,
    marginTop: 2,
  },
  welcomeSection: {
    marginBottom: 14,
  },
  loginTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 2,
  },
  loginSubtitle: {
    fontSize: 12,
    fontWeight: "500",
    lineHeight: 16,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fef2f2",
    borderWidth: 1,
    borderColor: "#fecaca",
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    marginBottom: 12,
  },
  errorIcon: {
    marginRight: 6,
  },
  errorText: {
    flex: 1,
    color: "#b91c1c",
    fontSize: 12,
    fontWeight: "500",
  },
  form: {
    gap: 12,
  },
  inputWrapper: {
    gap: 4,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: "600",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    borderWidth: 1,
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 14,
  },
  eyeButton: {
    padding: 3,
  },
  loginButtonWrapper: {
    marginTop: 6,
    borderRadius: 12,
    overflow: "hidden",
    shadowColor: "#7c3aed",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 5,
  },
  loginButtonDisabled: {
    opacity: 0.7,
  },
  loginGradientButton: {
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  loginButtonText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
});
