import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { createClient, type Client } from './api';
import { syncHealthIfDue } from './health-sync';
import { flush } from './queue';
import { loadSession, saveSession, type Session } from './session';

type AuthState = {
  ready: boolean;
  session: Session | null;
  client: Client | null;
  signIn: (s: Session) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    loadSession()
      .then(setSession)
      .finally(() => setReady(true));
  }, []);

  const client = useMemo(() => (session ? createClient(session) : null), [session]);

  // Replay anything logged offline, and pull Apple Health, at start-up and whenever the app
  // comes back to the front.
  useEffect(() => {
    if (!client) return;
    const wake = () => {
      flush(client);
      syncHealthIfDue(client);
    };
    wake();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') wake();
    });
    return () => sub.remove();
  }, [client]);

  const signIn = useCallback(async (s: Session) => {
    await saveSession(s);
    setSession(s);
  }, []);
  const signOut = useCallback(async () => {
    await saveSession(null);
    setSession(null);
  }, []);

  return (
    <AuthContext value={{ ready, session, client, signIn, signOut }}>{children}</AuthContext>
  );
}

export function useAuth() {
  const ctx = use(AuthContext);
  if (!ctx) throw new Error('useAuth outside AuthProvider');
  return ctx;
}

/** For screens behind sign-in: the API client is always there. */
export function useClient(): Client {
  const { client } = useAuth();
  if (!client) throw new Error('Not signed in');
  return client;
}
