import React, { useState } from 'react';
import { 
  ArrowRight, 
  ArrowLeft,
  Mail
} from 'lucide-react';
import { dataStore, INITIAL_USERS } from '../../lib/store';
import { WorkspacePurpose } from '../../types';

interface LoginPageProps {
  onSuccess?: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onSuccess }) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [workspaceName, setWorkspaceName] = useState('');
  const [workspacePurpose, setWorkspacePurpose] = useState<WorkspacePurpose>('business');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Please provide a valid email address.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const user = await dataStore.registerOrLogin(email.trim(), fullName.trim() || undefined);

      if (mode === 'signup' && workspaceName.trim()) {
        const slug = workspaceName.toLowerCase().trim().replace(/[^a-z0-9]/g, '-') || `workspace-${Date.now()}`;
        await dataStore.createWorkspace({
          name: workspaceName.trim(),
          slug,
          purpose: workspacePurpose,
          logo_url: '',
          website: 'https://example.com',
          primary_color: workspacePurpose === 'event' ? '#D97706' : workspacePurpose === 'product' ? '#059669' : workspacePurpose === 'creator' ? '#6366F1' : '#CC785C',
          secondary_color: '#D97706',
          default_bio: 'Multi-purpose digital identity and passes.',
          default_theme: workspacePurpose === 'event' ? 'obsidian' : workspacePurpose === 'product' ? 'emerald' : workspacePurpose === 'creator' ? 'indigo' : 'ivory',
          plan_tier: 'pro',
          card_limit: 50,
        }, user.id);
      }

      if (onSuccess) {
        onSuccess();
      } else {
        window.location.href = '/admin';
      }
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Failed to sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemoLogin = async (userId: string) => {
    setSubmitting(true);
    setError(null);
    try {
      await dataStore.setCurrentUser(userId);
      if (onSuccess) {
        onSuccess();
      } else {
        window.location.href = '/admin';
      }
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Failed to switch demo account.');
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

        <div className="text-[11px] font-mono text-[#8E8B82] uppercase tracking-wider hidden sm:block">
          Universal Auth
        </div>
      </header>

      {/* Main Login / Signup Card */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
        <div className="w-full max-w-md bg-white border border-[#E6DFD8] rounded-3xl shadow-xl p-6 sm:p-8 space-y-6 animate-fade-in">
          {/* Headline & Mode Toggle */}
          <div className="text-center space-y-2">
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#CC785C] font-semibold">
              Way 1 Multi-Workspace Model
            </span>
            <h1 className="font-serif text-2xl sm:text-3xl text-[#141413] font-normal">
              {mode === 'signin' ? 'Sign In to Your Account' : 'Create Your Account'}
            </h1>
            <p className="text-xs text-[#6C6A64]">
              {mode === 'signin' 
                ? 'Access all your team workspaces, cards, and conference passes in one place.' 
                : 'Sign up once to create unlimited workspaces for team cards, event passes, or showcases.'}
            </p>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="grid grid-cols-2 p-1 bg-[#FAF9F5] border border-[#E6DFD8] rounded-xl text-xs font-medium">
            <button
              type="button"
              onClick={() => { setMode('signin'); setError(null); }}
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
              onClick={() => { setMode('signup'); setError(null); }}
              className={`py-2 rounded-lg transition-all cursor-pointer ${
                mode === 'signup'
                  ? 'bg-white text-[#141413] shadow-2xs font-semibold'
                  : 'text-[#6C6A64] hover:text-[#141413]'
              }`}
            >
              New Account
            </button>
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-3 bg-[#FEF2F2] border border-[#FCA5A5] rounded-xl text-xs text-[#B91C1C]">
              {error}
            </div>
          )}

          {/* Email Login / Signup Form */}
          <form onSubmit={handleContinue} className="space-y-4">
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

            {mode === 'signup' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-[#3D3D3A] mb-1">
                    Your Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Alex Morgan"
                    className="w-full h-10 px-3 text-xs bg-[#FAF9F5] border border-[#E6DFD8] rounded-xl focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3D3D3A] mb-1">
                    First Workspace Name
                  </label>
                  <input
                    type="text"
                    value={workspaceName}
                    onChange={(e) => setWorkspaceName(e.target.value)}
                    placeholder="e.g. Acme Studio, AI Summit, Prime Realty"
                    className="w-full h-10 px-3 text-xs bg-[#FAF9F5] border border-[#E6DFD8] rounded-xl focus:outline-hidden focus:border-[#CC785C] text-[#141413]"
                  />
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
                      Showcase / Real Estate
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

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#141413] hover:bg-[#252320] text-[#FAF9F5] text-xs font-semibold uppercase tracking-wider transition-all shadow-xs cursor-pointer disabled:opacity-50"
            >
              <span>{submitting ? 'Authenticating...' : mode === 'signin' ? 'Sign In with Email' : 'Create Account & Workspace'}</span>
              <ArrowRight size={14} />
            </button>
          </form>

          {/* Quick 1-Click Demo Accounts (Notion / Slack Style) */}
          <div className="pt-5 border-t border-[#E6DFD8] space-y-2.5">
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-[#8E8B82]">
              <span>1-Click Demo Profiles</span>
              <span className="text-[#CC785C]">Instant Access</span>
            </div>

            <div className="space-y-1.5">
              {INITIAL_USERS.map((usr) => (
                <button
                  key={usr.id}
                  type="button"
                  onClick={() => handleQuickDemoLogin(usr.id)}
                  disabled={submitting}
                  className="w-full flex items-center justify-between p-2 rounded-xl border border-[#E6DFD8] hover:border-[#CC785C] hover:bg-[#FAF9F5] text-left transition-colors cursor-pointer group"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {usr.avatar_url ? (
                      <img
                        src={usr.avatar_url}
                        alt={usr.full_name}
                        className="w-7 h-7 rounded-full object-cover border border-[#E6DFD8] shrink-0"
                      />
                    ) : (
                      <div className="w-7 h-7 rounded-full bg-[#141413] text-white flex items-center justify-center text-xs font-bold shrink-0">
                        {usr.full_name.charAt(0)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#141413] group-hover:text-[#CC785C] transition-colors truncate">
                        {usr.full_name}
                      </div>
                      <div className="text-[10px] font-mono text-[#8E8B82] truncate">
                        {usr.email}
                      </div>
                    </div>
                  </div>
                  <div className="text-[10px] font-mono text-[#8E8B82] group-hover:text-[#141413] flex items-center gap-1 shrink-0">
                    <span>Login</span>
                    <ArrowRight size={12} />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#E6DFD8] bg-white py-4 px-6 text-center text-xs text-[#8E8B82]">
        <span>Zuntra Digital Cards SaaS Platform • Multi-Tenant Architecture</span>
      </footer>
    </div>
  );
};
