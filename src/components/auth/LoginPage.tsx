import React, { useState } from 'react';
import { 
  ArrowRight, 
  ArrowLeft,
  Mail,
  Lock,
  Eye,
  EyeOff,
  User,
  Building,
  CheckCircle2,
  AlertCircle,
  ShieldCheck
} from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { WorkspacePurpose } from '../../types';
import Button from '../common/Button';

interface LoginPageProps {
  onSuccess?: () => void;
  defaultMode?: 'signin' | 'signup';
}

export const LoginPage: React.FC<LoginPageProps> = ({ onSuccess, defaultMode = 'signin' }) => {
  const { signIn, signUp, resetPassword, user } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>(defaultMode);
  
  // Form fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [workspaceName, setWorkspaceName] = useState('');
  const [workspacePurpose, setWorkspacePurpose] = useState<WorkspacePurpose>('business');

  // UI state
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<string | null>(null);

  // If already logged in, redirect
  React.useEffect(() => {
    if (user) {
      if (onSuccess) {
        onSuccess();
      } else {
        window.location.href = '/admin';
      }
    }
  }, [user, onSuccess]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessInfo(null);

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError('Please provide a valid email address.');
      return;
    }

    if (mode === 'forgot') {
      if (!password || password.length < 6) {
        setError('Please provide a new password (at least 6 characters).');
        return;
      }
      setSubmitting(true);
      try {
        await resetPassword(cleanEmail, password);
        setSuccessInfo(`Password successfully updated for ${cleanEmail}! Please sign in with your new password.`);
        setMode('signin');
      } catch (err: unknown) {
        setError((err as Error)?.message || 'Failed to update password.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!password || password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setSubmitting(true);

    try {
      if (mode === 'signin') {
        await signIn(cleanEmail, password);
        if (onSuccess) {
          onSuccess();
        } else {
          window.location.href = '/admin';
        }
      } else if (mode === 'signup') {
        if (!fullName.trim()) {
          setError('Please provide your full name.');
          setSubmitting(false);
          return;
        }

        const result = await signUp(
          cleanEmail,
          password,
          fullName.trim(),
          workspaceName.trim() || undefined,
          workspacePurpose
        );

        if (result.requiresVerification) {
          setSuccessInfo(
            `Account created! A confirmation link has been sent to ${cleanEmail}.`
          );
          setMode('signin');
        } else {
          if (onSuccess) {
            onSuccess();
          } else {
            window.location.href = '/admin';
          }
        }
      }
    } catch (err: unknown) {
      const msg = (err as Error)?.message || 'Authentication failed. Please verify your credentials.';
      if (msg.includes('Invalid login credentials')) {
        setError('Incorrect email or password. Please try again.');
      } else if (msg.includes('already exists')) {
        setError('An account with this email already exists. Please sign in instead.');
        setMode('signin');
      } else {
        setError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f8fa] text-[#0a0a0a] flex flex-col justify-between font-sans selection:bg-[#ff5530]/20 selection:text-[#0a0a0a]">
      {/* Top Header */}
      <header className="border-b border-[#e5e7eb] bg-white py-4 px-6 lg:px-12 flex items-center justify-between">
        <a 
          href="/" 
          className="flex items-center gap-2.5 text-xs font-medium text-[#45515e] hover:text-[#0a0a0a] transition-colors"
        >
          <ArrowLeft size={14} />
          <span>Back to Home</span>
        </a>

        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-[#0a0a0a] text-white flex items-center justify-center font-bold text-xs">
            Z
          </div>
          <span className="text-sm font-bold tracking-tight text-[#0a0a0a]">
            Zuntra Cards OS
          </span>
        </div>

        <div className="text-[11px] font-mono text-[#5f5f5f] uppercase tracking-wider hidden sm:flex items-center gap-1.5">
          <ShieldCheck size={13} className="text-[#1ba673]" />
          <span>Database Auth</span>
        </div>
      </header>

      {/* Main Login / Signup Card */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
        <div className="w-full max-w-md bg-white border border-[#e5e7eb] rounded-[32px] shadow-xl p-8 sm:p-10 space-y-6 animate-fade-in">
          {/* Headline */}
          <div className="text-center space-y-2">
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#ff5530] font-bold">
              {mode === 'forgot' ? 'Account Recovery' : 'Platform Identity'}
            </span>
            <h1 className="text-3xl text-[#0a0a0a] font-semibold tracking-tight">
              {mode === 'signin' && 'Sign in to workspace'}
              {mode === 'signup' && 'Create your account'}
              {mode === 'forgot' && 'Reset your password'}
            </h1>
            <p className="text-xs text-[#45515e] max-w-xs mx-auto leading-relaxed">
              {mode === 'signin' && 'Access your digital smart cards, analytics, leads, and workspaces.'}
              {mode === 'signup' && 'Sign up once to launch unlimited workspaces for team cards, passes, or showcases.'}
              {mode === 'forgot' && 'Enter your email and your desired new password to update your credentials immediately.'}
            </p>
          </div>

          {/* Mode Switcher Tabs (Minimax Pill Tabs) */}
          {mode !== 'forgot' && (
            <div className="grid grid-cols-2 p-1 bg-[#f2f3f5] rounded-full text-xs font-semibold">
              <Button
                type="button"
                onClick={() => { setMode('signin'); setError(null); setSuccessInfo(null); }}
                className={`py-2 rounded-full transition-all cursor-pointer ${
                  mode === 'signin'
                    ? 'bg-[#0a0a0a] text-white shadow-xs'
                    : 'text-[#5f5f5f] hover:text-[#0a0a0a]'
                }`}
              >
                Sign In
              </Button>
              <Button
                type="button"
                onClick={() => { setMode('signup'); setError(null); setSuccessInfo(null); }}
                className={`py-2 rounded-full transition-all cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-[#0a0a0a] text-white shadow-xs'
                    : 'text-[#5f5f5f] hover:text-[#0a0a0a]'
                }`}
              >
                Create Account
              </Button>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="p-3 bg-[#FEF2F2] border border-[#FCA5A5] rounded-xl text-xs text-[#B91C1C] flex items-start gap-2">
              <AlertCircle size={15} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Success Info Message */}
          {successInfo && (
            <div className="p-3 bg-[#F0FDF4] border border-[#86EFAC] rounded-xl text-xs text-[#15803D] flex items-start gap-2">
              <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
              <span>{successInfo}</span>
            </div>
          )}

          {/* Authentication Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Full Name (Sign Up only) */}
            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-semibold text-[#0a0a0a] mb-1">
                  Full Name *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Alex Morgan"
                    className="w-full h-11 pl-9 pr-3 text-xs bg-white border border-[#e5e7eb] rounded-xl focus:outline-hidden focus:border-[#0a0a0a] text-[#0a0a0a]"
                  />
                  <User size={14} className="absolute left-3 top-3.5 text-[#8e8e93]" />
                </div>
              </div>
            )}

            {/* Email Address */}
            <div>
              <label className="block text-xs font-semibold text-[#0a0a0a] mb-1">
                Email Address *
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full h-11 pl-9 pr-3 text-xs bg-white border border-[#e5e7eb] rounded-xl focus:outline-hidden focus:border-[#0a0a0a] text-[#0a0a0a]"
                />
                <Mail size={14} className="absolute left-3 top-3.5 text-[#8e8e93]" />
              </div>
            </div>

            {/* Password Field (for Sign In, Sign Up, & Forgot) */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-[#0a0a0a]">
                  {mode === 'forgot' ? 'New Password *' : 'Password *'}
                </label>
                {mode === 'signin' && (
                  <Button
                    type="button"
                    onClick={() => { setMode('forgot'); setError(null); setSuccessInfo(null); }}
                    className="text-[11px] text-[#5f5f5f] hover:text-[#ff5530] transition-colors cursor-pointer"
                  >
                    Forgot password?
                  </Button>
                )}
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'forgot' ? 'Enter new password (min 6 chars)' : mode === 'signup' ? 'Min 6 characters' : 'Enter your password'}
                  className="w-full h-11 pl-9 pr-10 text-xs bg-white border border-[#e5e7eb] rounded-xl focus:outline-hidden focus:border-[#0a0a0a] text-[#0a0a0a]"
                />
                <Lock size={14} className="absolute left-3 top-3.5 text-[#8e8e93]" />
                <Button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-[#8e8e93] hover:text-[#0a0a0a] transition-colors"
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </Button>
              </div>
            </div>

            {/* Workspace Setup (Sign Up only) */}
            {mode === 'signup' && (
              <>
                <div className="pt-2 border-t border-[#E6DFD8]">
                  <label className="block text-xs font-medium text-[#3D3D3A] mb-1">
                    First Workspace Name
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={workspaceName}
                      onChange={(e) => setWorkspaceName(e.target.value)}
                      placeholder="e.g. Acme Studio, Tech Summit 2026, Horizon Realty"
                      className="w-full h-10 pl-9 pr-3 text-xs bg-[#FAF9F5] border border-[#E6DFD8] rounded-xl focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
                    />
                    <Building size={14} className="absolute left-3 top-3 text-[#8E8B82]" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3D3D3A] mb-1">
                    Workspace Purpose
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                    <Button
                      type="button"
                      onClick={() => setWorkspacePurpose('business')}
                      className={`p-2 rounded-lg border text-left cursor-pointer transition-colors ${
                        workspacePurpose === 'business'
                          ? 'border-[#CC785C] bg-[#FAF9F5] font-semibold text-[#141413]'
                          : 'border-[#E6DFD8] text-[#6C6A64]'
                      }`}
                    >
                      B2B Team Cards
                    </Button>
                    <Button
                      type="button"
                      onClick={() => setWorkspacePurpose('event')}
                      className={`p-2 rounded-lg border text-left cursor-pointer transition-colors ${
                        workspacePurpose === 'event'
                          ? 'border-[#D97706] bg-[#FAF9F5] font-semibold text-[#141413]'
                          : 'border-[#E6DFD8] text-[#6C6A64]'
                      }`}
                    >
                      Event Passes
                    </Button>
                    <Button
                      type="button"
                      onClick={() => setWorkspacePurpose('product')}
                      className={`p-2 rounded-lg border text-left cursor-pointer transition-colors ${
                        workspacePurpose === 'product'
                          ? 'border-[#059669] bg-[#FAF9F5] font-semibold text-[#141413]'
                          : 'border-[#E6DFD8] text-[#6C6A64]'
                      }`}
                    >
                      Showcase / Realty
                    </Button>
                    <Button
                      type="button"
                      onClick={() => setWorkspacePurpose('creator')}
                      className={`p-2 rounded-lg border text-left cursor-pointer transition-colors ${
                        workspacePurpose === 'creator'
                          ? 'border-[#6366F1] bg-[#FAF9F5] font-semibold text-[#141413]'
                          : 'border-[#E6DFD8] text-[#6C6A64]'
                      }`}
                    >
                      Creator & Portfolio
                    </Button>
                  </div>
                </div>
              </>
            )}

            {/* Submit Button (Minimax Pill CTA) */}
            <Button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-full bg-[#0a0a0a] hover:bg-[#222222] text-white text-xs font-semibold uppercase tracking-wider transition-all shadow-md cursor-pointer disabled:opacity-50 mt-2"
            >
              <span>
                {submitting
                  ? 'Processing...'
                  : mode === 'signin'
                  ? 'Sign In to Workspace'
                  : mode === 'signup'
                  ? 'Create Account & Workspace'
                  : 'Send Reset Link'}
              </span>
              <ArrowRight size={14} />
            </Button>

            {/* Back to sign in button from forgot password */}
            {mode === 'forgot' && (
              <Button
                type="button"
                onClick={() => { setMode('signin'); setError(null); setSuccessInfo(null); }}
                className="w-full text-center text-xs text-[#6C6A64] hover:text-[#141413] transition-colors cursor-pointer pt-2"
              >
                ← Back to Sign In
              </Button>
            )}
          </form>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#E6DFD8] bg-white py-4 px-6 text-center text-xs text-[#8E8B82] flex flex-col sm:flex-row items-center justify-between max-w-7xl mx-auto w-full">
        <span>Zuntra Digital Cards SaaS Platform • Multi-Tenant Architecture</span>
        <span className="font-mono text-[10px] mt-1 sm:mt-0">Encrypted with Supabase Auth</span>
      </footer>
    </div>
  );
};
