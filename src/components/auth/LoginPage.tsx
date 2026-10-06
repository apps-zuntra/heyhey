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
  const { signIn, signUp, user, authError } = useAuth();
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
      // Our custom auth uses secure server-side verification — password resets
      // require the user to be signed in and know their current password.
      setSuccessInfo('To change your password, sign in to your account, then go to Account & security.');
      return;
    }

    if (!password || (mode === 'signup' && password.length < 8)) {
      setError(!password ? 'Please enter your password.' : 'Password must be at least 8 characters long.');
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
    <div className="auth-page min-h-screen bg-surface text-ink flex flex-col justify-between font-sans selection:bg-brand-blue/20 selection:text-ink">
      {/* Top Header */}
      <header className="border-b border-hairline bg-white py-4 px-6 lg:px-12 flex items-center justify-between">
        <a
          href="/"
          className="flex items-center gap-2.5 text-xs font-medium text-slate hover:text-ink transition-colors"
        >
          <ArrowLeft size={14} />
          <span>Back to Home</span>
        </a>

        <div className="flex items-center gap-2">
          <div className="brand-mark w-7 h-7 flex items-center justify-center font-bold text-xs">
            Z
          </div>
          <span className="text-sm font-bold tracking-tight text-ink">
            Zuntra
          </span>
        </div>

        <div className="text-[11px] font-mono text-slate uppercase tracking-wider hidden sm:flex items-center gap-1.5">
          <ShieldCheck size={13} className="text-[#1ba673]" />
          <span>Your professional identity</span>
        </div>
      </header>

      {/* Main Login / Signup Card */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
        <div className="auth-card w-full max-w-md bg-white border border-hairline rounded-[32px] shadow-xl p-8 sm:p-10 space-y-6 animate-fade-in">
          {/* Headline */}
          <div className="text-center space-y-2">
            <span className="text-[10px] font-mono uppercase tracking-widest text-brand-blue font-bold">
              {mode === 'forgot' ? 'Account Recovery' : 'Welcome to Zuntra'}
            </span>
            <h1 className="text-3xl text-ink font-semibold tracking-tight">
              {mode === 'signin' && 'Sign in to workspace'}
              {mode === 'signup' && 'Create your account'}
              {mode === 'forgot' && 'Account access help'}
            </h1>
            <p className="text-xs text-slate max-w-xs mx-auto leading-relaxed">
              {mode === 'signin' && 'Access your digital smart cards, analytics, leads, and workspaces.'}
              {mode === 'signup' && 'Create your workspace, then choose a personal, team, or event setup.'}
              {mode === 'forgot' && 'Email password reset is not available yet. If you know your current password, sign in and open Account & security to change it.'}
            </p>
          </div>

          {/* Mode Switcher Tabs (Miro Pill Tabs) */}
          {mode !== 'forgot' && (
            <div className="grid grid-cols-2 p-1 bg-surface-soft rounded-full text-xs font-semibold">
              <Button
                type="button"
                    variant="ghost"
                onClick={() => { setMode('signin'); setError(null); setSuccessInfo(null); }}
                className={`py-2 rounded-full transition-all cursor-pointer ${
                  mode === 'signin'
                    ? 'bg-ink text-white shadow-xs'
                    : 'text-slate hover:text-ink'
                }`}
              >
                Sign In
              </Button>
              <Button
                type="button"
                    variant="ghost"
                onClick={() => { setMode('signup'); setError(null); setSuccessInfo(null); }}
                className={`py-2 rounded-full transition-all cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-ink text-white shadow-xs'
                    : 'text-slate hover:text-ink'
                }`}
              >
                Create Account
              </Button>
            </div>
          )}

          {/* Error Message */}
          {(error || authError) && (
            <div className="p-3 bg-[#FEF2F2] border border-[#FCA5A5] rounded-xl text-xs text-[#B91C1C] flex items-start gap-2">
              <AlertCircle size={15} className="shrink-0 mt-0.5" />
              <span>{error || authError}</span>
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
                <label className="block text-xs font-semibold text-ink mb-1">
                  Full Name *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Alex Morgan"
                    className="w-full h-11 pl-9 pr-3 text-xs bg-white border border-hairline rounded-xl focus:outline-hidden focus:border-ink text-ink"
                  />
                  <User size={14} className="absolute left-3 top-3.5 text-steel" />
                </div>
              </div>
            )}

            {/* Email Address */}
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Email Address *
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full h-11 pl-9 pr-3 text-xs bg-white border border-hairline rounded-xl focus:outline-hidden focus:border-ink text-ink"
                />
                <Mail size={14} className="absolute left-3 top-3.5 text-steel" />
              </div>
            </div>

            {/* Password is never requested before email recovery verification. */}
            {mode !== 'forgot' && <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-ink">
                  Password *
                </label>
                {mode === 'signin' && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => { setMode('forgot'); setError(null); setSuccessInfo(null); }}
                    className="text-[11px] text-slate hover:text-brand-blue transition-colors cursor-pointer"
                  >
                    Forgot password?
                  </Button>
                )}
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={mode === 'signup' ? 8 : 6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signup' ? 'Min 8 characters' : 'Enter your password'}
                  className="w-full h-11 pl-9 pr-10 text-xs bg-white border border-hairline rounded-xl focus:outline-hidden focus:border-ink text-ink"
                />
                <Lock size={14} className="absolute left-3 top-3.5 text-steel" />
                <Button
                  type="button"
                    variant="ghost"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2 top-1.5 p-2 text-steel hover:text-ink transition-colors"
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </Button>
              </div>
            </div>}

            {/* Workspace Setup (Sign Up only) */}
            {mode === 'signup' && (
              <>
                <div className="pt-2 border-t border-hairline">
                  <label className="block text-xs font-medium text-charcoal mb-1">
                    Workspace name (optional)
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={workspaceName}
                      onChange={(e) => setWorkspaceName(e.target.value)}
                      placeholder="e.g. Zuntra Digital, Acme Corp"
                      className="w-full h-10 pl-9 pr-3 text-xs bg-surface border border-hairline rounded-xl focus:outline-hidden focus:border-brand-blue text-ink"
                    />
                    <Building size={14} className="absolute left-3 top-3 text-steel" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-charcoal mb-1">
                    What would you like to create?
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                    <Button
                      type="button"
                    variant="ghost"
                      onClick={() => setWorkspacePurpose('business')}
                      className={`p-2 rounded-lg border text-left cursor-pointer transition-colors ${
                        workspacePurpose === 'business'
                          ? 'border-brand-blue bg-surface font-semibold text-ink'
                          : 'border-hairline text-slate'
                      }`}
                    >
                      Professional cards
                    </Button>
                    <Button
                      type="button"
                    variant="ghost"
                      onClick={() => setWorkspacePurpose('event')}
                      className={`p-2 rounded-lg border text-left cursor-pointer transition-colors ${
                        workspacePurpose === 'event'
                          ? 'border-[#D97706] bg-surface font-semibold text-ink'
                          : 'border-hairline text-slate'
                      }`}
                    >
                      Event Passes
                    </Button>
                    <Button
                      type="button"
                    variant="ghost"
                      onClick={() => setWorkspacePurpose('product')}
                      className={`p-2 rounded-lg border text-left cursor-pointer transition-colors ${
                        workspacePurpose === 'product'
                          ? 'border-[#059669] bg-surface font-semibold text-ink'
                          : 'border-hairline text-slate'
                      }`}
                    >
                      Product showcase
                    </Button>
                    <Button
                      type="button"
                    variant="ghost"
                      onClick={() => setWorkspacePurpose('creator')}
                      className={`p-2 rounded-lg border text-left cursor-pointer transition-colors ${
                        workspacePurpose === 'creator'
                          ? 'border-[#6366F1] bg-surface font-semibold text-ink'
                          : 'border-hairline text-slate'
                      }`}
                    >
                      Creator & Portfolio
                    </Button>
                  </div>
                </div>
              </>
            )}

            {/* Submit Button (Miro Pill CTA) */}
            <Button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-full bg-ink hover:bg-charcoal text-white text-xs font-semibold uppercase tracking-wider transition-all shadow-md cursor-pointer disabled:opacity-50 mt-2"
            >
              <span>
                {submitting
                  ? 'Processing...'
                  : mode === 'signin'
                  ? 'Sign In to Workspace'
                  : mode === 'signup'
                  ? 'Create Account & Workspace'
                  : 'Show account access guidance'}
              </span>
              <ArrowRight size={14} />
            </Button>

            {/* Back to sign in button from forgot password */}
            {mode === 'forgot' && (
              <Button
                type="button"
                    variant="ghost"
                onClick={() => { setMode('signin'); setError(null); setSuccessInfo(null); }}
                className="w-full text-center text-xs text-slate hover:text-ink transition-colors cursor-pointer pt-2"
              >
                ← Back to Sign In
              </Button>
            )}
          </form>
          <p className="text-xs text-slate">Accounts from the older browser-only version may need to register with the same email. Locally saved cards remain available for recovery.</p>
          <a href="/recover-data" className="block text-xs text-brand-blue underline">Recover cards saved on this device</a>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-hairline bg-white py-4 px-6 text-center text-xs text-steel flex flex-col sm:flex-row items-center justify-between max-w-7xl mx-auto w-full">
        <span>Zuntra Digital Cards SaaS Platform • Multi-Tenant Architecture</span>
        <span className="font-mono text-[10px] mt-1 sm:mt-0">Encrypted Server Sessions • RPC Security</span>
      </footer>
    </div>
  );
};
