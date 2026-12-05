"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { apiFetch, registerAuthExpiredHandler } from "@/lib/api/client";
import { clearToken, getToken, setToken } from "@/lib/auth/token-storage";
import type { AuthResponse, User } from "@/lib/types/api";
import type { LoginValues, RegisterValues } from "@/lib/validation/auth";

type AuthStatus = "loading" | "authenticated" | "unauthenticated";
type AuthContextValue = {
  user: User | null;
  status: AuthStatus;
  login: (values: LoginValues) => Promise<void>;
  register: (values: RegisterValues) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);
const userQueryKey = ["auth", "me"];

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [hydrated, setHydrated] = useState(false);
  const [hasToken, setHasToken] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setHasToken(Boolean(getToken()));
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const meQuery = useQuery({
    queryKey: userQueryKey,
    queryFn: () => apiFetch<User>("/auth/me"),
    enabled: hydrated && hasToken,
    staleTime: 30_000,
  });

  const expireSession = useCallback(() => {
    clearToken();
    setHasToken(false);
    queryClient.removeQueries({ queryKey: userQueryKey });
    toast.error("Your session expired. Please sign in again.");
    router.push("/login");
  }, [queryClient, router]);

  useEffect(() => registerAuthExpiredHandler(expireSession), [expireSession]);

  const loginMutation = useMutation({
    mutationFn: (values: LoginValues) => apiFetch<AuthResponse>("/auth/login", { method: "POST", body: values, auth: false }),
    onSuccess: (result) => {
      if (!result) return;
      setToken(result.accessToken);
      setHasToken(true);
      queryClient.setQueryData(userQueryKey, result.user);
      router.push("/tasks");
    },
  });

  const registerMutation = useMutation({
    mutationFn: (values: RegisterValues) => apiFetch<AuthResponse>("/auth/register", { method: "POST", body: values, auth: false }),
    onSuccess: (result) => {
      if (!result) return;
      setToken(result.accessToken);
      setHasToken(true);
      queryClient.setQueryData(userQueryKey, result.user);
      router.push("/tasks");
    },
  });

  const login = useCallback(async (values: LoginValues) => { await loginMutation.mutateAsync(values); }, [loginMutation]);
  const register = useCallback(async (values: RegisterValues) => { await registerMutation.mutateAsync(values); }, [registerMutation]);
  const logout = useCallback(() => {
    clearToken();
    setHasToken(false);
    queryClient.clear();
    router.push("/login");
  }, [queryClient, router]);

  const value = useMemo<AuthContextValue>(() => ({
    user: meQuery.data ?? null,
    status: !hydrated || (hasToken && meQuery.isPending) ? "loading" : meQuery.data ? "authenticated" : "unauthenticated",
    login,
    register,
    logout,
  }), [hasToken, hydrated, login, logout, meQuery.data, meQuery.isPending, register]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
