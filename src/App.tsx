import { DesignStudio } from './components/studio/DesignStudio';
import React, { useState, useEffect } from 'react';
import { PublicCard } from './components/card/PublicCard';
import { AdminLayout } from './components/admin/AdminLayout';
import { LoginPage } from './components/auth/LoginPage';
import {
  ExternalLink,
  ArrowRight,
  Layers,
  Check,
  ChevronDown,
  Users,
  BarChart3,
  Loader2,
  Smartphone
} from 'lucide-react';
import { dataStore } from './lib/store';
import { AuthProvider, useAuth } from './lib/auth';
import { Employee } from './types';
import { PublicEventPage, StaffEventPage } from './components/events/RemoteEventPages';
import { ResetPasswordPage } from './components/auth/ResetPasswordPage';
import { LegacyRecovery } from './components/admin/LegacyRecovery';
import Button from './components/common/Button';
import { ConnectionBoard } from './components/common/ConnectionBoard';

const UiAudit = import.meta.env.DEV ? React.lazy(() => import('./dev/UiAudit')) : null;

const MainRouter: React.FC = () => {
  const { user, loading } = useAuth();
  const [currentPath, setCurrentPath] = useState(window.location.pathname);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [directoryError, setDirectoryError] = useState('');
  const [activeArchetype, setActiveArchetype] = useState<string>('all');
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    let active = true;
    setEmployees([]); setDirectoryError('');
    if (user && currentPath === '/') {
      dataStore.getActiveOrganization().then(org => org ? dataStore.getEmployees() : []).then(cards => { if(active) setEmployees(cards); }).catch(() => { if(active) setDirectoryError('Your card previews could not be loaded. Open your workspace to retry.'); });
    }
    return () => { active = false; };
  }, [user?.id, currentPath]);

  if (import.meta.env.DEV && currentPath === '/__ui-audit' && UiAudit) return <React.Suspense fallback={<p>Loading local UI review…</p>}><UiAudit /></React.Suspense>;
  if (currentPath === '/design-studio') return <DesignStudio />;
  if (currentPath === '/recover-data') return <main className="max-w-3xl mx-auto p-8 space-y-6"><h1 className="text-3xl">Recover your browser data</h1><LegacyRecovery /><a className="text-brand-blue" href="/login">Sign in to import into a cloud workspace</a></main>;
  if (!loading && currentPath === '/reset-password') return <ResetPasswordPage />;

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
    if (user) {
      window.history.replaceState({}, '', '/admin');
      return <AdminLayout />;
    }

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
  if (currentPath === '/admin' || currentPath.startsWith('/admin/')) {
    if (!user) {
      window.history.replaceState({}, '', '/login');
      return (
        <LoginPage
          defaultMode="signin"
          onSuccess={() => {
            window.history.pushState({}, '', '/admin');
            setCurrentPath('/admin');
          }}
        />
      );
    }
    return <AdminLayout />;
  }

const DEMO_SHOWCASE_CARDS: Employee[] = [
  {
    id: 'demo-1',
    employee_id: 'CORP-01',
    full_name: 'Alex Morgan',
    job_title: 'Partner & Design Director',
    slug: 'sample-alex',
    company_name: 'Form & Field',
    card_type: 'business',
    card_template: 'minimal',
    is_active: true,
    department_id: 'design',
    bio: 'Leading brand and digital product architecture for modern ventures.',
    email: 'alex@formandfield.co',
    phone: '+1 (415) 890-2134',
    profile_photo_url: '',
    linkedin_url: 'https://linkedin.com',
    website_url: 'https://formandfield.co',
    whatsapp_number: '',
    location: 'San Francisco, CA',
    created_at: '2026-09-01',
    updated_at: '2026-09-01',
  },
  {
    id: 'demo-2',
    employee_id: 'PASS-884',
    full_name: 'Dr. Elena Rostova',
    job_title: 'Keynote Speaker · Autonomous Systems',
    slug: 'elena-rostova',
    company_name: 'Apex AI Summit 2026',
    card_type: 'event_pass',
    card_template: 'event_pass',
    is_active: true,
    department_id: 'speakers',
    bio: 'Keynote on neural architectures and multi-agent coordination.',
    email: 'e.rostova@summit.ai',
    phone: '',
    profile_photo_url: '',
    linkedin_url: 'https://linkedin.com',
    website_url: 'https://summit.ai',
    whatsapp_number: '',
    location: 'Zurich & San Francisco',
    created_at: '2026-09-01',
    updated_at: '2026-09-01',
  },
  {
    id: 'demo-3',
    employee_id: 'PROP-402',
    full_name: 'The Glass Pavilion',
    job_title: 'Modernist Architectural Estate · 4,200 sq ft',
    slug: 'glass-pavilion',
    company_name: 'Horizon Luxury Living',
    card_type: 'product_showcase',
    card_template: 'showcase',
    is_active: true,
    department_id: 'properties',
    bio: 'Cantilevered glass residence overlooking the Pacific coastline.',
    email: 'concierge@horizonluxury.com',
    phone: '+1 (310) 555-0199',
    profile_photo_url: '',
    linkedin_url: '',
    website_url: 'https://horizonluxury.com',
    whatsapp_number: '+1 (310) 555-0199',
    location: 'Big Sur, CA',
    created_at: '2026-09-01',
    updated_at: '2026-09-01',
  },
  {
    id: 'demo-4',
    employee_id: 'CRTR-19',
    full_name: 'Kaelen Vance',
    job_title: 'Spatial Designer & Creative Technologist',
    slug: 'kaelen-vance',
    company_name: 'Studio Prism',
    card_type: 'creator',
    card_template: 'creator',
    is_active: true,
    department_id: 'creative',
    bio: 'Crafting spatial interfaces, lighting installations, and tactile objects.',
    email: 'kaelen@studioprism.design',
    phone: '',
    profile_photo_url: '',
    linkedin_url: 'https://linkedin.com',
    website_url: 'https://studioprism.design',
    whatsapp_number: '',
    location: 'London & Tokyo',
    created_at: '2026-09-01',
    updated_at: '2026-09-01',
  },
];

  const cardsToDisplay = employees.length > 0 ? employees : DEMO_SHOWCASE_CARDS;

  const filteredCards = cardsToDisplay.filter((c) => {
    if (activeArchetype === 'all') return true;
    return (c.card_type || 'business') === activeArchetype;
  });

  const faqs = [
    {
      q: 'How does physical NFC and QR code sharing work?',
      a: 'Every card generates a permanent, SEO-friendly link and dynamic QR code. When tapped against any modern iPhone or Android via NFC, or when scanned via camera, the card opens instantly in the browser without requiring any mobile app installation.'
    },
    {
      q: 'Can recipients save my contact directly to their phone address book?',
      a: 'Yes. With 1 click on "Save Contact", an industry-standard vCard (.vcf) file is automatically downloaded and added directly into Apple Contacts, Google Contacts, or Outlook.'
    },
    {
      q: 'How do workspaces and multi-tenancy work?',
      a: 'A single user account can create unlimited independent workspaces (e.g. one for company business cards, one for an event pass, one for a real estate showcase). You can invite team members with specific roles (Owner, Admin, Member) and switch between workspaces in 1 click.'
    },
    {
      q: 'How does lead capture work from a digital card?',
      a: 'When someone views your card, they can tap "Connect / Exchange Info" to send you their name, email, phone, company, and notes. These leads are immediately synced to your workspace Lead CRM and can be exported as a CSV.'
    }
  ];

  return (
    <div className="marketing min-h-screen bg-white text-ink flex flex-col justify-between font-sans selection:bg-brand-blue/20 selection:text-ink">
      {/* Miro Signature Top Announcement Bar */}
      <div className="announcement bg-ink text-white py-2.5 px-4 text-center text-xs border-b border-charcoal flex items-center justify-center gap-3">
        <span className="bg-brand-blue text-white px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider">
          NEW
        </span>
        <span className="text-muted text-xs">
          Zuntra OS 3.0: Modern Multi-Tenant NFC Digital Passes & Live Lead CRM.
        </span>
        <a href="#archetypes" className="text-white hover:text-brand-blue font-semibold underline underline-offset-4 transition-colors hidden sm:inline-flex items-center gap-1 text-xs">
          <span>Meet your next card</span>
          <ArrowRight size={11} />
        </a>
      </div>

      {/* Miro Clean White Sticky Navigation Bar */}
      <header className="border-b border-hairline bg-white/95 backdrop-blur-md sticky top-0 z-40 transition-all">
        <div className="max-w-7xl mx-auto w-full px-6 lg:px-12 py-4 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <a href="/" className="flex items-center gap-2.5">
              <div className="brand-mark w-8 h-8 flex items-center justify-center font-bold text-sm shadow-xs">
                Z
              </div>
              <div className="flex flex-col">
                <span className="text-base font-bold text-ink tracking-tight leading-none">
                  Zuntra
                </span>
                <span className="text-[9px] font-mono tracking-widest uppercase text-slate mt-0.5">
                  Cards OS
                </span>
              </div>
            </a>

            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate">
              <a href="#archetypes" className="hover:text-ink transition-colors">Products</a>
              <a href="#features" className="hover:text-ink transition-colors">Features</a>
              <a href="#pricing" className="hover:text-ink transition-colors">Pricing</a>
              <a href="#faq" className="hover:text-ink transition-colors">FAQ</a>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 pr-1">
                  {user.avatar_url ? (
                    <img
                      src={user.avatar_url}
                      alt={user.full_name}
                      className="w-7 h-7 rounded-full object-cover border border-hairline shrink-0"
                    />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-ink text-white flex items-center justify-center text-xs font-bold shrink-0">
                      {(user.full_name ?? '?').charAt(0)}
                    </div>
                  )}
                  <span className="text-xs font-medium text-ink hidden sm:inline truncate max-w-36">
                    {user.full_name}
                  </span>
                </div>
                <a
                  href="/admin"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white bg-ink hover:bg-charcoal rounded-full transition-all shadow-xs cursor-pointer"
                >
                  <span>Dashboard</span>
                  <ArrowRight size={13} />
                </a>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <a
                  href="/login"
                  className="px-4 py-2 text-xs font-semibold text-ink hover:text-brand-blue transition-colors cursor-pointer"
                >
                  Log In
                </a>
                <a
                  href="/signup"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white bg-ink hover:bg-charcoal rounded-full transition-all shadow-xs cursor-pointer"
                >
                  <span>Get Started</span>
                  <ArrowRight size={13} />
                </a>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main SaaS Marketing Landing Page */}
      <main className="flex-1">
        {/* Miro Hero Section (Oversized 80px typography & Pill CTAs) */}
        <section className="hero relative overflow-hidden pt-16 pb-20 lg:pt-28 lg:pb-32 border-b border-hairline">
          <div className="max-w-7xl mx-auto px-6 lg:px-12 text-center space-y-8">
            <div className="hero-tag inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-surface border border-hairline text-xs font-medium text-slate shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-brand-blue animate-pulse" />
              <span>A little card. A world of possibilities.</span>
            </div>

            <h1 className="text-5xl sm:text-7xl lg:text-8xl text-ink font-semibold tracking-[-2px] max-w-5xl mx-auto leading-[1.05]">
              Great connections.<br />One simple card.
            </h1>

            <p className="text-base sm:text-xl text-slate max-w-2xl mx-auto leading-relaxed font-normal">
              Bring your people, events, and ideas together. Create a digital card, share it with a tap, and turn every introduction into a connection.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-4">
              <a
                href={user ? "/admin" : "/signup"}
                className="w-full sm:w-auto px-8 py-3.5 rounded-full bg-ink hover:bg-charcoal text-white text-sm font-semibold transition-all shadow-md inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{user ? 'Open Workspace Dashboard' : 'Start Free Workspace'}</span>
                <ArrowRight size={15} />
              </a>
              <a
                href="#matrix"
                className="w-full sm:w-auto px-8 py-3.5 rounded-full bg-white border border-ink hover:bg-surface text-ink text-sm font-semibold transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Explore the cards</span>
              </a>
            </div>

            <ConnectionBoard />

            {/* Social Proof */}
            <div className="pt-12 text-center">
              <p className="text-xs font-mono uppercase tracking-widest text-steel mb-4">
                Powering forward-thinking organizations, conferences & showcases
              </p>
              <div className="flex flex-wrap items-center justify-center gap-8 text-xs font-semibold text-slate tracking-wider">
                <span>ZUNTRA DIGITAL</span>
                <span>•</span>
                <span>APEX AI SUMMIT</span>
                <span>•</span>
                <span>HORIZON LUXURY</span>
                <span>•</span>
                <span>STUDIO PRISM</span>
              </div>
            </div>
          </div>
        </section>

        {/* MIRO SIGNATURE: 4-Column Vibrant Product Identity Matrix (The "Album Cover" Row) */}
        <section id="matrix" className="py-20 lg:py-28 border-b border-hairline bg-surface">
          <div className="max-w-7xl mx-auto px-6 lg:px-12 space-y-12">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="text-xs font-mono uppercase tracking-widest text-brand-blue font-bold">
                  Made for your world
                </span>
                <h2 className="text-3xl sm:text-5xl text-ink font-semibold tracking-[-1px] mt-2">
                  Tailored identities for every use case.
                </h2>
                <p className="text-sm sm:text-base text-slate mt-2 max-w-xl">
                  From your first introduction to your next big event, find a card that feels like you.
                </p>
              </div>

              <a
                href="/signup"
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-ink text-white text-xs font-semibold hover:bg-charcoal transition-colors shrink-0"
              >
                <span>Create your card</span>
                <ArrowRight size={13} />
              </a>
            </div>

            {/* 4 Vibrant Miro Cards (Coral, Magenta, Blue, Purple) */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* 1. Volcanic Coral: Corporate B2B (M2.7) */}
              <div className="product-tile p-8 rounded-[28px] bg-yellow-light flex flex-col justify-between min-h-[380px] shadow-lg transition-transform hover:-translate-y-1.5 duration-200">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur-xs text-[10px] font-mono uppercase tracking-wider font-bold">
                      Business 3.0
                    </span>
                    <span className="text-xs font-mono opacity-80">NFC Ready</span>
                  </div>
                  <h3 className="text-2xl font-bold tracking-tight">
                    Corporate Team Cards
                  </h3>
                  <p className="text-xs text-white/90 leading-relaxed">
                    Deploy unified employee smart cards with 1-click vCard save, corporate domain branding, and real-time CRM capture.
                  </p>
                </div>
                <div className="pt-6 border-t border-white/20">
                  <a
                    href="/design-studio?template=minimal"
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-2.5 px-4 rounded-full bg-white text-brand-blue hover:bg-white/90 font-semibold text-xs transition-colors flex items-center justify-between"
                  >
                    <span>Preview Live B2B Card</span>
                    <ArrowRight size={13} />
                  </a>
                </div>
              </div>

              {/* 2. Vibrant Magenta: Event & Speaker Passes (Music 2.6) */}
              <div className="product-tile p-8 rounded-[28px] bg-rose-light flex flex-col justify-between min-h-[380px] shadow-lg transition-transform hover:-translate-y-1.5 duration-200">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur-xs text-[10px] font-mono uppercase tracking-wider font-bold">
                      Summit Pass
                    </span>
                    <span className="text-xs font-mono opacity-80">QR Dynamic</span>
                  </div>
                  <h3 className="text-2xl font-bold tracking-tight">
                    VIP & Speaker Passes
                  </h3>
                  <p className="text-xs text-white/90 leading-relaxed">
                    Digital conference badges, keynote speaker profiles, and VIP access passes with live scanning and schedule links.
                  </p>
                </div>
                <div className="pt-6 border-t border-white/20">
                  <a
                    href="/design-studio?template=event_pass"
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-2.5 px-4 rounded-full bg-white text-[#c026d3] hover:bg-white/90 font-semibold text-xs transition-colors flex items-center justify-between"
                  >
                    <span>Preview Live Event Pass</span>
                    <ArrowRight size={13} />
                  </a>
                </div>
              </div>

              {/* 3. Electric Blue: Luxury Real Estate & Showcase (Hailuo) */}
              <div className="product-tile p-8 rounded-[28px] bg-teal-light flex flex-col justify-between min-h-[380px] shadow-lg transition-transform hover:-translate-y-1.5 duration-200">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur-xs text-[10px] font-mono uppercase tracking-wider font-bold">
                      Showcase
                    </span>
                    <span className="text-xs font-mono opacity-80">Media Rich</span>
                  </div>
                  <h3 className="text-2xl font-bold tracking-tight">
                    Real Estate & Products
                  </h3>
                  <p className="text-xs text-white/90 leading-relaxed">
                    Interactive architectural spec sheets, penthouse portfolios, and direct high-value buyer inquiry capture.
                  </p>
                </div>
                <div className="pt-6 border-t border-white/20">
                  <a
                    href="/design-studio?template=showcase"
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-2.5 px-4 rounded-full bg-white text-blue-pressed hover:bg-white/90 font-semibold text-xs transition-colors flex items-center justify-between"
                  >
                    <span>Preview Luxury Listing</span>
                    <ArrowRight size={13} />
                  </a>
                </div>
              </div>

              {/* 4. Royal Purple: Creator & Portfolio (Speech 2.8) */}
              <div className="product-tile p-8 rounded-[28px] bg-orange-light flex flex-col justify-between min-h-[380px] shadow-lg transition-transform hover:-translate-y-1.5 duration-200">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur-xs text-[10px] font-mono uppercase tracking-wider font-bold">
                      Creator 3D
                    </span>
                    <span className="text-xs font-mono opacity-80">Spatial</span>
                  </div>
                  <h3 className="text-2xl font-bold tracking-tight">
                    Creator & Portfolios
                  </h3>
                  <p className="text-xs text-white/90 leading-relaxed">
                    Curated brand identities for artists, spatial designers, and influencers with direct social and commission links.
                  </p>
                </div>
                <div className="pt-6 border-t border-white/20">
                  <a
                    href="/design-studio?template=creator"
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-2.5 px-4 rounded-full bg-white text-[#7e22ce] hover:bg-white/90 font-semibold text-xs transition-colors flex items-center justify-between"
                  >
                    <span>Preview Creator Portfolio</span>
                    <ArrowRight size={13} />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Grid: 4 Core Pillars */}
        <section id="features" className="py-20 lg:py-28 border-b border-hairline bg-white">
          <div className="max-w-7xl mx-auto px-6 lg:px-12 space-y-16">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <span className="text-xs font-mono uppercase tracking-widest text-brand-blue font-bold">
                Platform Architecture
              </span>
              <h2 className="text-3xl sm:text-5xl text-ink font-semibold tracking-[-1px]">
                Built for scale, privacy & instant speed.
              </h2>
              <p className="text-sm sm:text-base text-slate">
                Every component is crafted for high reliability and zero app installation requirements.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="p-8 rounded-[24px] bg-surface border border-hairline space-y-4">
                <div className="w-12 h-12 rounded-full bg-ink text-white flex items-center justify-center shadow-xs">
                  <Layers size={22} />
                </div>
                <h3 className="text-xl font-semibold text-ink">
                  Multi-Tenant Workspaces
                </h3>
                <p className="text-xs text-slate leading-relaxed">
                  One account powers unlimited isolated workspaces. Switch between companies, conferences, and clients in 1 click.
                </p>
              </div>

              <div className="p-8 rounded-[24px] bg-surface border border-hairline space-y-4">
                <div className="w-12 h-12 rounded-full bg-ink text-white flex items-center justify-center shadow-xs">
                  <Smartphone size={22} />
                </div>
                <h3 className="text-xl font-semibold text-ink">
                  Universal NFC & QR
                </h3>
                <p className="text-xs text-slate leading-relaxed">
                  Tap against any modern phone or scan with native camera. Opens directly in the browser with 100dvh responsiveness.
                </p>
              </div>

              <div className="p-8 rounded-[24px] bg-surface border border-hairline space-y-4">
                <div className="w-12 h-12 rounded-full bg-ink text-white flex items-center justify-center shadow-xs">
                  <Users size={22} />
                </div>
                <h3 className="text-xl font-semibold text-ink">
                  Two-Way Lead CRM
                </h3>
                <p className="text-xs text-slate leading-relaxed">
                  Recipients exchange their contact info in 1 tap, automatically syncing directly to your workspace CRM with CSV export.
                </p>
              </div>

              <div className="p-8 rounded-[24px] bg-surface border border-hairline space-y-4">
                <div className="w-12 h-12 rounded-full bg-ink text-white flex items-center justify-center shadow-xs">
                  <BarChart3 size={22} />
                </div>
                <h3 className="text-xl font-semibold text-ink">
                  Real-time Telemetry
                </h3>
                <p className="text-xs text-slate leading-relaxed">
                  Audit views, QR scans, vCard saves, and link interactions with 7d, 30d, and 90d analytics and department breakdown.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Live Interactive Filter & Preview Matrix */}
        <section id="archetypes" className="py-20 lg:py-28 border-b border-hairline bg-surface">
          <div className="max-w-7xl mx-auto px-6 lg:px-12 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="text-xs font-mono uppercase tracking-widest text-brand-blue font-bold">
                  Interactive Preview
                </span>
                <h2 className="text-3xl sm:text-4xl text-ink font-semibold tracking-[-1px] mt-1">
                  Test drive deployed live passes
                </h2>
              </div>

              {directoryError && <p role="alert" className="text-sm text-red-700">{directoryError}</p>}
              {/* Miro Pill Tabs */}
              <div className="flex flex-wrap items-center gap-1 bg-white p-1 rounded-full border border-hairline shadow-2xs">
                <Button variant="ghost"
                  onClick={() => setActiveArchetype('all')}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    activeArchetype === 'all'
                      ? 'bg-ink text-white shadow-xs'
                      : 'text-slate hover:text-ink'
                  }`}
                >
                  All Models
                </Button>
                <Button variant="ghost"
                  onClick={() => setActiveArchetype('business')}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    activeArchetype === 'business'
                      ? 'bg-ink text-white shadow-xs'
                      : 'text-slate hover:text-ink'
                  }`}
                >
                  Corporate
                </Button>
                <Button variant="ghost"
                  onClick={() => setActiveArchetype('event_pass')}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    activeArchetype === 'event_pass'
                      ? 'bg-ink text-white shadow-xs'
                      : 'text-slate hover:text-ink'
                  }`}
                >
                  Event Passes
                </Button>
                <Button variant="ghost"
                  onClick={() => setActiveArchetype('product_showcase')}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    activeArchetype === 'product_showcase'
                      ? 'bg-ink text-white shadow-xs'
                      : 'text-slate hover:text-ink'
                  }`}
                >
                  Showcase
                </Button>
                <Button variant="ghost"
                  onClick={() => setActiveArchetype('creator')}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    activeArchetype === 'creator'
                      ? 'bg-ink text-white shadow-xs'
                      : 'text-slate hover:text-ink'
                  }`}
                >
                  Creators
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredCards.map((card) => (
                <a
                  key={card.id}
                  href={`/card/${card.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="group bg-white border border-hairline hover:border-ink rounded-[28px] p-6 transition-all duration-200 shadow-2xs hover:shadow-lg flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono uppercase tracking-wider font-bold px-2.5 py-1 rounded-full bg-surface-soft text-slate">
                        {card.card_type === 'event_pass' ? 'Event Pass' : card.card_type === 'product_showcase' ? 'Showcase' : card.card_type === 'creator' ? 'Creator' : 'Business'}
                      </span>
                      <ExternalLink size={14} className="text-steel group-hover:text-ink transition-colors" />
                    </div>

                    <div className="w-16 h-16 rounded-full overflow-hidden border border-hairline bg-surface-soft flex items-center justify-center text-ink font-bold text-sm shrink-0">
                      {card.profile_photo_url ? (
                        <img
                          src={card.profile_photo_url}
                          alt={card.full_name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          onError={(e) => {
                            (e.currentTarget as HTMLElement).style.display = 'none';
                            if (e.currentTarget.parentElement) {
                              e.currentTarget.parentElement.innerText = card.full_name.slice(0, 2).toUpperCase();
                            }
                          }}
                        />
                      ) : (
                        <span>{card.full_name.slice(0, 2).toUpperCase()}</span>
                      )}
                    </div>

                    <div>
                      <h4 className="text-lg font-bold text-ink group-hover:text-brand-blue transition-colors">
                        {card.full_name}
                      </h4>
                      <p className="text-xs text-slate mt-0.5 font-medium line-clamp-1">
                        {card.job_title}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-surface-soft flex items-center justify-between text-xs font-semibold text-ink">
                    <span>Open Live Pass</span>
                    <ArrowRight size={13} className="text-brand-blue group-hover:translate-x-1 transition-transform" />
                  </div>
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* Miro Pricing Surface ("Token Plan" Clean Tiers) */}
        <section id="pricing" className="py-20 lg:py-28 border-b border-hairline bg-white">
          <div className="max-w-7xl mx-auto px-6 lg:px-12 space-y-16">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <span className="text-xs font-mono uppercase tracking-widest text-brand-blue font-bold">
                Pricing & Subscription
              </span>
              <h2 className="text-3xl sm:text-5xl text-ink font-semibold tracking-[-1px]">
                Simple, transparent pricing.
              </h2>
              <p className="text-sm sm:text-base text-slate">
                Choose the capacity your team or conference needs. Cancel anytime.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
              {/* Starter */}
              <div className="p-8 rounded-[32px] bg-white border border-hairline flex flex-col justify-between space-y-8 shadow-xs">
                <div className="space-y-4">
                  <span className="text-xs font-mono uppercase tracking-wider text-slate font-bold">
                    Starter
                  </span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-5xl font-bold text-ink">$0</span>
                    <span className="text-xs font-mono text-steel">/month</span>
                  </div>
                  <p className="text-xs text-slate leading-relaxed">
                    Perfect for individuals, creators, and testing your first card passes.
                  </p>
                  <ul className="space-y-3 text-xs text-charcoal pt-4 border-t border-hairline">
                    <li className="flex items-center gap-2"><Check size={15} className="text-brand-blue" /> 1 Workspace</li>
                    <li className="flex items-center gap-2"><Check size={15} className="text-brand-blue" /> Up to 10 Active Cards & Passes</li>
                    <li className="flex items-center gap-2"><Check size={15} className="text-brand-blue" /> Standard Ivory & Obsidian Themes</li>
                    <li className="flex items-center gap-2"><Check size={15} className="text-brand-blue" /> Instant vCard Contact Downloads</li>
                  </ul>
                </div>

                <a
                  href="/signup"
                  className="w-full py-3 rounded-full bg-white border border-ink hover:bg-surface text-ink text-xs font-semibold text-center block transition-colors"
                >
                  Get Started Free
                </a>
              </div>

              {/* Pro (Highlighted with Miro pill) */}
              <div className="pricing-featured p-8 rounded-[32px] bg-white border-2 border-ink flex flex-col justify-between space-y-8 relative shadow-xl">
                <div className="absolute -top-3.5 left-8 px-3.5 py-1 rounded-full bg-brand-blue text-white text-[10px] font-mono uppercase font-bold tracking-wider">
                  Most Popular
                </div>
                <div className="space-y-4">
                  <span className="text-xs font-mono uppercase tracking-wider text-brand-blue font-bold">
                    Professional
                  </span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-5xl font-bold text-ink">$29</span>
                    <span className="text-xs font-mono text-steel">/month</span>
                  </div>
                  <p className="text-xs text-slate leading-relaxed">
                    For growing teams, event organizers, and active multi-workspace production.
                  </p>
                  <ul className="space-y-3 text-xs text-charcoal pt-4 border-t border-hairline">
                    <li className="flex items-center gap-2"><Check size={15} className="text-brand-blue" /> Up to 5 Workspaces</li>
                    <li className="flex items-center gap-2"><Check size={15} className="text-brand-blue" /> Up to 50 Active Cards & Passes</li>
                    <li className="flex items-center gap-2"><Check size={15} className="text-brand-blue" /> All Curated Model Themes</li>
                    <li className="flex items-center gap-2"><Check size={15} className="text-brand-blue" /> Two-Way Lead Capture & CSV Export</li>
                    <li className="flex items-center gap-2"><Check size={15} className="text-brand-blue" /> Team Collaboration with RBAC (Roles)</li>
                  </ul>
                </div>

                <a
                  href="/signup"
                  className="w-full py-3 rounded-full bg-ink hover:bg-charcoal text-white text-xs font-semibold text-center block transition-colors shadow-md"
                >
                  Start 14-Day Free Trial
                </a>
              </div>

              {/* Enterprise */}
              <div className="p-8 rounded-[32px] bg-white border border-hairline flex flex-col justify-between space-y-8 shadow-xs">
                <div className="space-y-4">
                  <span className="text-xs font-mono uppercase tracking-wider text-slate font-bold">
                    Enterprise
                  </span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-5xl font-bold text-ink">$99</span>
                    <span className="text-xs font-mono text-steel">/month</span>
                  </div>
                  <p className="text-xs text-slate leading-relaxed">
                    Dedicated infrastructure for enterprise organizations and event producers.
                  </p>
                  <ul className="space-y-3 text-xs text-charcoal pt-4 border-t border-hairline">
                    <li className="flex items-center gap-2"><Check size={15} className="text-brand-blue" /> Unlimited Workspaces & Passes</li>
                    <li className="flex items-center gap-2"><Check size={15} className="text-brand-blue" /> Custom Subdomains & Branding</li>
                    <li className="flex items-center gap-2"><Check size={15} className="text-brand-blue" /> 99.9% Dedicated Uptime SLA</li>
                    <li className="flex items-center gap-2"><Check size={15} className="text-brand-blue" /> Priority Dedicated Support</li>
                  </ul>
                </div>

                <a
                  href="/signup"
                  className="w-full py-3 rounded-full bg-white border border-ink hover:bg-surface text-ink text-xs font-semibold text-center block transition-colors"
                >
                  Contact Sales
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ Accordion Section */}
        <section id="faq" className="py-20 lg:py-28 border-b border-hairline bg-surface">
          <div className="max-w-4xl mx-auto px-6 space-y-10">
            <div className="text-center space-y-2">
              <span className="text-xs font-mono uppercase tracking-widest text-brand-blue font-bold">
                Knowledge Base
              </span>
              <h2 className="text-3xl sm:text-4xl text-ink font-semibold tracking-[-1px]">
                Frequently Asked Questions
              </h2>
            </div>

            <div className="space-y-4">
              {faqs.map((faq, i) => {
                const isOpen = openFaq === i;
                return (
                  <div key={i} className="bg-white border border-hairline rounded-[20px] overflow-hidden shadow-2xs">
                    <Button variant="ghost"
                      aria-expanded={isOpen}
                      aria-controls={`faq-answer-${i}`}
                      onClick={() => setOpenFaq(isOpen ? null : i)}
                      className="w-full p-5 sm:p-6 text-left flex items-center justify-between gap-4 cursor-pointer"
                    >
                      <span className="text-base font-semibold text-ink">
                        {faq.q}
                      </span>
                      <ChevronDown
                        size={18}
                        className={`text-steel transition-transform duration-200 shrink-0 ${isOpen ? 'rotate-180 text-ink' : ''}`}
                      />
                    </Button>
                    {isOpen && (
                      <div id={`faq-answer-${i}`} className="px-6 pb-6 text-sm text-slate leading-relaxed border-t border-surface pt-4 animate-fade-in">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* High-Impact Miro Bottom CTA Strip */}
        <section className="py-20 lg:py-28 bg-ink text-white">
          <div className="max-w-4xl mx-auto px-6 text-center space-y-8">
            <span className="px-3.5 py-1 rounded-full bg-white/10 text-white text-[11px] font-mono uppercase tracking-wider font-semibold">
              Instant Deployment
            </span>
            <h2 className="text-4xl sm:text-6xl font-semibold tracking-[-2px] leading-tight">
              Ready to modernize your company's identity?
            </h2>
            <p className="text-sm sm:text-base text-muted max-w-xl mx-auto leading-relaxed">
              Create your first multi-tenant workspace in 60 seconds. Powered by Supabase Auth and vCard 3.0 standards.
            </p>
            <div className="pt-2">
              <a
                href={user ? "/admin" : "/signup"}
                className="px-9 py-4 rounded-full bg-brand-blue hover:bg-[#e04522] text-white text-sm font-semibold uppercase tracking-wider transition-all shadow-lg inline-flex items-center gap-2 cursor-pointer"
              >
                <span>{user ? 'Open Workspace' : 'Create Free Workspace Now'}</span>
                <ArrowRight size={16} />
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* Miro Deep Black Footer */}
      <footer className="border-t border-charcoal bg-ink text-white py-14 px-6 lg:px-12 text-sm">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-10 mb-12">
          <div>
            <h4 className="font-semibold text-white mb-4 text-sm tracking-wider uppercase font-mono">Product Matrix</h4>
            <ul className="space-y-2.5 text-xs text-muted">
              <li><a href="#matrix" className="hover:text-white transition-colors">Corporate Team Cards</a></li>
              <li><a href="#matrix" className="hover:text-white transition-colors">VIP Summit Passes</a></li>
              <li><a href="#matrix" className="hover:text-white transition-colors">Luxury Real Estate</a></li>
              <li><a href="#matrix" className="hover:text-white transition-colors">Creator Portfolios</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-white mb-4 text-sm tracking-wider uppercase font-mono">Solutions</h4>
            <ul className="space-y-2.5 text-xs text-muted">
              <li><a href="/login" className="hover:text-white transition-colors">Enterprise Sales Teams</a></li>
              <li><a href="/login" className="hover:text-white transition-colors">Conferences & Summits</a></li>
              <li><a href="/login" className="hover:text-white transition-colors">Luxury Residences</a></li>
              <li><a href="/login" className="hover:text-white transition-colors">Creator Networks</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-white mb-4 text-sm tracking-wider uppercase font-mono">Platform</h4>
            <ul className="space-y-2.5 text-xs text-muted">
              <li><a href="/admin" className="hover:text-white transition-colors">Admin Console</a></li>
              <li><a href="/login" className="hover:text-white transition-colors">Multi-Tenant Workspaces</a></li>
              <li><a href="/login" className="hover:text-white transition-colors">Lead Capture CRM</a></li>
              <li><a href="/login" className="hover:text-white transition-colors">Subscription Billing</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-white mb-4 text-sm tracking-wider uppercase font-mono">Infrastructure</h4>
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#1ba673] animate-pulse" />
                <span className="text-white text-xs font-medium">All Models Operational</span>
              </div>
              <p className="text-[11px] text-steel leading-relaxed">
                PostgreSQL • Supabase Cloud • Realtime Webhooks • vCard 3.0 Standard
              </p>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto pt-8 border-t border-charcoal flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-steel">
          <p>© {new Date().getFullYear()} Zuntra Digital Cards Inc. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <a href="/login" className="hover:text-white transition-colors">Privacy Policy</a>
            <span>•</span>
            <a href="/login" className="hover:text-white transition-colors">Terms of Service</a>
            <span>•</span>
            <a href="/admin" className="hover:text-white transition-colors">Admin Portal</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <MainRouter />
    </AuthProvider>
  );
};
