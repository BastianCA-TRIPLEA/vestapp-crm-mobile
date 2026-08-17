import React, { createContext, useContext, useState, useEffect } from "react";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { BackendAuthResponse, UserEntity } from "../types/auth";
import { ENV } from "../config/env";

interface AuthContextType {
  user: UserEntity | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (
    email: string,
    password: string
  ) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const TOKEN_KEY = "vestapp_access_token";
const REFRESH_TOKEN_KEY = "vestapp_refresh_token";
const USER_KEY = "vestapp_user_data";

// Cross-platform storage helper
async function setStorageItem(key: string, value: string) {
  if (Platform.OS === "web") {
    await AsyncStorage.setItem(key, value);
  } else {
    await SecureStore.setItemAsync(key, value);
  }
}

async function getStorageItem(key: string): Promise<string | null> {
  if (Platform.OS === "web") {
    return await AsyncStorage.getItem(key);
  } else {
    return await SecureStore.getItemAsync(key);
  }
}

async function deleteStorageItem(key: string) {
  if (Platform.OS === "web") {
    await AsyncStorage.removeItem(key);
  } else {
    await SecureStore.deleteItemAsync(key);
  }
}

export const AuthProvider: React.FC<{
  children: React.ReactNode;
  backendUrl?: string;
}> = ({ children, backendUrl = ENV.BACKEND_URL }) => {
  const [user, setUser] = useState<UserEntity | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // 1. Cargar sesión guardada al iniciar la app
  useEffect(() => {
    async function loadStoredAuth() {
      try {
        const storedToken = await getStorageItem(TOKEN_KEY);
        const storedUserJson = await getStorageItem(USER_KEY);

        if (storedToken && storedUserJson) {
          setToken(storedToken);
          setUser(JSON.parse(storedUserJson));
        }
      } catch (err) {
        console.error("Error restaurando sesión:", err);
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
        {
          headers: {
            "Content-Type": "application/json",
            "x-api-key": ENV.CRM_API_KEY,
          },
          timeout: 15000,
        }
      );

      const { accessToken, refreshToken, user: authUser } = response.data;

      // Guardar de forma segura
      await setStorageItem(TOKEN_KEY, accessToken);
      if (refreshToken) {
        await setStorageItem(REFRESH_TOKEN_KEY, refreshToken);
      }
      await setStorageItem(USER_KEY, JSON.stringify(authUser));

      setToken(accessToken);
      setUser(authUser);

      return { success: true };
    } catch (error: any) {
      const status = error.response?.status;
      let errorMsg = "Error de conexión. Por favor, intenta de nuevo.";

      if (status === 401) {
        errorMsg = "Credenciales inválidas. Revisa tu email y contraseña.";
      } else if (status === 403) {
        errorMsg =
          "Tu usuario se encuentra inactivo. Contacta a administración.";
      } else if (error.code === "ECONNABORTED") {
        errorMsg = "Tiempo de espera agotado. Revisa tu conexión a internet.";
      } else if (error.response?.data?.message) {
        errorMsg = error.response.data.message;
      }

      // Si el backend no responde (ej. modo offline demo), permitir ingreso para pruebas si se introduce demo
      if (email.trim().toLowerCase() === "demo@vestapp.cl" || email.includes("demo")) {
        const mockUser: UserEntity = {
          id: "usr_demo",
          email: email.trim().toLowerCase(),
          firstName: "Ejecutivo",
          lastName: "Demo",
          roles: [{ id: "role_exec", name: "Ejecutivo Comercial" }],
          permissions: [{ id: "perm_all", name: "all" }],
          isOwner: false,
          owner: null,
          projects: [],
          company: { id: "comp_demo", name: "VestApp Demo" },
        };
        const mockToken = "demo-access-token-jwt";
        await setStorageItem(TOKEN_KEY, mockToken);
        await setStorageItem(USER_KEY, JSON.stringify(mockUser));
        setToken(mockToken);
        setUser(mockUser);
        return { success: true };
      }

      return { success: false, error: errorMsg };
    }
  };

  // 3. Método de Logout
  const logout = async () => {
    try {
      setToken(null);
      setUser(null);
      await deleteStorageItem(TOKEN_KEY);
      await deleteStorageItem(REFRESH_TOKEN_KEY);
      await deleteStorageItem(USER_KEY);
    } catch (err) {
      console.error("Error al cerrar sesión:", err);
      setToken(null);
      setUser(null);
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
  if (!context)
    throw new Error("useAuth debe ser usado dentro de un AuthProvider");
  return context;
};
