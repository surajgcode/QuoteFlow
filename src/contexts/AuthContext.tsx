import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, logSupabaseError, supabase } from '../lib/supabase';
import type { Business, Profile } from '../types';

const pendingWorkspaceLoads = new Map<string, Promise<void>>();

interface AuthContextType {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  business: Business | null;
  workspaceError: string | null;
  quotationCount: number;
  loading: boolean;
  isConfigured: boolean;
  refreshProfile: () => Promise<void>;
  refreshBusiness: () => Promise<void>;
  refreshQuotationCount: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (
    email: string,
    password: string,
    metadata: Record<string, string>
  ) => Promise<{ error: Error | null; needsEmailConfirmation?: boolean }>;
  signInWithGoogle: () => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: Error | null }>;
  updatePassword: (password: string) => Promise<{ error: Error | null }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [business, setBusiness] = useState<Business | null>(null);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [quotationCount, setQuotationCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const activeUserId = useRef<string | null>(null);

  const loadWorkspaceForUser = useCallback((u: User): Promise<void> => {
    const pendingLoad = pendingWorkspaceLoads.get(u.id);
    if (pendingLoad) return pendingLoad;

    const request = (async () => {
      setWorkspaceError(null);

      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', u.id)
        .maybeSingle();
      if (profileError) logSupabaseError('load profile', profileError);

      const businessQuery = await supabase
        .from('businesses')
        .select('*')
        .eq('user_id', u.id)
        .order('created_at', { ascending: true })
        .limit(1)
        .maybeSingle();

      if (businessQuery.error) {
        logSupabaseError('load business by authenticated user ID', businessQuery.error);
        if (activeUserId.current === u.id) {
          setProfile((profileData as Profile | null) ?? null);
          setBusiness(null);
          setWorkspaceError('Business workspace could not be loaded. Check the Supabase businesses table and its SELECT policy.');
        }
        return;
      }

      let bizData = businessQuery.data as Business | null;
      console.info('[QuoteFlow diagnostics] Business lookup', {
        userId: u.id,
        found: Boolean(bizData),
        businessId: bizData?.id ?? null,
        ownerMatchesUser: bizData?.user_id === u.id,
      });

      const displayName =
        (u.user_metadata?.name as string) ||
        (u.user_metadata?.full_name as string) ||
        u.email?.split('@')[0] ||
        'User';

      if (!bizData) {
        console.warn('[QuoteFlow diagnostics] No business exists for authenticated user', { userId: u.id });
        const { data: createdBiz, error: createBusinessError } = await supabase
          .from('businesses')
          .insert({
            user_id: u.id,
            name: (u.user_metadata?.business_name as string) || `${displayName}'s Business`,
            country: (u.user_metadata?.country as string) || 'India',
            phone: (u.user_metadata?.phone as string) || '',
            email: u.email ?? '',
          })
          .select()
          .maybeSingle();

        if (createBusinessError) {
          logSupabaseError('create missing business workspace', createBusinessError);
          const { data: existingBusiness, error: retryError } = await supabase
            .from('businesses')
            .select('*')
            .eq('user_id', u.id)
            .order('created_at', { ascending: true })
            .limit(1)
            .maybeSingle();

          if (retryError) logSupabaseError('retry business lookup after create failure', retryError);
          bizData = (existingBusiness as Business | null) ?? null;
        } else {
          bizData = (createdBiz as Business | null) ?? null;
        }
      }

      let profData = profileData as Profile | null;
      if (profileError) {
        profData = null;
      } else if (!profData) {
        const { data: createdProfile, error } = await supabase
          .from('profiles')
          .upsert({
            id: u.id,
            default_business_id: bizData?.id ?? null,
            name: displayName,
            email: u.email ?? '',
            phone: (u.user_metadata?.phone as string) || '',
            country: (u.user_metadata?.country as string) || 'India',
          })
          .select()
          .maybeSingle();
        if (error) logSupabaseError('create missing profile', error);
        profData = (createdProfile as Profile | null) ?? null;
      } else if (!profData.default_business_id && bizData?.id) {
        const { data: updatedProfile, error } = await supabase
          .from('profiles')
          .update({ default_business_id: bizData.id })
          .eq('id', u.id)
          .select()
          .maybeSingle();
        if (error) logSupabaseError('set profile default business', error);
        if (updatedProfile) profData = updatedProfile as Profile;
      }

      if (activeUserId.current !== u.id) return;

      setProfile(profData);
      setBusiness(bizData);
      setWorkspaceError(
        bizData ? null : 'No business workspace is available. Confirm that the signup trigger and Supabase migrations are installed.'
      );
      if (!bizData) {
        console.error('[QuoteFlow diagnostics] Business workspace is missing after lookup/bootstrap', { userId: u.id });
        setQuotationCount(0);
        return;
      }

      const { count, error: countError } = await supabase
        .from('quotations')
        .select('*', { count: 'exact', head: true })
        .eq('business_id', bizData.id);
      if (countError) logSupabaseError('load quotation count', countError);
      if (activeUserId.current === u.id) setQuotationCount(count ?? 0);
    })();

    pendingWorkspaceLoads.set(u.id, request);
    return request.finally(() => {
      if (pendingWorkspaceLoads.get(u.id) === request) pendingWorkspaceLoads.delete(u.id);
    });
  }, []);

  const refreshQuotationCount = useCallback(async () => {
    if (!isSupabaseConfigured || !session?.user || !business?.id) {
      setQuotationCount(0);
      return;
    }
    const { count } = await supabase
      .from('quotations')
      .select('*', { count: 'exact', head: true })
      .eq('business_id', business.id);
    setQuotationCount(count ?? 0);
  }, [business?.id, session?.user]);

  const refreshProfile = useCallback(async () => {
    if (!isSupabaseConfigured || !session?.user) return;
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .maybeSingle();
    if (data) setProfile(data as Profile);
  }, [session?.user]);

  const refreshBusiness = useCallback(async () => {
    if (!isSupabaseConfigured || !session?.user) return;
    if (business?.id) {
      const { data, error } = await supabase
        .from('businesses')
        .select('*')
        .eq('id', business.id)
        .eq('user_id', session.user.id)
        .maybeSingle();
      if (error) {
        logSupabaseError('refresh business workspace', error);
        setWorkspaceError('Business workspace could not be refreshed. Check the browser console for the Supabase error.');
      } else if (data) {
        setBusiness(data as Business);
        setWorkspaceError(null);
      } else {
        setBusiness(null);
        setWorkspaceError('Business workspace is unavailable for the authenticated user.');
      }
    } else {
      await loadWorkspaceForUser(session.user);
    }
  }, [business?.id, loadWorkspaceForUser, session?.user]);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let active = true;
    const applySession = (s: Session | null) => {
      const nextUserId = s?.user.id ?? null;
      const userChanged = activeUserId.current !== nextUserId;
      activeUserId.current = nextUserId;
      setSession(s);

      console.info('[QuoteFlow diagnostics] Authentication state', {
        authenticated: Boolean(s?.user),
        userId: nextUserId,
      });

      if (!s?.user) {
        setProfile(null);
        setBusiness(null);
        setWorkspaceError(null);
        setQuotationCount(0);
        setLoading(false);
        return;
      }

      if (userChanged) {
        setProfile(null);
        setBusiness(null);
        setWorkspaceError(null);
        setQuotationCount(0);
        setLoading(true);
      }

      void Promise.resolve()
        .then(() => loadWorkspaceForUser(s.user))
        .then(() => {
          if (active && activeUserId.current === s.user.id) setLoading(false);
        })
        .catch(error => {
          console.error('[QuoteFlow diagnostics] Workspace load failed', {
            userId: s.user.id,
            message: error instanceof Error ? error.message : String(error),
          });
          if (active && activeUserId.current === s.user.id) {
            setBusiness(null);
            setWorkspaceError('Business workspace could not be loaded. Check the browser console for the Supabase error.');
            setLoading(false);
          }
        });
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, s) => applySession(s));

    void supabase.auth
      .getSession()
      .then(({ data: { session: s }, error }) => {
        if (error) logSupabaseError('get authenticated session', error);
        if (active) applySession(s);
      })
      .catch(error => {
        console.error('[QuoteFlow diagnostics] Session lookup failed', {
          message: error instanceof Error ? error.message : String(error),
        });
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      activeUserId.current = null;
      subscription.unsubscribe();
    };
  }, [loadWorkspaceForUser]);

  const ensureConfigured = (): Error | null => {
    if (!isSupabaseConfigured) {
      return new Error(
        'Supabase publishable key is missing. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.'
      );
    }
    return null;
  };

  const signIn = async (email: string, password: string) => {
    const cfgErr = ensureConfigured();
    if (cfgErr) return { error: cfgErr };
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  };

  const signUp = async (email: string, password: string, metadata: Record<string, string>) => {
    const cfgErr = ensureConfigured();
    if (cfgErr) return { error: cfgErr };
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: metadata },
    });
    return {
      error,
      needsEmailConfirmation: !error && Boolean(data.user) && !data.session,
    };
  };

  const signInWithGoogle = async () => {
    const cfgErr = ensureConfigured();
    if (cfgErr) return { error: cfgErr };
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/dashboard` },
    });
    return { error };
  };

  const signOut = async () => {
    if (!isSupabaseConfigured) return;
    await supabase.auth.signOut();
    setProfile(null);
    setBusiness(null);
    setQuotationCount(0);
  };

  const resetPassword = async (email: string) => {
    const cfgErr = ensureConfigured();
    if (cfgErr) return { error: cfgErr };
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    return { error };
  };

  const updatePassword = async (password: string) => {
    const cfgErr = ensureConfigured();
    if (cfgErr) return { error: cfgErr };
    const { error } = await supabase.auth.updateUser({ password });
    return { error };
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        business,
        workspaceError,
        quotationCount,
        loading,
        isConfigured: isSupabaseConfigured,
        refreshProfile,
        refreshBusiness,
        refreshQuotationCount,
        signIn,
        signUp,
        signInWithGoogle,
        signOut,
        resetPassword,
        updatePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
