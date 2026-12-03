"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { login as apiLogin } from "@/lib/api";

const STORAGE_KEY = "ff-auth";

interface StoredToken {
  token: string;
  expiresAt: number; // milliseconds since epoch
}

interface AuthContextValue {
  /** The JWT, or null when not logged in. */
  token: string | null;
  /** False until the token has been read from localStorage. */
  ready: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredToken(): string | null {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as StoredToken | null;
    if (stored && stored.expiresAt > Date.now()) return stored.token;
  } catch {
    // Ignore broken or unavailable storage.
  }
  return null;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // localStorage only exists in the browser, so it is read after the first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToken(readStoredToken());
    setReady(true);
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const response = await apiLogin(username, password);
    const stored: StoredToken = {
      token: response.access_token,
      expiresAt: Date.now() + response.expires_in * 1000,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
    setToken(response.access_token);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setToken(null);
  }, []);

  const value = useMemo(() => ({ token, ready, login, logout }), [token, ready, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
  return context;
}
