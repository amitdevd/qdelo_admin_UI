import React, { createContext, useContext, useMemo, useState } from 'react';
import { Platform } from 'react-native';

export type Role = 'admin' | 'subadmin';
export type User = { name: string; email: string; role: Role };

interface AuthState {
  user: User | null;
  signIn: (email: string) => void;
  signOut: () => void;
}

const KEY = 'adui.admin.session';
const Ctx = createContext<AuthState>({ user: null, signIn: () => {}, signOut: () => {} });

// Web keeps the session across refreshes. On native, swap this for expo-secure-store holding your real token.
const store = {
  get(): User | null {
    if (Platform.OS !== 'web') return null;
    try {
      const raw = globalThis.localStorage?.getItem(KEY);
      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  },
  set(u: User | null) {
    if (Platform.OS !== 'web') return;
    try {
      if (u) globalThis.localStorage?.setItem(KEY, JSON.stringify(u));
      else globalThis.localStorage?.removeItem(KEY);
    } catch {
      /* storage unavailable */
    }
  },
};

/** Demo session. Replace signIn with the real login API (email + password → token). */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() => store.get());
  const value = useMemo(
    () => ({
      user,
      signIn: (email: string) => {
        const u: User = { name: 'AD_UI Admin', email, role: 'admin' };
        store.set(u);
        setUser(u);
      },
      signOut: () => {
        store.set(null);
        setUser(null);
      },
    }),
    [user],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
