import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { authRepository } from '../services/repositories/authRepository';
import type { FirestoreProfile } from '../types';

export type AuthUser = { id: string; email: string };

type AuthState = {
  user: AuthUser | null;
  profile: FirestoreProfile | null;
  initializing: boolean;
  loading: boolean;
  error: string | null;
};

type AuthContextValue = AuthState & {
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, displayName?: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  clearError: () => void;
};

const INITIALIZING_DELAY_MS = 150;

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<FirestoreProfile | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const initializingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadProfile = useCallback(async (uid: string) => {
    const result = await authRepository.getUserProfile(uid);
    if (result.success && result.data) setProfile(result.data);
    else setProfile(null);
  }, []);

  useEffect(() => {
    const clearInitializingTimeout = () => {
      if (initializingTimeoutRef.current) {
        clearTimeout(initializingTimeoutRef.current);
        initializingTimeoutRef.current = null;
      }
    };

    const unsubscribe = authRepository.subscribeToAuthState(async (authUser) => {
      setUser(authUser);
      if (authUser) {
        clearInitializingTimeout();
        setInitializing(false);
        await loadProfile(authUser.id);
      } else {
        setProfile(null);
        clearInitializingTimeout();
        initializingTimeoutRef.current = setTimeout(() => setInitializing(false), INITIALIZING_DELAY_MS);
      }
    });

    return () => {
      clearInitializingTimeout();
      unsubscribe();
    };
  }, [loadProfile]);

  const signIn = useCallback(async (email: string, password: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await authRepository.login(email, password);
      if (!result.success) {
        setError(result.error);
        return;
      }
      setUser(result.data.user);
      await loadProfile(result.data.user.id);
    } finally {
      setLoading(false);
    }
  }, [loadProfile]);

  const signUp = useCallback(async (email: string, password: string, displayName?: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await authRepository.signup(email, password, displayName);
      if (!result.success) {
        setError(result.error);
        return;
      }
      setUser(result.data.user);
      await loadProfile(result.data.user.id);
    } finally {
      setLoading(false);
    }
  }, [loadProfile]);

  const signOut = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await authRepository.logout();
      if (result.success) {
        setUser(null);
        setProfile(null);
      } else {
        setError(result.error);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Logout failed');
    } finally {
      setLoading(false);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const refreshProfile = useCallback(async () => {
    const u = authRepository.getCurrentUser();
    if (u) await loadProfile(u.id);
  }, [loadProfile]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      initializing,
      loading,
      error,
      signIn,
      signUp,
      signOut,
      refreshProfile,
      clearError,
    }),
    [user, profile, initializing, loading, error, signIn, signUp, signOut, refreshProfile, clearError]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
