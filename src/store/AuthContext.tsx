import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  ApiError,
  TOKEN_STORAGE_KEY,
  registerSessionExpiredHandler,
  resetSessionExpiryGuard,
} from '../services/apiClient';
import { authService } from '../services/authService';
import { useToast } from './ToastContext';
import type { UserDto } from '../types';
import { appLockStorage } from '../utilities/appLock';

const USER_CACHE_KEY = 'intellifile_auth_user';

interface AuthContextValue {
  user: UserDto | null;
  token: string | null;
  isHydrating: boolean;
  isAppLocked: boolean;
  setSession: (user: UserDto, token: string) => void;
  updateUser: (user: UserDto) => void;
  refreshUser: () => Promise<void>;
  clearSession: () => void;
  unlockApp: (pin: string) => boolean;
  lockApp: () => void;
  syncLockState: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readCachedUser(): UserDto | null {
  try {
    const raw = localStorage.getItem(USER_CACHE_KEY);
    return raw ? (JSON.parse(raw) as UserDto) : null;
  } catch {
    return null;
  }
}

/**
 * Provides authenticated user session, startup profile hydration, and App Lock state.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { showToast } = useToast();
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUser] = useState<UserDto | null>(() =>
    localStorage.getItem(TOKEN_STORAGE_KEY) ? readCachedUser() : null
  );
  const [isHydrating, setIsHydrating] = useState<boolean>(() =>
    Boolean(localStorage.getItem(TOKEN_STORAGE_KEY))
  );
  const [isAppLocked, setIsAppLocked] = useState<boolean>(
    () => Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)) && !appLockStorage.isSessionUnlocked()
  );

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_CACHE_KEY);
    setToken(null);
    setUser(null);
    setIsAppLocked(false);
  }, []);

  const setSession = useCallback((nextUser: UserDto, nextToken: string) => {
    resetSessionExpiryGuard();
    localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    localStorage.setItem(USER_CACHE_KEY, JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
    setIsAppLocked(!appLockStorage.isSessionUnlocked());
  }, []);

  const updateUser = useCallback((nextUser: UserDto) => {
    localStorage.setItem(USER_CACHE_KEY, JSON.stringify(nextUser));
    setUser(nextUser);
  }, []);

  const refreshUser = useCallback(async () => {
    const activeToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!activeToken) {
      clearSession();
      setIsHydrating(false);
      return;
    }

    try {
      const freshProfile = await authService.getProfile(user?.id);
      localStorage.setItem(USER_CACHE_KEY, JSON.stringify(freshProfile));
      setUser(freshProfile);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 404)) {
        clearSession();
      } else if (!readCachedUser()) {
        clearSession();
      }
    } finally {
      setIsHydrating(false);
    }
  }, [clearSession, user?.id]);

  useEffect(() => {
    const unregister = registerSessionExpiredHandler((reason) => {
      clearSession();
      showToast({
        title: 'Session Expired',
        description: reason,
        variant: 'warning',
      });
    });

    const handleStorageSync = (event: StorageEvent) => {
      if (event.key === TOKEN_STORAGE_KEY && !event.newValue) {
        clearSession();
      }
    };
    window.addEventListener('storage', handleStorageSync);

    return () => {
      unregister();
      window.removeEventListener('storage', handleStorageSync);
    };
  }, [clearSession, showToast]);

  useEffect(() => {
    if (!token) {
      setIsHydrating(false);
      return;
    }
    void refreshUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const unlockApp = useCallback((pin: string) => {
    const ok = appLockStorage.verifyPin(pin);
    if (ok) {
      setIsAppLocked(false);
    }
    return ok;
  }, []);

  const lockApp = useCallback(() => {
    if (appLockStorage.isEnabled()) {
      appLockStorage.lockNow();
      setIsAppLocked(true);
    }
  }, []);

  const syncLockState = useCallback(() => {
    setIsAppLocked(Boolean(token) && !appLockStorage.isSessionUnlocked());
  }, [token]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isHydrating,
        isAppLocked,
        setSession,
        updateUser,
        refreshUser,
        clearSession,
        unlockApp,
        lockApp,
        syncLockState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthStore() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuthStore must be used inside AuthProvider');
  return ctx;
}
