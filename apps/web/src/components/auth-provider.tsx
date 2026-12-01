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
  sessionError: string | null;
  retrySession: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [accessToken, setAccessToken] = useState<string | null>(getAccessToken());
  const [user, setUser] = useState<User | null>(getSessionUser());
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      setAccessToken(getAccessToken());
      setUser(getSessionUser());
    };
    const unsubscribe = subscribeSession(sync);
    refreshBffSession().then(() => setSessionError(null)).catch(() => setSessionError("Your session could not be checked. Check your connection and retry.")).finally(() => setLoading(false));
    return unsubscribe;
  }, []);

  const setAuthSession = useCallback((token: string, nextUser: User) => {
    setSessionError(null);
    publishSession({ accessToken: token, user: nextUser });
  }, []);

  const refreshAccessToken = useCallback(async () => {
    const session = await refreshBffSession();
    return session?.accessToken ?? null;
  }, []);

  const retrySession = useCallback(async () => {
    setLoading(true);
    try { await refreshBffSession(); setSessionError(null); }
    catch { setSessionError("Your session could not be checked. Check your connection and retry."); }
    finally { setLoading(false); }
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch("/api/bff/auth/logout", { method: "POST", credentials: "same-origin" });
    } finally {
      clearSession();
    }
  }, []);

  const value = useMemo(() => ({
    accessToken, user, loading, setSession: setAuthSession, refreshAccessToken, logout, sessionError, retrySession,
  }), [accessToken, user, loading, setAuthSession, refreshAccessToken, logout, sessionError, retrySession]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
