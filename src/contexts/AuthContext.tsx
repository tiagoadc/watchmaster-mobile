import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User as SupabaseUser } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import { supabase } from '../integrations/supabase/client';
import {
  createSessionFromAuthUrl,
  isAuthCallbackUrl,
  isPasswordRecoveryUrl,
} from '../lib/authDeepLink';
import { signInWithOAuthProvider, type OAuthProvider } from '../lib/oauthAuth';

const SCHEMA_CACHE_MISSING_COLUMN = 'PGRST204';
const POSTGRES_UNDEFINED_COLUMN = '42703';

const isMissingColumnError = (code: string) =>
  code === SCHEMA_CACHE_MISSING_COLUMN || code === POSTGRES_UNDEFINED_COLUMN;

export type Profile = {
  id: string;
  email: string | null;
  avatar_url: string | null;
  name?: string | null;
  nickname?: string | null;
  username?: string | null;
  gender?: 'male' | 'female' | 'other' | null;
  is_public?: boolean | null;
  is_admin?: boolean | null;
};

interface AuthContextType {
  user: SupabaseUser | null;
  session: Session | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  profile: Profile | null;
  needsPasswordUpdate: boolean;
  refreshProfile: () => Promise<void>;
  clearPasswordRecovery: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  signInWithOAuth: (provider: OAuthProvider) => Promise<void>;
  signup: (
    email: string,
    password: string,
    metadata?: {
      name?: string;
      nickname?: string;
      username?: string;
      gender?: 'male' | 'female' | 'other';
      is_public?: boolean;
    },
  ) => Promise<{ needsEmailConfirmation: boolean }>;
  logout: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [needsPasswordUpdate, setNeedsPasswordUpdate] = useState(false);

  const fetchProfile = async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select(
        'id, email, avatar_url, name, nickname, username, gender, is_public, is_admin',
      )
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      const code = 'code' in error ? String(error.code) : '';
      if (isMissingColumnError(code)) {
        const fallback = await supabase
          .from('profiles')
          .select('id, email, avatar_url, nickname, is_public, is_admin')
          .eq('id', userId)
          .maybeSingle();
        if (fallback.error) {
          console.warn('[auth] fetchProfile fallback error:', fallback.error);
          return;
        }
        setProfile((fallback.data ?? null) as Profile | null);
        return;
      }
      console.warn('[auth] fetchProfile error:', error);
      return;
    }

    setProfile((data ?? null) as Profile | null);
  };

  const refreshProfile = async () => {
    const userId = session?.user?.id ?? user?.id;
    if (!userId) {
      setProfile(null);
      return;
    }
    await fetchProfile(userId);
  };

  const processAuthUrl = async (url: string | null) => {
    if (!url || !isAuthCallbackUrl(url)) return;

    try {
      const result = await createSessionFromAuthUrl(url);
      if (result.type === 'recovery' || isPasswordRecoveryUrl(url)) {
        setNeedsPasswordUpdate(true);
      }
    } catch (err) {
      console.warn('[auth] deep link error:', err);
    }
  };

  useEffect(() => {
    let isMounted = true;

    void Linking.getInitialURL().then(processAuthUrl);
    const linkSubscription = Linking.addEventListener('url', ({ url }) => {
      void processAuthUrl(url);
    });

    async function bootstrap() {
      setIsLoading(true);

      const { data, error } = await supabase.auth.getSession();
      if (error) {
        console.error('[auth] getSession error:', error);
      }

      if (!isMounted) return;
      setSession(data.session ?? null);
      setUser(data.session?.user ?? null);
      setIsLoading(false);

      if (data.session?.user?.id) {
        void fetchProfile(data.session.user.id);
      } else {
        setProfile(null);
      }
    }

    bootstrap();

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (event, newSession) => {
        if (!isMounted) return;
        setSession(newSession);
        setUser(newSession?.user ?? null);
        setIsLoading(false);

        if (event === 'PASSWORD_RECOVERY') {
          setNeedsPasswordUpdate(true);
        }

        if (newSession?.user?.id) {
          void fetchProfile(newSession.user.id);
        } else {
          setProfile(null);
        }
      },
    );

    return () => {
      isMounted = false;
      linkSubscription.remove();
      subscription.subscription.unsubscribe();
    };
  }, []);

  const isAuthenticated = useMemo(() => !!session?.user, [session]);
  const isAdmin = useMemo(() => profile?.is_admin === true, [profile?.is_admin]);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (!error) {
      setSession(data.session ?? null);
      setUser(data.user ?? data.session?.user ?? null);
      if (data.session?.user?.id) void fetchProfile(data.session.user.id);
    }
    setIsLoading(false);
    if (error) throw error;
  };

  const signInWithOAuth = async (provider: OAuthProvider) => {
    setIsLoading(true);
    try {
      await signInWithOAuthProvider(provider);
    } finally {
      setIsLoading(false);
    }
  };

  const signup = async (
    email: string,
    password: string,
    metadata?: {
      name?: string;
      nickname?: string;
      username?: string;
      gender?: 'male' | 'female' | 'other';
      is_public?: boolean;
    },
  ) => {
    setIsLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: metadata },
    });
    if (!error) {
      setSession(data.session ?? null);
      setUser(data.user ?? data.session?.user ?? null);
      if (data.session?.user?.id) void fetchProfile(data.session.user.id);
    }
    setIsLoading(false);
    if (error) throw error;

    const needsEmailConfirmation = !data.session;
    return { needsEmailConfirmation };
  };

  const logout = async () => {
    setIsLoading(true);
    const { error } = await supabase.auth.signOut();
    setNeedsPasswordUpdate(false);
    setIsLoading(false);
    if (error) throw error;
  };

  const deleteAccount = async () => {
    const { error } = await supabase.rpc('delete_own_account' as never);
    if (error) {
      const { error: fnError } = await supabase.functions.invoke('delete-account', {
        method: 'POST',
      });
      if (fnError) throw fnError;
    }
    try {
      await supabase.auth.signOut();
    } catch {
      // A sessão já deixa de valer depois da exclusão.
    }
    setNeedsPasswordUpdate(false);
    setSession(null);
    setUser(null);
    setProfile(null);
  };

  const clearPasswordRecovery = async () => {
    setNeedsPasswordUpdate(false);
    await supabase.auth.signOut();
    setSession(null);
    setUser(null);
    setProfile(null);
  };

  const resetPassword = async (email: string) => {
    const redirectTo = Linking.createURL('update-password');
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo,
    });
    if (error) throw error;
  };

  const updatePassword = async (newPassword: string) => {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
    setNeedsPasswordUpdate(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        isLoading,
        isAuthenticated,
        isAdmin,
        profile,
        needsPasswordUpdate,
        refreshProfile,
        clearPasswordRecovery,
        login,
        signInWithOAuth,
        signup,
        logout,
        deleteAccount,
        resetPassword,
        updatePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
