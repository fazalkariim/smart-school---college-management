"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { clearAccessToken, login as apiLogin, logout as apiLogout, refreshSession, setSessionExpiredHandler } from "./api";
import type { SessionUser } from "./types";

type AuthState =
  | { status: "loading"; user: null }
  | { status: "anonymous"; user: null }
  | { status: "authenticated"; user: SessionUser };

interface AuthContextValue {
  state: AuthState;
  signIn: (input: { schoolCode?: string; email: string; password: string }) => Promise<SessionUser>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<AuthState>({ status: "loading", user: null });

  // Page khulne par refresh cookie se session wapas lete hain (access token sirf memory me hota hai).
  useEffect(() => {
    let cancelled = false;
    void refreshSession().then((session) => {
      if (cancelled) return;
      setState(session ? { status: "authenticated", user: session.user } : { status: "anonymous", user: null });
    });
    setSessionExpiredHandler(() => {
      queryClient.clear();
      setState({ status: "anonymous", user: null });
    });
    return () => {
      cancelled = true;
      setSessionExpiredHandler(null);
    };
  }, [queryClient]);

  const signIn = useCallback<AuthContextValue["signIn"]>(
    async (input) => {
      const session = await apiLogin(input);
      // Pehle user ka cached data kisi aur ko na dikhe
      queryClient.clear();
      setState({ status: "authenticated", user: session.user });
      return session.user;
    },
    [queryClient],
  );

  const signOut = useCallback(async () => {
    try {
      await apiLogout();
    } finally {
      clearAccessToken();
      queryClient.clear();
      setState({ status: "anonymous", user: null });
    }
  }, [queryClient]);

  const value = useMemo(() => ({ state, signIn, signOut }), [state, signIn, signOut]);
  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
