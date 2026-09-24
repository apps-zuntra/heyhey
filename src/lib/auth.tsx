import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from './supabase';
import { UserProfile, WorkspacePurpose, Organization, WorkspaceMember } from '../types';

interface AuthContextType {
  user: UserProfile | null;
  authUser: User | null;
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (
    email: string, 
    password: string, 
    fullName: string, 
    workspaceName?: string, 
    workspacePurpose?: WorkspacePurpose
  ) => Promise<{ requiresVerification: boolean }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const LOCAL_SESSION_KEY = 'zuntra_auth_profile';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const stored = localStorage.getItem(LOCAL_SESSION_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  // Sync profile from Supabase profiles table
  const fetchAndSyncProfile = async (authObj: User): Promise<UserProfile> => {
    let profile: UserProfile | null = null;

    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', authObj.id)
          .maybeSingle();

        if (!error && data) {
          profile = data as UserProfile;
        }
      } catch (err) {
        console.warn('Could not fetch profile from Supabase:', err);
      }
    }

    if (!profile) {
      const meta = authObj.user_metadata || {};
      const fallbackName = meta.full_name || authObj.email?.split('@')[0] || 'Workspace Member';
      profile = {
        id: authObj.id,
        email: authObj.email || '',
        full_name: fallbackName,
        avatar_url: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(authObj.email || 'user')}`,
        created_at: authObj.created_at || new Date().toISOString()
      };

      if (isSupabaseConfigured && supabase) {
        try {
          await supabase.from('profiles').upsert(profile);
        } catch (e) {
          console.warn('Upsert profile failed:', e);
        }
      }
    }

    // Persist in localStorage and update store
    localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(profile));
    localStorage.setItem('zuntra_current_user_id', profile.id);
    return profile;
  };

  useEffect(() => {
    let mounted = true;

    const initializeAuth = async () => {
      if (!isSupabaseConfigured || !supabase) {
        setLoading(false);
        return;
      }

      try {
        const { data: { session: currentSession }, error } = await supabase.auth.getSession();
        if (error) throw error;

        if (mounted) {
          setSession(currentSession);
          setAuthUser(currentSession?.user ?? null);

          if (currentSession?.user) {
            const p = await fetchAndSyncProfile(currentSession.user);
            if (mounted) setUser(p);
          } else {
            if (mounted) {
              setUser(null);
              localStorage.removeItem(LOCAL_SESSION_KEY);
            }
          }
        }
      } catch (err) {
        console.error('Auth initialization error:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    initializeAuth();

    if (isSupabaseConfigured && supabase) {
      const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
        if (!mounted) return;
        setSession(newSession);
        setAuthUser(newSession?.user ?? null);

        if (newSession?.user) {
          const p = await fetchAndSyncProfile(newSession.user);
          if (mounted) setUser(p);
        } else {
          if (mounted) {
            setUser(null);
            localStorage.removeItem(LOCAL_SESSION_KEY);
          }
        }
        setLoading(false);
      });

      return () => {
        mounted = false;
        subscription.unsubscribe();
      };
    }
  }, []);

  const signIn = async (email: string, password: string) => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Supabase is not configured.');
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error) {
      throw error;
    }

    if (data.user) {
      setAuthUser(data.user);
      setSession(data.session);
      const profile = await fetchAndSyncProfile(data.user);
      setUser(profile);
    }
  };

  const signUp = async (
    email: string,
    password: string,
    fullName: string,
    workspaceName?: string,
    workspacePurpose: WorkspacePurpose = 'business'
  ) => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Supabase is not configured.');
    }

    const trimmedEmail = email.trim().toLowerCase();
    const cleanName = fullName.trim() || trimmedEmail.split('@')[0];

    const { data, error } = await supabase.auth.signUp({
      email: trimmedEmail,
      password,
      options: {
        data: {
          full_name: cleanName,
        },
      },
    });

    if (error) {
      throw error;
    }

    if (!data.user) {
      throw new Error('Signup failed. Please try again.');
    }

    const userId = data.user.id;
    const profile: UserProfile = {
      id: userId,
      email: trimmedEmail,
      full_name: cleanName,
      avatar_url: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(trimmedEmail)}`,
      created_at: new Date().toISOString(),
    };

    // Save profile to database
    try {
      await supabase.from('profiles').upsert(profile);
    } catch (e) {
      console.warn('Failed to upsert profile upon signup:', e);
    }

    // Provision the initial workspace
    const orgName = workspaceName?.trim() || `${cleanName}'s Workspace`;
    const slug = orgName.toLowerCase().replace(/[^a-z0-9]/g, '-') || `ws-${Date.now()}`;
    const newOrg: Organization = {
      id: `org-${Date.now()}`,
      owner_id: userId,
      name: orgName,
      slug,
      purpose: workspacePurpose,
      logo_url: '',
      website: '',
      primary_color: workspacePurpose === 'event' ? '#D97706' : workspacePurpose === 'product' ? '#059669' : workspacePurpose === 'creator' ? '#6366F1' : '#CC785C',
      secondary_color: '#D97706',
      default_bio: 'Official digital identity and cards.',
      default_theme: workspacePurpose === 'event' ? 'obsidian' : workspacePurpose === 'product' ? 'emerald' : workspacePurpose === 'creator' ? 'indigo' : 'ivory',
      plan_tier: 'pro',
      card_limit: 50,
      created_at: new Date().toISOString(),
    };

    const newMember: WorkspaceMember = {
      id: `mem-${Date.now()}`,
      workspace_id: newOrg.id,
      user_id: userId,
      user_email: trimmedEmail,
      user_name: cleanName,
      role: 'owner',
      invited_at: new Date().toISOString(),
    };

    try {
      await supabase.from('organizations').insert(newOrg);
      await supabase.from('workspace_members').insert(newMember);
      localStorage.setItem('zuntra_active_org_id', newOrg.id);
    } catch (e) {
      console.warn('Workspace auto-provision warning:', e);
    }

    // If session returned immediately (email confirmation disabled on Supabase project)
    if (data.session) {
      setAuthUser(data.user);
      setSession(data.session);
      setUser(profile);
      localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(profile));
      localStorage.setItem('zuntra_current_user_id', profile.id);
      return { requiresVerification: false };
    }

    return { requiresVerification: true };
  };

  const signOut = async () => {
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.auth.signOut();
      } catch (err) {
        console.error('Sign out error:', err);
      }
    }
    setAuthUser(null);
    setSession(null);
    setUser(null);
    localStorage.removeItem(LOCAL_SESSION_KEY);
    localStorage.removeItem('zuntra_current_user_id');
  };

  const resetPassword = async (email: string) => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Supabase is not configured.');
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}/login`,
    });
    if (error) throw error;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authUser,
        session,
        loading,
        signIn,
        signUp,
        signOut,
        resetPassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
