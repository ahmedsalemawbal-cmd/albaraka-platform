import type { AppModule, AppRole, Session } from '@albaraka/shared';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { data } from '@/lib/data';
import { queryClient } from '@/lib/query';

export type Action = 'read' | 'create' | 'update' | 'delete';

export interface Profile {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  job_title: string | null;
  avatar_path: string | null;
  is_active: boolean;
}

export interface Access {
  profile: Profile | null;
  roles: AppRole[];
  permissions: Record<AppModule, Record<Action, boolean>>;
}

type Status = 'loading' | 'signed-out' | 'signed-in' | 'no-access';

interface AuthValue {
  status: Status;
  session: Session | null;
  access: Access | null;
  can: (module: AppModule, action?: Action) => boolean;
  hasRole: (...roles: AppRole[]) => boolean;
  signIn: (email: string, password: string, options?: { remember?: boolean }) => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [session, setSession] = useState<Session | null>(null);
  const [access, setAccess] = useState<Access | null>(null);

  const load = useCallback(async (next: Session | null) => {
    setSession(next);
    if (!next) {
      setAccess(null);
      setStatus('signed-out');
      queryClient.clear();
      return;
    }
    try {
      const result = await data().rpc<Access | null>('my_access');
      setAccess(result);
      setStatus(result?.profile?.is_active && result.roles.length > 0 ? 'signed-in' : 'no-access');
    } catch {
      setAccess(null);
      setStatus('no-access');
    }
  }, []);

  useEffect(() => {
    let active = true;
    void data()
      .auth.getSession()
      .then((s) => {
        if (active) void load(s);
      });
    const unsubscribe = data().auth.onChange((s) => {
      if (active) void load(s);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [load]);

  const value = useMemo<AuthValue>(
    () => ({
      status,
      session,
      access,
      can: (module, action = 'read') => Boolean(access?.permissions?.[module]?.[action]),
      hasRole: (...roles) => Boolean(access?.roles.some((r) => roles.includes(r))),
      signIn: async (email, password, options) => {
        await data().auth.signIn(email, password, options);
        await load(await data().auth.getSession());
      },
      signOut: async () => {
        await data().auth.signOut();
        await load(null);
      },
      refresh: async () => load(await data().auth.getSession()),
    }),
    [status, session, access, load],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth خارج AuthProvider');
  return ctx;
}
