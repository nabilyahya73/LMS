import { createContext } from "react";

export type UserRole = "ADMIN" | "STUDENT" | "TEACHER";

export type User = {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
};

export type AuthContextType = {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined,
);
