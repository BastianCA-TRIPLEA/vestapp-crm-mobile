# Guía Técnica de Implementación: Módulo de Login & Autenticación

Esta guía documenta la arquitectura de autenticación, diseño visual, contratos de API REST, ciclo de vida de tokens y código de referencia para replicar la pantalla de **Inicio de Sesión (Login)** en **`vestapp-crm-mobile`** (React Native / Expo) o cualquier otra aplicación cliente, manteniendo una línea visual e identidad de marca idéntica a **`vestapp-front`**.

---

## 1. Identidad Visual y Sistema de Diseño (Design System)

Para asegurar consistencia estética entre la versión Web y Mobile, el login utiliza la paleta oficial de **VestApp** basada en **gradientes vibrantes**, **efecto Glassmorphism (cristal esmerilado)** y **micro-interacciones fluidas**.

### 1.1 Paleta de Colores y Gradientes

| Elemento | Hex / Gradiente | Uso |
| :--- | :--- | :--- |
| **Fondo Gradiente Principal** | `linear-gradient(135deg, #229de3 0%, #93b9ff 50%, #a917ee 100%)` | Fondo animado envolvente de la pantalla de Login |
| **Gradiente Primario Botones** | `linear-gradient(135deg, #7c3aed 0%, #06b6d4 100%)` | Botón principal de acción ("Iniciar Sesión") |
| **Fondo Modo Oscuro (Mobile)** | `#020617` (Slate 950) a `#0f172a` (Slate 900) | Fondo base en apps móviles |
| **Tarjeta Glassmorphism (Claro)** | `rgba(255, 255, 255, 0.75)` + `blur(16px)` | Tarjeta flotante con sombras internas |
| **Tarjeta Glassmorphism (Oscuro)** | `rgba(15, 23, 42, 0.80)` + `blur(16px)` | Tarjeta flotante dark con borde `rgba(255,255,255,0.1)` |
| **Texto Principal** | `#0f172a` (Light) / `#f8fafc` (Dark) | Títulos y etiquetas clave |
| **Texto Secundario** | `#64748b` (Light) / `#94a3b8` (Dark) | Subtítulos y placeholders |
| **Acentos de Error / Alerta** | `#ef4444` (Error) / `#f59e0b` (Warning) | Banners de credenciales inválidas y avisos de sesión |

### 1.2 Sombras y Acabados de la Tarjeta

En web se utiliza un sombreado interno dual que simula relieve sobre el gradiente:
```css
/* Acabado Glassmorphic Web */
background: rgba(255, 255, 255, 0.75);
backdrop-filter: blur(12px);
-webkit-backdrop-filter: blur(12px);
border-radius: 20px;
box-shadow: 
  inset 3px 3px 6px rgba(120, 174, 205, 0.4),
  inset -3px -3px 6px rgba(185, 140, 206, 0.4),
  0 20px 40px rgba(0, 0, 0, 0.12);
border: 1px solid rgba(255, 255, 255, 0.4);
```

---

## 2. Contrato de API REST del Backend

### 2.1 Endpoint de Autenticación
* **Ruta:** `POST /api/auth/login`
* **URL Completa:** `${BACKEND_URL}/api/auth/login`
* **Headers:**
  ```http
  Content-Type: application/json
  ```

### 2.2 Request Payload
```json
{
  "email": "ejecutivo@vestapp.cl",
  "password": "password123"
}
```

### 2.3 Response Payload (200 OK)
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "usr_99a8b7c6",
    "email": "ejecutivo@vestapp.cl",
    "firstName": "Bastian",
    "lastName": "Carrasco",
    "roles": [
      { "id": "role_exec", "name": "Ejecutivo Comercial" }
    ],
    "permissions": [
      { "id": "perm_leads_view", "name": "leads:view" },
      { "id": "perm_leads_manage", "name": "leads:manage" },
      { "id": "perm_chat_access", "name": "chat:access" }
    ],
    "isOwner": false,
    "owner": {
      "id": "owner_01",
      "name": "Inmobiliaria TripleA"
    },
    "projects": [
      { "id": "proj_las_condes", "name": "Edificio Los Dominicos" }
    ],
    "company": {
      "id": "comp_01",
      "name": "TripleA Inmobiliaria"
    }
  }
}
```

### 2.4 Respuestas de Error
* **401 Unauthorized:** Credenciales incorrectas (`{ "message": "Invalid credentials", "statusCode": 401 }`)
* **403 Forbidden:** Usuario inactivo o sin empresa asignada (`{ "message": "User inactive", "statusCode": 403 }`)
* **500 Internal Error:** Fallo del servidor o timeout.

---

## 3. Tipos TypeScript (`types/auth.ts`)

```typescript
export interface UserRole {
  id: string;
  name: string;
}

export interface UserPermission {
  id: string;
  name: string;
}

export interface UserProject {
  id: string;
  name: string;
}

export interface UserEntity {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  roles: UserRole[];
  permissions: UserPermission[];
  isOwner: boolean;
  owner: { id: string; name: string } | null;
  projects: UserProject[];
  company: { id: string; name: string } | null;
}

export interface BackendAuthResponse {
  accessToken: string;
  refreshToken: string;
  user: UserEntity;
}

export interface AuthState {
  user: UserEntity | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}
```

---

## 4. Gestión de Estado y Almacenamiento Seguro

En aplicaciones móviles (React Native / Expo), los tokens deben almacenarse mediante `expo-secure-store` o `AsyncStorage` seguro.

### 4.1 Auth Context / Store Reutilizable (`context/AuthContext.tsx`)

```typescript
import React, { createContext, useContext, useState, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';
import axios from 'axios';
import { BackendAuthResponse, UserEntity } from '@/types/auth';

interface AuthContextType {
  user: UserEntity | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const TOKEN_KEY = 'vestapp_access_token';
const REFRESH_TOKEN_KEY = 'vestapp_refresh_token';
const USER_KEY = 'vestapp_user_data';

export const AuthProvider: React.FC<{ children: React.ReactNode; backendUrl: string }> = ({
  children,
  backendUrl,
}) => {
  const [user, setUser] = useState<UserEntity | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // 1. Cargar sesión guardada al iniciar la app
  useEffect(() => {
    async function loadStoredAuth() {
      try {
        const storedToken = await SecureStore.getItemAsync(TOKEN_KEY);
        const storedUserJson = await SecureStore.getItemAsync(USER_KEY);

        if (storedToken && storedUserJson) {
          setToken(storedToken);
          setUser(JSON.parse(storedUserJson));
        }
      } catch (err) {
        console.error('Error restaurando sesión:', err);
      } finally {
        setIsLoading(false);
      }
    }

    loadStoredAuth();
  }, []);

  // 2. Método de Login
  const login = async (email: string, password: string) => {
    try {
      const response = await axios.post<BackendAuthResponse>(
        `${backendUrl}/api/auth/login`,
        { email: email.trim().toLowerCase(), password },
        { headers: { 'Content-Type': 'application/json' }, timeout: 15000 }
      );

      const { accessToken, refreshToken, user: authUser } = response.data;

      // Guardar de forma segura
      await SecureStore.setItemAsync(TOKEN_KEY, accessToken);
      await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken);
      await SecureStore.setItemAsync(USER_KEY, JSON.stringify(authUser));

      setToken(accessToken);
      setUser(authUser);

      return { success: true };
    } catch (error: any) {
      const status = error.response?.status;
      let errorMsg = 'Error de conexión. Por favor, intenta de nuevo.';

      if (status === 401) {
        errorMsg = 'Credenciales inválidas. Revisa tu email y contraseña.';
      } else if (status === 403) {
        errorMsg = 'Tu usuario se encuentra inactivo. Contacta a administración.';
      } else if (error.code === 'ECONNABORTED') {
        errorMsg = 'Tiempo de espera agotado. Revisa tu conexión a internet.';
      }

      return { success: false, error: errorMsg };
    }
  };

  // 3. Método de Logout
  const logout = async () => {
    try {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
      await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
      await SecureStore.deleteItemAsync(USER_KEY);
      setToken(null);
      setUser(null);
    } catch (err) {
      console.error('Error al cerrar sesión:', err);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token,
        isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth debe ser usado dentro de un AuthProvider');
  return context;
};
```

---

## 5. Textos y Traducciones (Copia Oficial)

Para conservar la uniformidad con el frontend web:

```json
{
  "title": "Iniciar Sesión",
  "subtitle": "Por favor ingresa tus credenciales",
  "emailPlaceholder": "correo@ejemplo.cl",
  "passwordPlaceholder": "Ingresa tu contraseña",
  "loginButton": "Iniciar Sesión",
  "loadingButton": "Iniciando...",
  "invalidCredentials": "Credenciales inválidas.",
  "connectionError": "Error de conexión. Por favor, intenta de nuevo.",
  "sessionExpired": "Tu sesión ha expirado. Por favor, inicia sesión nuevamente.",
  "sessionRequired": "Debes iniciar sesión para continuar."
}
```

---

## 6. Implementación de Pantalla Mobile (`app/(auth)/login.tsx`)

A continuación se presenta el componente completo para **Expo Router / React Native** con soporte para:
- Gradiente fluido de fondo con `expo-linear-gradient`.
- Tarjeta estilo glassmorphic con blur (`expo-blur` o fondo translúcido estilizado).
- Iconos vectoriales (`lucide-react-native` o `@expo/vector-icons`).
- Visibilidad alternable de contraseña (Eye / EyeOff).
- Banner de error animado.
- Soporte para `KeyboardAvoidingView` y scroll en pantallas pequeñas.

```tsx
import React, { useState } from 'react';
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
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Mail, Lock, Eye, EyeOff, AlertCircle, Sparkles } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const { login } = useAuth();
  const router = useRouter();

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      setErrorMessage('Por favor completa todos los campos requeridos.');
      return;
    }

    setLoading(true);
    setErrorMessage('');

    try {
      const result = await login(email, password);
      if (result.success) {
        router.replace('/(tabs)');
      } else {
        setErrorMessage(result.error || 'Credenciales inválidas.');
      }
    } catch (err) {
      setErrorMessage('Error de conexión con el servidor.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Fondo Gradiente Oficial VestApp */}
      <LinearGradient
        colors={['#229de3', '#7c3aed', '#a917ee']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />

      {/* Círculos de iluminación difuminados de fondo */}
      <View style={styles.glowTop} />
      <View style={styles.glowBottom} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Tarjeta Flotante Glassmorphic */}
          <View style={styles.glassCard}>
            {/* Logo / Encabezado de Marca */}
            <View style={styles.brandHeader}>
              <View style={styles.logoBadge}>
                <Sparkles size={28} color="#7c3aed" strokeWidth={2.5} />
              </View>
              <Text style={styles.brandTitle}>VestApp</Text>
              <Text style={styles.brandSubtitle}>CRM Inmobiliario</Text>
            </View>

            <View style={styles.welcomeSection}>
              <Text style={styles.loginTitle}>Iniciar Sesión</Text>
              <Text style={styles.loginSubtitle}>
                Por favor ingresa tus credenciales
              </Text>
            </View>

            {/* Banner de Error */}
            {errorMessage ? (
              <View style={styles.errorBanner}>
                <AlertCircle size={18} color="#ef4444" style={styles.errorIcon} />
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            ) : null}

            {/* Formulario */}
            <View style={styles.form}>
              {/* Campo Email */}
              <View style={styles.inputWrapper}>
                <Text style={styles.inputLabel}>Email</Text>
                <View style={styles.inputContainer}>
                  <Mail size={20} color="#64748b" style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="correo@ejemplo.cl"
                    placeholderTextColor="#94a3b8"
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
                <Text style={styles.inputLabel}>Contraseña</Text>
                <View style={styles.inputContainer}>
                  <Lock size={20} color="#64748b" style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="••••••••"
                    placeholderTextColor="#94a3b8"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    editable={!loading}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.eyeButton}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    {showPassword ? (
                      <EyeOff size={20} color="#64748b" />
                    ) : (
                      <Eye size={20} color="#64748b" />
                    )}
                  </TouchableOpacity>
                </View>
              </View>

              {/* Botón Iniciar Sesión con Gradiente */}
              <TouchableOpacity
                style={[styles.loginButtonWrapper, loading && styles.loginButtonDisabled]}
                onPress={handleLogin}
                disabled={loading}
                activeOpacity={0.85}
              >
                <LinearGradient
                  colors={['#7c3aed', '#06b6d4']}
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  glowTop: {
    position: 'absolute',
    top: -60,
    left: -40,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  glowBottom: {
    position: 'absolute',
    bottom: -60,
    right: -40,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(124, 58, 237, 0.35)',
  },
  glassCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderRadius: 24,
    paddingHorizontal: 24,
    paddingVertical: 32,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.6)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.15,
    shadowRadius: 30,
    elevation: 10,
  },
  brandHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  logoBadge: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: '#ede9fe',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  brandTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.5,
  },
  brandSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#7c3aed',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginTop: 2,
  },
  welcomeSection: {
    marginBottom: 20,
  },
  loginTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 4,
  },
  loginSubtitle: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: '500',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 16,
  },
  errorIcon: {
    marginRight: 8,
  },
  errorText: {
    flex: 1,
    color: '#b91c1c',
    fontSize: 13,
    fontWeight: '500',
  },
  form: {
    gap: 16,
  },
  inputWrapper: {
    gap: 6,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: '#0f172a',
  },
  eyeButton: {
    padding: 4,
  },
  loginButtonWrapper: {
    marginTop: 8,
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#7c3aed',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 6,
  },
  loginButtonDisabled: {
    opacity: 0.7,
  },
  loginGradientButton: {
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  loginButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
```

---

## 7. Integración con el Módulo de Chat de Leads

Una vez autenticado exitosamente:

1. El `accessToken` obtenido debe inyectarse en los headers de Axios para REST:
   ```typescript
   apiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`;
   ```
2. El `accessToken` debe pasarse como token de autenticación para el socket en tiempo real:
   ```typescript
   const { messages, sendMessage } = useWebsocketChat({
     backendUrl: config.BACKEND_URL,
     token: auth.token,
     leadId: selectedLead.id,
     waId: selectedLead.waId,
   });
   ```

---

## 8. Checklist de Validación del Login

- [ ] **Ruta correcta:** La llamada apunta a `${BACKEND_URL}/api/auth/login`.
- [ ] **Almacenamiento Seguro:** El token JWT se almacena con `SecureStore` (móvil) o cookies/NextAuth (web).
- [ ] **Manejo de Errores:** Se muestra el mensaje "Credenciales inválidas" ante 401 y feedback si no hay internet.
- [ ] **Estilo Consistente:** Gradiente `#229de3` / `#7c3aed` / `#a917ee`, tarjeta glassmorphic con bordes redondeados y botón con gradiente morado a cian.
- [ ] **Comportamiento de Teclado:** `KeyboardAvoidingView` activo para que el teclado no tape los inputs en iOS/Android.
- [ ] **Visibilidad de Contraseña:** Botón toggle funcional para alternar entre texto oculto y visible.
- [ ] **Persistencia y Redirección:** Si el usuario ya está autenticado, la aplicación redirige automáticamente al Dashboard/Tabs sin volver a solicitar credenciales.
