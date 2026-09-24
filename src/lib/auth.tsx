import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from './supabase';
import { generateSalt, hashPassword, verifyPassword, generateSessionToken } from './crypto';
import { UserProfile, WorkspacePurpose, Organization, WorkspaceMember } from '../types';

export interface UserAccount {
  id: string;
  email: string;
  password_hash: string;
  password_salt: string;
  full_name: string;
  avatar_url?: string;
  created_at: string;
  last_login_at?: string;
}

export interface AuthSession {
  token: string;
  user: UserProfile;
  expires_at: number;
}

interface AuthContextType {
  user: UserProfile | null;
  session: AuthSession | null;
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
  resetPassword: (email: string, newPassword?: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_KEYS = {
  SESSION: 'zuntra_auth_session',
  USER_ACCOUNTS: 'zuntra_db_user_accounts',
  CURRENT_USER_ID: 'zuntra_current_user_id',
  ACTIVE_ORG_ID: 'zuntra_active_org_id',
};

// Local storage helper
function getStoredAccounts(): UserAccount[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USER_ACCOUNTS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveStoredAccounts(accounts: UserAccount[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.USER_ACCOUNTS, JSON.stringify(accounts));
  } catch (e) {
    console.error('LocalStorage write failed:', e);
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Restore authenticated session on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.SESSION);
      if (stored) {
        const parsedSession: AuthSession = JSON.parse(stored);
        // Check 30-day token expiration
        if (parsedSession && parsedSession.expires_at > Date.now()) {
          setSession(parsedSession);
          setUser(parsedSession.user);
          localStorage.setItem(STORAGE_KEYS.CURRENT_USER_ID, parsedSession.user.id);
        } else {
          localStorage.removeItem(STORAGE_KEYS.SESSION);
          localStorage.removeItem(STORAGE_KEYS.CURRENT_USER_ID);
        }
      }
    } catch (err) {
      console.error('Session restoration error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Helper to find an account by email across Supabase database and local store
  const findAccountByEmail = async (email: string): Promise<UserAccount | null> => {
    const cleanEmail = email.trim().toLowerCase();

    // 1. Try PostgreSQL database table if configured
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('user_accounts')
          .select('*')
          .eq('email', cleanEmail)
          .maybeSingle();

        if (!error && data) {
          return data as UserAccount;
        }
      } catch (err) {
        console.warn('Database query for user_accounts warning:', err);
      }
    }

    // 2. Fallback to local accounts storage
    const localAccounts = getStoredAccounts();
    return localAccounts.find(a => a.email.toLowerCase() === cleanEmail) || null;
  };

  // Helper to persist account across database and local store
  const saveAccount = async (account: UserAccount): Promise<void> => {
    // 1. Local storage mirror
    const local = getStoredAccounts();
    const filtered = local.filter(a => a.id !== account.id && a.email.toLowerCase() !== account.email.toLowerCase());
    filtered.push(account);
    saveStoredAccounts(filtered);

    // 2. PostgreSQL database table
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('user_accounts').upsert(account);
      } catch (err) {
        console.warn('Database upsert user_accounts warning:', err);
      }
    }
  };

  const signIn = async (email: string, password: string): Promise<void> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) throw new Error('Please provide an email address.');
    if (!password) throw new Error('Please enter your password.');

    const account = await findAccountByEmail(cleanEmail);
    if (!account) {
      throw new Error('No account found with this email. Please check your email or create an account.');
    }

    // Verify cryptographic salted hash
    const isMatch = await verifyPassword(password, account.password_salt, account.password_hash);
    if (!isMatch) {
      throw new Error('Incorrect password. Please verify your credentials.');
    }

    // Update last login
    account.last_login_at = new Date().toISOString();
    await saveAccount(account);

    const userProfile: UserProfile = {
      id: account.id,
      email: account.email,
      full_name: account.full_name,
      avatar_url: account.avatar_url,
      created_at: account.created_at,
    };

    // Issue 30-day session
    const newSession: AuthSession = {
      token: generateSessionToken(account.id),
      user: userProfile,
      expires_at: Date.now() + 30 * 86400000,
    };

    localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(newSession));
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER_ID, account.id);

    setSession(newSession);
    setUser(userProfile);
  };

  const signUp = async (
    email: string,
    password: string,
    fullName: string,
    workspaceName?: string,
    workspacePurpose: WorkspacePurpose = 'business'
  ): Promise<{ requiresVerification: boolean }> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) throw new Error('Please provide a valid email address.');
    if (!password || password.length < 6) {
      throw new Error('Password must be at least 6 characters long.');
    }

    const existing = await findAccountByEmail(cleanEmail);
    if (existing) {
      throw new Error('An account with this email already exists. Please sign in instead.');
    }

    const salt = generateSalt();
    const hash = await hashPassword(password, salt);
    const userId = `usr-${Date.now()}`;
    const cleanName = fullName.trim() || cleanEmail.split('@')[0];
    const avatarUrl = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(cleanEmail)}`;

    const newAccount: UserAccount = {
      id: userId,
      email: cleanEmail,
      password_hash: hash,
      password_salt: salt,
      full_name: cleanName,
      avatar_url: avatarUrl,
      created_at: new Date().toISOString(),
      last_login_at: new Date().toISOString(),
    };

    await saveAccount(newAccount);

    const userProfile: UserProfile = {
      id: userId,
      email: cleanEmail,
      full_name: cleanName,
      avatar_url: avatarUrl,
      created_at: newAccount.created_at,
    };

    // Mirror to profiles table for relation compatibility
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('profiles').upsert(userProfile);
      } catch (e) {
        console.warn('Profiles upsert warning:', e);
      }
    }

    // Auto-provision initial workspace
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
      user_email: cleanEmail,
      user_name: cleanName,
      role: 'owner',
      invited_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('organizations').insert(newOrg);
        await supabase.from('workspace_members').insert(newMember);
      } catch (e) {
        console.warn('Workspace database auto-provision warning:', e);
      }
    }

    localStorage.setItem(STORAGE_KEYS.ACTIVE_ORG_ID, newOrg.id);

    // Issue instant authenticated session — zero email verification friction!
    const newSession: AuthSession = {
      token: generateSessionToken(userId),
      user: userProfile,
      expires_at: Date.now() + 30 * 86400000,
    };

    localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(newSession));
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER_ID, userId);

    setSession(newSession);
    setUser(userProfile);

    return { requiresVerification: false };
  };

  const signOut = async (): Promise<void> => {
    localStorage.removeItem(STORAGE_KEYS.SESSION);
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER_ID);
    setSession(null);
    setUser(null);
  };

  const resetPassword = async (email: string, newPassword?: string): Promise<void> => {
    const cleanEmail = email.trim().toLowerCase();
    const account = await findAccountByEmail(cleanEmail);
    if (!account) {
      throw new Error('No account found with this email address.');
    }

    if (newPassword) {
      if (newPassword.length < 6) {
        throw new Error('New password must be at least 6 characters long.');
      }
      const salt = generateSalt();
      const hash = await hashPassword(newPassword, salt);
      account.password_salt = salt;
      account.password_hash = hash;
      await saveAccount(account);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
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
