import { useState, useEffect, type ReactNode } from "react";
import axios from "axios";
import { AuthContext, type User } from "./AuthContext";

const SERVER_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:3000";
const API_URL = `${SERVER_URL.replace(/\/+$/, "")}/api/users`;

type RawUserPayload = Partial<User> & {
  name?: string;
  fullName?: string;
};

type AuthResponse = {
  success: boolean;
  message: string;
  data?: {
    user?: RawUserPayload;
  };
};

type AuthProviderProps = {
  children: ReactNode;
};

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

function normalizeUser(raw: RawUserPayload): User {
  const resolvedName =
    raw.full_name?.trim() ||
    raw.fullName?.trim() ||
    raw.name?.trim() ||
    raw.email?.split("@")[0] ||
    "My Account";

  return {
    ...(raw as User),
    full_name: resolvedName,
  };
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Restore the user's session when the application starts.
  useEffect(() => {
    let active = true;

    const checkAuth = async (): Promise<void> => {
      try {
        const response = await api.get<AuthResponse>("/me");
        const result = response.data;

        if (!active) return;

        if (result.success && result.data?.user) {
          setUser(normalizeUser(result.data.user));
        } else {
          setUser(null);
        }
      } catch (error: unknown) {
        if (!active) return;

        setUser(null);

        if (axios.isAxiosError(error)) {
          console.error(
            "Session restoration failed:",
            error.response?.status,
            error.response?.data ?? error.message,
          );
        } else {
          console.error("Session restoration failed:", error);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void checkAuth();

    return () => {
      active = false;
    };
  }, []);

  // Log in the user.
  const login = async (email: string, password: string): Promise<void> => {
    setLoading(true);

    try {
      const response = await api.post<AuthResponse>("/login", {
        email,
        password,
      });

      const result = response.data;
      const authenticatedUser = result.data?.user;

      if (!result.success || !authenticatedUser) {
        throw new Error(
          result.message ||
            "Login failed: the server response does not contain data.user.",
        );
      }

      setUser(normalizeUser(authenticatedUser));
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        const message =
          error.response?.data?.message ||
          error.message ||
          "Unable to connect to the server.";

        throw new Error(message, { cause: error });
      }

      if (error instanceof Error) {
        throw error;
      }

      throw new Error("An unexpected error occurred.", {
        cause: error,
      });
    } finally {
      setLoading(false);
    }
  };

  // Log out the user.
  const logout = async (): Promise<void> => {
    setLoading(true);

    try {
      await api.post("/logout");
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        return;
      }

      if (axios.isAxiosError(error)) {
        throw new Error(
          error.response?.data?.message ||
            error.message ||
            "Unable to log out.",
          { cause: error },
        );
      }

      if (error instanceof Error) {
        throw error;
      }

      throw new Error("An unexpected error occurred.", {
        cause: error,
      });
    } finally {
      setUser(null);
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: user !== null,
        loading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
