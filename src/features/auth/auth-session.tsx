import { createContext, useCallback, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import * as SecureStore from 'expo-secure-store';
import { request } from './services/auth-api';
import type { AuthResult } from './types/auth.types';

type AuthSessionContextValue = {
  session: AuthResult | null;
  ready: boolean;
  setSession: (session: AuthResult | null) => void;
  signOut: () => Promise<void>;
};

const AuthSessionContext = createContext<AuthSessionContextValue | null>(null);

export function AuthSessionProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<AuthResult | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    const restoreSession = async () => {
      try {
        const token = await SecureStore.getItemAsync('ktutor_access_token');
        if (!token) return;
        const result = await request<AuthResult['user']>('/auth/me', undefined, token);
        if (active) setSession({ accessToken: token, user: result.data });
      } catch {
        await SecureStore.deleteItemAsync('ktutor_access_token');
      } finally {
        if (active) setReady(true);
      }
    };
    void restoreSession();
    return () => { active = false; };
  }, []);

  const signOut = useCallback(async () => {
    await SecureStore.deleteItemAsync('ktutor_access_token');
    setSession(null);
  }, []);

  return <AuthSessionContext.Provider value={{ session, ready, setSession, signOut }}>{children}</AuthSessionContext.Provider>;
}

export function useAuthSession() {
  const context = useContext(AuthSessionContext);
  if (!context) throw new Error('useAuthSession must be used inside AuthSessionProvider');
  return context;
}
