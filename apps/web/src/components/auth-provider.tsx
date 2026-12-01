"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  clearSession, getAccessToken, getSessionUser, refreshSession as refreshBffSession,
  setSession as publishSession, subscribeSession,
} from "@/lib/auth-session";

type User = { id: string; email: string; profile: { displayName: string; avatarUrl: string | null } | null };
type AuthContextValue = {
  accessToken: string | null;
  user: User | null;
  loading: boolean;
  setSession: (accessToken: string, user: User) => void;
  refreshAccessToken: () => Promise<string | null>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [accessToken, setAccessToken] = useState<string | null>(getAccessToken());
  const [user, setUser] = useState<User | null>(getSessionUser());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const sync = () => {
      setAccessToken(getAccessToken());
      setUser(getSessionUser());
    };
    const unsubscribe = subscribeSession(sync);
    refreshBffSession().finally(() => setLoading(false));
    return unsubscribe;
  }, []);

  const setAuthSession = useCallback((token: string, nextUser: User) => {
    publishSession({ accessToken: token, user: nextUser });
  }, []);

  const refreshAccessToken = useCallback(async () => {
    const session = await refreshBffSession();
    return session?.accessToken ?? null;
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch("/api/bff/auth/logout", { method: "POST", credentials: "same-origin" });
    } finally {
      clearSession();
    }
  }, []);

  const value = useMemo(() => ({
    accessToken, user, loading, setSession: setAuthSession, refreshAccessToken, logout,
  }), [accessToken, user, loading, setAuthSession, refreshAccessToken, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
