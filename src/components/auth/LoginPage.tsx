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
      setSubmitting(true);
      try {
        await resetPassword(cleanEmail);
        setSuccessInfo(`Password reset link sent to ${cleanEmail}. Check your inbox!`);
      } catch (err: unknown) {
        setError((err as Error)?.message || 'Failed to send reset link.');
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
            `Account created! A confirmation link has been sent to ${cleanEmail}. Please check your email inbox to verify your account, then sign in.`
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
      // User-friendly error mapping
      if (msg.includes('Invalid login credentials')) {
        setError('Incorrect email or password. Please try again or create a new account.');
      } else if (msg.includes('User already registered')) {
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
    <div className="min-h-screen bg-[#FAF9F5] text-[#141413] flex flex-col justify-between font-sans selection:bg-[#CC785C]/20 selection:text-[#CC785C]">
      {/* Top Header */}
      <header className="border-b border-[#E6DFD8] bg-white/70 backdrop-blur-xs py-4 px-6 lg:px-12 flex items-center justify-between">
        <a 
          href="/" 
          className="flex items-center gap-2.5 text-xs text-[#6C6A64] hover:text-[#141413] transition-colors"
        >
          <ArrowLeft size={14} />
          <span>Back to Home</span>
        </a>

        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#141413] text-[#FAF9F5] flex items-center justify-center font-serif text-xs font-bold">
            Z
          </div>
          <span className="font-serif text-sm font-semibold tracking-tight text-[#141413]">
            Zuntra Digital Cards
          </span>
        </div>

        <div className="text-[11px] font-mono text-[#8E8B82] uppercase tracking-wider hidden sm:flex items-center gap-1.5">
          <ShieldCheck size={13} className="text-[#059669]" />
          <span>Secure Auth</span>
        </div>
      </header>

      {/* Main Login / Signup Card */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
        <div className="w-full max-w-md bg-white border border-[#E6DFD8] rounded-3xl shadow-xl p-6 sm:p-8 space-y-6 animate-fade-in">
          {/* Headline */}
          <div className="text-center space-y-1.5">
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#CC785C] font-semibold">
              {mode === 'forgot' ? 'Account Recovery' : 'Production SaaS Platform'}
            </span>
            <h1 className="font-serif text-2xl sm:text-3xl text-[#141413] font-normal">
              {mode === 'signin' && 'Sign in to your account'}
              {mode === 'signup' && 'Create your account'}
              {mode === 'forgot' && 'Reset your password'}
            </h1>
            <p className="text-xs text-[#6C6A64] max-w-xs mx-auto">
              {mode === 'signin' && 'Access your digital business cards, analytics, leads, and team workspaces.'}
              {mode === 'signup' && 'Sign up once to launch unlimited workspaces for team cards, event passes, or showcases.'}
              {mode === 'forgot' && 'Enter your email address and we will send you a secure password reset link.'}
            </p>
          </div>

          {/* Mode Switcher Tabs (when not in forgot password mode) */}
          {mode !== 'forgot' && (
            <div className="grid grid-cols-2 p-1 bg-[#FAF9F5] border border-[#E6DFD8] rounded-xl text-xs font-medium">
              <button
                type="button"
                onClick={() => { setMode('signin'); setError(null); setSuccessInfo(null); }}
                className={`py-2 rounded-lg transition-all cursor-pointer ${
                  mode === 'signin'
                    ? 'bg-white text-[#141413] shadow-2xs font-semibold'
                    : 'text-[#6C6A64] hover:text-[#141413]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setMode('signup'); setError(null); setSuccessInfo(null); }}
                className={`py-2 rounded-lg transition-all cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-white text-[#141413] shadow-2xs font-semibold'
                    : 'text-[#6C6A64] hover:text-[#141413]'
                }`}
              >
                Create Account
              </button>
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
                <label className="block text-xs font-medium text-[#3D3D3A] mb-1">
                  Full Name *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Alex Morgan"
                    className="w-full h-10 pl-9 pr-3 text-xs bg-[#FAF9F5] border border-[#E6DFD8] rounded-xl focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
                  />
                  <User size={14} className="absolute left-3 top-3 text-[#8E8B82]" />
                </div>
              </div>
            )}

            {/* Email Address */}
            <div>
              <label className="block text-xs font-medium text-[#3D3D3A] mb-1">
                Email Address *
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full h-10 pl-9 pr-3 text-xs bg-[#FAF9F5] border border-[#E6DFD8] rounded-xl focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
                />
                <Mail size={14} className="absolute left-3 top-3 text-[#8E8B82]" />
              </div>
            </div>

            {/* Password (for Sign In & Sign Up) */}
            {mode !== 'forgot' && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-[#3D3D3A]">
                    Password *
                  </label>
                  {mode === 'signin' && (
                    <button
                      type="button"
                      onClick={() => { setMode('forgot'); setError(null); setSuccessInfo(null); }}
                      className="text-[11px] text-[#8E8B82] hover:text-[#CC785C] transition-colors cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'signup' ? 'Min 6 characters' : 'Enter your password'}
                    className="w-full h-10 pl-9 pr-10 text-xs bg-[#FAF9F5] border border-[#E6DFD8] rounded-xl focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
                  />
                  <Lock size={14} className="absolute left-3 top-3 text-[#8E8B82]" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-[#8E8B82] hover:text-[#141413] transition-colors"
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>
            )}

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
                    <button
                      type="button"
                      onClick={() => setWorkspacePurpose('business')}
                      className={`p-2 rounded-lg border text-left cursor-pointer transition-colors ${
                        workspacePurpose === 'business'
                          ? 'border-[#CC785C] bg-[#FAF9F5] font-semibold text-[#141413]'
                          : 'border-[#E6DFD8] text-[#6C6A64]'
                      }`}
                    >
                      B2B Team Cards
                    </button>
                    <button
                      type="button"
                      onClick={() => setWorkspacePurpose('event')}
                      className={`p-2 rounded-lg border text-left cursor-pointer transition-colors ${
                        workspacePurpose === 'event'
                          ? 'border-[#D97706] bg-[#FAF9F5] font-semibold text-[#141413]'
                          : 'border-[#E6DFD8] text-[#6C6A64]'
                      }`}
                    >
                      Event Passes
                    </button>
                    <button
                      type="button"
                      onClick={() => setWorkspacePurpose('product')}
                      className={`p-2 rounded-lg border text-left cursor-pointer transition-colors ${
                        workspacePurpose === 'product'
                          ? 'border-[#059669] bg-[#FAF9F5] font-semibold text-[#141413]'
                          : 'border-[#E6DFD8] text-[#6C6A64]'
                      }`}
                    >
                      Showcase / Realty
                    </button>
                    <button
                      type="button"
                      onClick={() => setWorkspacePurpose('creator')}
                      className={`p-2 rounded-lg border text-left cursor-pointer transition-colors ${
                        workspacePurpose === 'creator'
                          ? 'border-[#6366F1] bg-[#FAF9F5] font-semibold text-[#141413]'
                          : 'border-[#E6DFD8] text-[#6C6A64]'
                      }`}
                    >
                      Creator & Portfolio
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#141413] hover:bg-[#252320] text-[#FAF9F5] text-xs font-semibold uppercase tracking-wider transition-all shadow-xs cursor-pointer disabled:opacity-50"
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
            </button>

            {/* Back to sign in button from forgot password */}
            {mode === 'forgot' && (
              <button
                type="button"
                onClick={() => { setMode('signin'); setError(null); setSuccessInfo(null); }}
                className="w-full text-center text-xs text-[#6C6A64] hover:text-[#141413] transition-colors cursor-pointer pt-2"
              >
                ← Back to Sign In
              </button>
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
