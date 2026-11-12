import { useState, useEffect, lazy, Suspense } from 'react';
import type React from 'react';
const DesignStudio = lazy(() => import('./components/studio/DesignStudio').then(module => ({ default: module.DesignStudio })));
const PublicCard = lazy(() => import('./components/card/PublicCard').then(module => ({ default: module.PublicCard })));
const AdminLayout = lazy(() => import('./components/admin/AdminLayout').then(module => ({ default: module.AdminLayout })));
const LoginPage = lazy(() => import('./components/auth/LoginPage').then(m => ({ default: m.LoginPage })));
const PublicEventPage = lazy(() => import('./components/events/RemoteEventPages').then(m => ({ default: m.PublicEventPage })));
const StaffEventPage = lazy(() => import('./components/events/RemoteEventPages').then(m => ({ default: m.StaffEventPage })));
const ResetPasswordPage = lazy(() => import('./components/auth/ResetPasswordPage').then(m => ({ default: m.ResetPasswordPage })));
const ClaimPage = lazy(() => import('./components/claim/ClaimPage').then(m => ({ default: m.ClaimPage })));
const RecoveryCodeGate = lazy(() => import('./components/auth/RecoveryCodeGate').then(m => ({ default: m.RecoveryCodeGate })));
const LegacyRecovery = lazy(() => import('./components/admin/LegacyRecovery').then(m => ({ default: m.LegacyRecovery })));

// Core Landing & Overview Pages
const HomePage = lazy(() => import('./pages/HomePage'));
const PricingPage = lazy(() => import('./pages/PricingPage'));
const ProductPage = lazy(() => import('./pages/ProductPage'));
const SolutionsPage = lazy(() => import('./pages/SolutionsPage'));
const BlogPage = lazy(() => import('./pages/BlogPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));

// Product Pages
const DigitalBusinessCardsPage = lazy(() => import('./pages/product/DigitalBusinessCardsPage'));
const QrBusinessCardsPage = lazy(() => import('./pages/product/QrBusinessCardsPage'));
const NfcBusinessCardsPage = lazy(() => import('./pages/product/NfcBusinessCardsPage'));
const ExecutiveCardDemoPage = lazy(() => import('./pages/product/ExecutiveCardDemoPage'));
const ShowcaseCardPage = lazy(() => import('./pages/product/ShowcaseCardPage'));
const CreatorCardPage = lazy(() => import('./pages/product/CreatorCardPage'));
const EmailSignaturesPage = lazy(() => import('./pages/product/EmailSignaturesPage'));
const VirtualBackgroundsPage = lazy(() => import('./pages/product/VirtualBackgroundsPage'));
const DigitalWalletPage = lazy(() => import('./pages/product/DigitalWalletPage'));
const ContactManagementPage = lazy(() => import('./pages/product/ContactManagementPage'));
const LeadCapturePage = lazy(() => import('./pages/product/LeadCapturePage'));
const AnalyticsPage = lazy(() => import('./pages/product/AnalyticsPage'));

// Solutions Pages
const IndividualsPage = lazy(() => import('./pages/solutions/IndividualsPage'));
const FreelancersPage = lazy(() => import('./pages/solutions/FreelancersPage'));
const SmallBusinessPage = lazy(() => import('./pages/solutions/SmallBusinessPage'));
const TeamsPage = lazy(() => import('./pages/solutions/TeamsPage'));
const EnterprisePage = lazy(() => import('./pages/solutions/EnterprisePage'));
const SalesTeamsPage = lazy(() => import('./pages/solutions/SalesTeamsPage'));
const RecruitersPage = lazy(() => import('./pages/solutions/RecruitersPage'));

// Company & Resource Pages
const HowItWorksPage = lazy(() => import('./pages/company/HowItWorksPage'));
const FaqPage = lazy(() => import('./pages/company/FaqPage'));
const HelpCenterPage = lazy(() => import('./pages/company/HelpCenterPage'));
const CareersPage = lazy(() => import('./pages/company/CareersPage'));
const PrivacyPolicyPage = lazy(() => import('./pages/company/PrivacyPolicyPage'));
const TermsOfServicePage = lazy(() => import('./pages/company/TermsOfServicePage'));
const SecurityPage = lazy(() => import('./pages/company/SecurityPage'));
const BookDemoPage = lazy(() => import('./pages/company/BookDemoPage'));
import { AuthProvider, useAuth } from './lib/auth';
import { updatePageSEO } from './utils/seo';
import { Loader2 } from 'lucide-react';

const UiAudit = import.meta.env.DEV ? lazy(() => import('./dev/UiAudit')) : null;
const DemoCapture = import.meta.env.DEV ? lazy(() => import('./dev/DemoCapture')) : null;
const VisualCapture = import.meta.env.DEV ? lazy(() => import('./dev/MarketingVisualCapture')) : null;

// `/pricing/` and `/pricing` are the same page; keep one canonical form for routing.
const normalizePath = (path: string) => path.length > 1 ? path.replace(/\/+$/, '') || '/' : path;

const scrollToHash = (hash: string, attempts = 12) => {
  let id = hash.slice(1);
  try { id = decodeURIComponent(id); } catch { /* use raw id */ }
  const target = id ? document.getElementById(id) : null;
  if (target) target.scrollIntoView();
  else if (attempts > 0) window.setTimeout(() => scrollToHash(hash, attempts - 1), 50);
};

const NotFound: React.FC = () => {
  useEffect(() => {
    updatePageSEO({
      title: 'Page Not Found — HeyHeyy',
      description: 'The HeyHeyy page you requested could not be found. Check the address or return to the homepage.',
      canonicalPath: window.location.pathname,
      noIndex: true,
    });
  }, []);
  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-surface font-sans">
      <section className="bg-white border border-hairline p-8 rounded-2xl shadow-sm max-w-md text-center space-y-4">
        <h1 className="text-2xl font-bold text-ink">Page Not Found</h1>
        <p className="text-slate text-sm">We couldn't find the page you're looking for. Check the URL or return home.</p>
        <a className="inline-block px-5 py-2.5 rounded-full bg-ink text-white text-xs font-semibold hover:bg-charcoal transition-colors" href="/">
          Return Home
        </a>
      </section>
    </main>
  );
};

const RouteSEO: React.FC<{
  title: string;
  description: string;
  canonicalPath?: string;
  noIndex?: boolean;
}> = ({ title, description, canonicalPath, noIndex = true }) => {
  useEffect(() => {
    updatePageSEO({ title, description, canonicalPath, noIndex });
  }, [title, description, canonicalPath, noIndex]);
  return null;
};

const Redirect: React.FC<{ to: string }> = ({ to }) => {
  useEffect(() => {
    window.history.replaceState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, [to]);
  return null;
};

const MainRouter: React.FC = () => {
  const { user, loading, pendingRecoveryCode } = useAuth();
  const [currentPath, setCurrentPath] = useState(() => normalizePath(window.location.pathname));
  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(normalizePath(window.location.pathname));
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
      setCurrentPath(normalizePath(destination.pathname));
      if (destination.hash) window.setTimeout(() => scrollToHash(destination.hash), 0);
      else window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    };
    window.addEventListener('popstate', handlePopState);
    document.addEventListener('click', handleLinkClick);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      document.removeEventListener('click', handleLinkClick);
    };
  }, []);

  if (import.meta.env.DEV && currentPath === '/__ui-audit' && UiAudit) return <Suspense fallback={<p>Loading local UI review…</p>}><UiAudit /></Suspense>;
  if (import.meta.env.DEV && currentPath === '/__demo-capture' && DemoCapture) return <Suspense fallback={<p>Loading…</p>}><DemoCapture /></Suspense>;
  if (import.meta.env.DEV && currentPath === '/__visual-capture' && VisualCapture) return <Suspense fallback={<p>Loading visual capture harness…</p>}><VisualCapture /></Suspense>;
  if (currentPath === '/design-studio' || currentPath === '/studio') return <DesignStudio />;
  if (currentPath === '/recover-data') return <><RouteSEO title="Recover Browser Data — HeyHeyy" description="Recover eligible HeyHeyy card and contact data stored in this browser and import it into your secure workspace." canonicalPath="/recover-data" /><main className="max-w-3xl mx-auto p-8 space-y-6"><h1 className="text-3xl">Recover your browser data</h1><LegacyRecovery /><a className="text-brand-blue" href="/login">Sign in to import into a cloud workspace</a></main></>;
  if (user && pendingRecoveryCode) return <><RouteSEO title="Save Your Recovery Code — HeyHeyy" description="Save the private recovery code for your HeyHeyy account before continuing to your workspace." canonicalPath="/admin" /><RecoveryCodeGate /></>;
  if (currentPath.startsWith('/claim/')) {
    const seo = <RouteSEO title="Claim Your Digital Card — HeyHeyy" description="Securely claim the HeyHeyy digital card your organization prepared for you and finish setting up your account." canonicalPath={currentPath} />;
    if (loading) return <>{seo}<div className="min-h-screen bg-white flex items-center justify-center"><Loader2 size={18} className="animate-spin text-brand-blue" /></div></>;
    return <>{seo}<ClaimPage key={currentPath} token={decodeURIComponent(currentPath.split('/')[2] || '')} /></>;
  }
  if (currentPath === '/reset-password' || currentPath === '/account/security') {
    if (loading) return <div className="min-h-screen bg-white flex items-center justify-center"><Loader2 size={18} className="animate-spin text-brand-blue" /></div>;
    return <ResetPasswordPage />;
  }

  // Malformed percent-encoding must not crash the entire application.
  try { decodeURIComponent(currentPath); } catch {
    return <><RouteSEO title="Invalid Link — HeyHeyy" description="This HeyHeyy link contains invalid characters and cannot be opened. Request a new link from its owner." canonicalPath={currentPath} /><main className="max-w-lg mx-auto p-8 space-y-4"><h1 className="text-2xl">Invalid link</h1><p>This link contains invalid characters. Please request a new link from its owner.</p><a href="/">Return home</a></main></>;
  }

  // Public Card Route: /card/:slug or /p/:slug (PRD §5.1, §6.2 & UX Flow §2, §5, §19)
  if (currentPath.startsWith('/card/') || currentPath.startsWith('/p/')) {
    const slug = currentPath.startsWith('/card/')
      ? currentPath.replace('/card/', '').split('/')[0]
      : currentPath.replace('/p/', '').split('/')[0];
    return <><RouteSEO title="Digital Business Card — HeyHeyy" description="Open this HeyHeyy digital business card to view current contact details and save them directly to your device." canonicalPath={currentPath} /><PublicCard key={slug} slug={decodeURIComponent(slug)} /></>;
  }

  if (currentPath.startsWith('/event/')) return <><RouteSEO title="Event Registration — HeyHeyy" description="View event details, select a ticket type and register for this event through HeyHeyy." canonicalPath={currentPath} noIndex={false} /><PublicEventPage slug={decodeURIComponent(currentPath.split('/')[2] || '')} /></>;

  if (currentPath.startsWith('/checkin/')) {
    const seo = <RouteSEO title="Event Check-In — HeyHeyy" description="Private event check-in workspace for authorized HeyHeyy event staff." canonicalPath={currentPath} />;
    if (loading) {
      return (
        <>{seo}<div className="min-h-screen bg-white text-ink flex items-center justify-center font-sans">
          <Loader2 size={18} className="animate-spin text-brand-blue" />
        </div></>
      );
    }
    if (!user) return <LoginPage onSuccess={() => { window.dispatchEvent(new PopStateEvent('popstate')); }} />;
    return <>{seo}<StaffEventPage eventId={decodeURIComponent(currentPath.split('/')[2] || '')} onBack={() => { window.history.pushState({}, '', '/admin'); setCurrentPath('/admin'); }} /></>;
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
    const seo = <RouteSEO title="Workspace Dashboard — HeyHeyy" description="Manage your HeyHeyy cards, contacts, leads, events, analytics and team settings from your private workspace." canonicalPath={currentPath.startsWith('/app') ? '/app' : '/admin'} />;
    if (loading) {
      return (
        <>{seo}<div className="min-h-screen bg-white text-ink flex flex-col items-center justify-center space-y-4 font-sans">
          <div className="w-12 h-12 rounded-full bg-ink text-white flex items-center justify-center font-bold text-xl shadow-md animate-pulse">
            H
          </div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-slate">
            <Loader2 size={14} className="animate-spin text-brand-blue" />
            <span>Opening workspace…</span>
          </div>
        </div></>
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
    return <>{seo}<AdminLayout /></>;
  }

  if (currentPath === '/') return <HomePage />;

  const slug = (currentPath.startsWith('/') ? currentPath.slice(1) : currentPath).toLowerCase();

  // Core Pages
  if (slug === 'pricing') return <PricingPage />;
  if (slug === 'product') return <ProductPage />;
  if (slug === 'solutions') return <SolutionsPage />;
  if (slug === 'blog') return <BlogPage />;
  if (slug === 'about' || slug === 'about-us' || slug === 'company') return <AboutPage />;
  if (slug === 'contact' || slug === 'contact-us' || slug === 'contact-support') return <ContactPage />;

  // Product Feature Pages
  if (slug === 'digital-business-cards') return <DigitalBusinessCardsPage />;
  if (slug === 'qr-business-cards') return <QrBusinessCardsPage />;
  if (slug === 'nfc-business-cards') return <NfcBusinessCardsPage />;
  if (slug === 'executive-card-demo') return <ExecutiveCardDemoPage />;
  if (slug === 'showcase-card') return <ShowcaseCardPage />;
  if (slug === 'creator-card') return <CreatorCardPage />;
  if (slug === 'email-signatures') return <EmailSignaturesPage />;
  if (slug === 'virtual-backgrounds') return <VirtualBackgroundsPage />;
  if (slug === 'digital-wallet' || slug === 'wallet') return <DigitalWalletPage />;
  if (slug === 'contact-management') return <ContactManagementPage />;
  if (slug === 'lead-capture') return <LeadCapturePage />;
  if (slug === 'analytics') return <AnalyticsPage />;

  // Solutions Pages
  if (slug === 'individuals' || slug === 'for-individuals') return <IndividualsPage />;
  if (slug === 'freelancers' || slug === 'for-freelancers') return <FreelancersPage />;
  if (slug === 'small-business' || slug === 'for-small-businesses') return <SmallBusinessPage />;
  if (slug === 'teams' || slug === 'for-teams' || slug === 'business') return <TeamsPage />;
  if (slug === 'enterprise' || slug === 'for-enterprise' || slug === 'for-enterprises') return <EnterprisePage />;
  if (slug === 'sales-teams') return <SalesTeamsPage />;
  if (slug === 'recruiters-and-networking') return <RecruitersPage />;

  // Company & Resources Pages
  if (slug === 'how-it-works') return <HowItWorksPage />;
  if (slug === 'faq' || slug === 'faqs') return <FaqPage />;
  if (slug === 'help' || slug === 'help-center' || slug === 'guides' || slug === 'resources') return <HelpCenterPage />;
  if (slug === 'careers') return <CareersPage />;
  if (slug === 'privacy') return <PrivacyPolicyPage />;
  if (slug === 'terms') return <TermsOfServicePage />;
  if (slug === 'security') return <SecurityPage />;
  if (slug === 'book-a-demo' || slug === 'demo') return <BookDemoPage />;

  return <NotFound />;
};
export function App() { return <AuthProvider><Suspense fallback={<main className="route-loading min-h-screen flex items-center justify-center bg-surface"><p role="status">Opening HeyHeyy…</p></main>}><MainRouter /></Suspense></AuthProvider>; }
