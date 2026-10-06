import { useState, useEffect, lazy, Suspense } from 'react';
import type React from 'react';
const DesignStudio = lazy(() => import('./components/studio/DesignStudio').then(module => ({ default: module.DesignStudio })));
const PublicCard = lazy(() => import('./components/card/PublicCard').then(module => ({ default: module.PublicCard })));
const AdminLayout = lazy(() => import('./components/admin/AdminLayout').then(module => ({ default: module.AdminLayout })));
const LoginPage = lazy(() => import('./components/auth/LoginPage').then(m => ({ default: m.LoginPage })));
const PublicEventPage = lazy(() => import('./components/events/RemoteEventPages').then(m => ({ default: m.PublicEventPage })));
const StaffEventPage = lazy(() => import('./components/events/RemoteEventPages').then(m => ({ default: m.StaffEventPage })));
const ResetPasswordPage = lazy(() => import('./components/auth/ResetPasswordPage').then(m => ({ default: m.ResetPasswordPage })));
const LegacyRecovery = lazy(() => import('./components/admin/LegacyRecovery').then(m => ({ default: m.LegacyRecovery })));
const LegacyLanding = lazy(() => import('./components/marketing/LegacyLanding').then(m => ({ default: m.LegacyLanding })));
import { AuthProvider, useAuth } from './lib/auth';
import { Loader2 } from 'lucide-react';

const UiAudit = import.meta.env.DEV ? lazy(() => import('./dev/UiAudit')) : null;

const Redirect: React.FC<{ to: string }> = ({ to }) => {
  useEffect(() => {
    window.history.replaceState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, [to]);
  return null;
};

const MainRouter: React.FC = () => {
  const { user, loading } = useAuth();
  const [currentPath, setCurrentPath] = useState(window.location.pathname);
  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  if (import.meta.env.DEV && currentPath === '/__ui-audit' && UiAudit) return <Suspense fallback={<p>Loading local UI review…</p>}><UiAudit /></Suspense>;
  if (currentPath === '/design-studio' || currentPath === '/studio') return <DesignStudio />;
  if (currentPath === '/recover-data') return <main className="max-w-3xl mx-auto p-8 space-y-6"><h1 className="text-3xl">Recover your browser data</h1><LegacyRecovery /><a className="text-brand-blue" href="/login">Sign in to import into a cloud workspace</a></main>;
  if (!loading && (currentPath === '/reset-password' || currentPath === '/account/security')) return <ResetPasswordPage />;

  // Malformed percent-encoding must not crash the entire application.
  try { decodeURIComponent(currentPath); } catch {
    return <main className="max-w-lg mx-auto p-8 space-y-4"><h1 className="text-2xl">Invalid link</h1><p>This link contains invalid characters. Please request a new link from its owner.</p><a href="/">Return home</a></main>;
  }

  // Public Card Route: /card/:slug or /p/:slug (PRD §5.1, §6.2 & UX Flow §2, §5, §19)
  if (currentPath.startsWith('/card/') || currentPath.startsWith('/p/')) {
    const slug = currentPath.startsWith('/card/')
      ? currentPath.replace('/card/', '').split('/')[0]
      : currentPath.replace('/p/', '').split('/')[0];
    return <PublicCard key={slug} slug={decodeURIComponent(slug)} />;
  }

  if (currentPath.startsWith('/event/')) return <PublicEventPage slug={decodeURIComponent(currentPath.split('/')[2] || '')} />;

  // Loading Session Screen (Miro Aesthetic)
  if (loading) {
    return (
      <div className="min-h-screen bg-white text-ink flex flex-col items-center justify-center space-y-4 font-sans">
        <div className="w-12 h-12 rounded-full bg-ink text-white flex items-center justify-center font-bold text-xl shadow-md animate-pulse">
          Z
        </div>
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-slate">
          <Loader2 size={14} className="animate-spin text-brand-blue" />
          <span>Authenticating Session...</span>
        </div>
      </div>
    );
  }

  if (currentPath.startsWith('/checkin/')) {
    if (!user) return <LoginPage onSuccess={() => { window.dispatchEvent(new PopStateEvent('popstate')); }} />;
    return <StaffEventPage eventId={decodeURIComponent(currentPath.split('/')[2] || '')} onBack={() => { window.history.pushState({}, '', '/admin'); setCurrentPath('/admin'); }} />;
  }

  // Account Authentication Route: /login or /signup
  if (currentPath === '/login' || currentPath === '/signup') {
    if (user) return <Redirect to="/admin" />;

    return (
      <LoginPage
        defaultMode={currentPath === '/signup' ? 'signup' : 'signin'}
        onSuccess={() => {
          window.history.pushState({}, '', '/admin');
          setCurrentPath('/admin');
        }}
      />
    );
  }

  // Protected Admin Portal Route: /admin (Guarded)
  if (currentPath === '/admin' || currentPath.startsWith('/admin/') || currentPath === '/app' || currentPath.startsWith('/app/')) {
    if (!user) {
      return (
        <LoginPage
          defaultMode="signin"
          onSuccess={() => {
            window.dispatchEvent(new PopStateEvent('popstate'));
          }}
        />
      );
    }
    return <AdminLayout />;
  }

  if (currentPath === '/') return <LegacyLanding />;
  return <main className="min-h-screen flex items-center justify-center p-6 bg-surface"><section className="card max-w-md"><h1 className="text-3xl">This page isn't here</h1><p className="text-slate my-4">Check the link, or head back to Zuntra.</p><a className="btn btn-primary" href="/">Return home</a></section></main>;
};
export function App() { return <AuthProvider><Suspense fallback={<main className="min-h-screen flex items-center justify-center bg-surface"><p role="status">Opening Zuntra…</p></main>}><MainRouter /></Suspense></AuthProvider>; }
