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
const TopicPageView = lazy(() => import('./components/marketing/TopicPages').then(m => ({ default: m.TopicPageView })));
const PricingPage = lazy(() => import('./components/marketing/pages/PricingPage').then(m => ({ default: m.PricingPage })));
const ProductPage = lazy(() => import('./components/marketing/pages/ProductPage').then(m => ({ default: m.ProductPage })));
const SolutionsPage = lazy(() => import('./components/marketing/pages/SolutionsPage').then(m => ({ default: m.SolutionsPage })));
const BlogPage = lazy(() => import('./components/marketing/pages/BlogPage').then(m => ({ default: m.BlogPage })));
const AboutPage = lazy(() => import('./components/marketing/pages/AboutPage').then(m => ({ default: m.AboutPage })));
const ContactPage = lazy(() => import('./components/marketing/pages/ContactPage').then(m => ({ default: m.ContactPage })));
import { AuthProvider, useAuth } from './lib/auth';
import { Loader2 } from 'lucide-react';

const UiAudit = import.meta.env.DEV ? lazy(() => import('./dev/UiAudit')) : null;
const VisualCapture = import.meta.env.DEV ? lazy(() => import('./dev/MarketingVisualCapture')) : null;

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
    const handleLinkClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (!(e.target instanceof Element)) return;
      const target = e.target.closest<HTMLAnchorElement>('a[href]');
      if (!target) return;
      const href = target.getAttribute('href');
      if (!href || !href.startsWith('/') || href.startsWith('//') || target.target.toLowerCase() === '_blank' || target.hasAttribute('download')) return;

      const destination = new URL(href, window.location.origin);
      if (destination.origin !== window.location.origin) return;

      e.preventDefault();
      const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      if (currentUrl !== href) {
        window.history.pushState({}, '', href);
      }
      setCurrentPath(destination.pathname);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    };
    window.addEventListener('popstate', handlePopState);
    document.addEventListener('click', handleLinkClick);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      document.removeEventListener('click', handleLinkClick);
    };
  }, []);

  if (import.meta.env.DEV && currentPath === '/__ui-audit' && UiAudit) return <Suspense fallback={<p>Loading local UI review…</p>}><UiAudit /></Suspense>;
  if (import.meta.env.DEV && currentPath === '/__visual-capture' && VisualCapture) return <Suspense fallback={<p>Loading visual capture harness…</p>}><VisualCapture /></Suspense>;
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

  if (currentPath.startsWith('/checkin/')) {
    if (loading) {
      return (
        <div className="min-h-screen bg-white text-ink flex items-center justify-center font-sans">
          <Loader2 size={18} className="animate-spin text-brand-blue" />
        </div>
      );
    }
    if (!user) return <LoginPage onSuccess={() => { window.dispatchEvent(new PopStateEvent('popstate')); }} />;
    return <StaffEventPage eventId={decodeURIComponent(currentPath.split('/')[2] || '')} onBack={() => { window.history.pushState({}, '', '/admin'); setCurrentPath('/admin'); }} />;
  }

  // Account Authentication Route: /login or /signup
  if (currentPath === '/login' || currentPath === '/signup') {
    if (loading) {
      return (
        <div className="min-h-screen bg-white text-ink flex items-center justify-center font-sans">
          <Loader2 size={18} className="animate-spin text-brand-blue" />
        </div>
      );
    }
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
    if (loading) {
      return (
        <div className="min-h-screen bg-white text-ink flex flex-col items-center justify-center space-y-4 font-sans">
          <div className="w-12 h-12 rounded-full bg-ink text-white flex items-center justify-center font-bold text-xl shadow-md animate-pulse">
            Z
          </div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-slate">
            <Loader2 size={14} className="animate-spin text-brand-blue" />
            <span>Opening workspace…</span>
          </div>
        </div>
      );
    }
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

  // Dedicated marketing pages with unique layouts
  const topicSlug = currentPath.startsWith('/') ? currentPath.slice(1) : currentPath;
  if (topicSlug === 'pricing') return <PricingPage />;
  if (topicSlug === 'product') return <ProductPage />;
  if (topicSlug === 'solutions') return <SolutionsPage />;
  if (topicSlug === 'blog') return <BlogPage />;
  if (topicSlug === 'about') return <AboutPage />;
  if (topicSlug === 'contact-us' || topicSlug === 'contact') return <ContactPage />;

  // Focused detail pages: each route supplies its own offer, proof, and CTA content.
  const MARKETING_SLUGS = new Set([
    // 02 — Product
    'digital-business-cards',
    'qr-business-cards',
    'nfc-business-cards',
    'email-signatures',
    'virtual-backgrounds',
    'digital-wallet',
    'wallet',
    'contact-management',
    'lead-capture',
    'analytics',
    // 03 — Solutions
    'solutions',
    'individuals',
    'for-individuals',
    'freelancers',
    'for-freelancers',
    'small-business',
    'for-small-businesses',
    'teams',
    'for-teams',
    'business',
    'enterprise',
    'for-enterprise',
    'for-enterprises',
    'sales-teams',
    'recruiters-and-networking',
    // 04 — Pricing
    'pricing',
    // 05 — Resources
    'how-it-works',
    'resources',
    'blog',
    'guides',
    'help',
    'help-center',
    'faq',
    'faqs',
    'contact',
    'contact-support',
    // 06 — Company and legal
    'company',
    'about',
    'about-us',
    'contact-us',
    'book-a-demo',
    'demo',
    'careers',
    'privacy',
    'terms',
    'security',
  ]);
  if (MARKETING_SLUGS.has(topicSlug)) {
    return <TopicPageView slug={topicSlug} />;
  }

  return <main className="min-h-screen flex items-center justify-center p-6 bg-surface"><section className="card max-w-md"><h1 className="text-3xl">This page isn't here</h1><p className="text-slate my-4">Check the link, or head back to Zuntra.</p><a className="btn btn-primary" href="/">Return home</a></section></main>;
};
export function App() { return <AuthProvider><Suspense fallback={<main className="min-h-screen flex items-center justify-center bg-surface"><p role="status">Opening Zuntra…</p></main>}><MainRouter /></Suspense></AuthProvider>; }
