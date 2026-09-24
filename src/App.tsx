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
import { Employee, EventItem, EventRegistration } from './types';
import { PublicEventRegistration } from './components/events/PublicEventRegistration';
import { StaffCheckinScanner } from './components/events/StaffCheckinScanner';
import Button from './components/common/Button';

const MainRouter: React.FC = () => {
  const { user, loading } = useAuth();
  const [currentPath, setCurrentPath] = useState(window.location.pathname);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [eventItems, setEventItems] = useState<EventItem[]>([]);
  const [eventRegistrations, setEventRegistrations] = useState<EventRegistration[]>([]);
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
    dataStore.getEmployees().then(setEmployees);
    dataStore.getEventItems().then(setEventItems);
    dataStore.getEventRegistrations().then(setEventRegistrations);
  }, []);

  // Public Card Route: /card/:slug or /p/:slug (PRD §5.1, §6.2 & UX Flow §2, §5, §19)
  if (currentPath.startsWith('/card/') || currentPath.startsWith('/p/')) {
    const slug = currentPath.startsWith('/card/')
      ? currentPath.replace('/card/', '').split('/')[0]
      : currentPath.replace('/p/', '').split('/')[0];
    return <PublicCard slug={slug} />;
  }

  // Public Event Registration Route: /event/:eventSlug (PRD §5.12 & UX Flow §8, §10, §19)
  if (currentPath.startsWith('/event/')) {
    const eventSlug = currentPath.replace('/event/', '').split('/')[0];
    return (
      <PublicEventRegistration
        eventSlug={eventSlug}
        events={eventItems}
        onRegister={(regData) => {
          const newReg: EventRegistration = {
            ...regData,
            id: `reg-${Date.now()}`,
            checked_in: false,
            created_at: new Date().toISOString(),
          };
          dataStore.addEventRegistration(regData);
          setEventRegistrations(prev => [...prev, newReg]);
          return newReg;
        }}
      />
    );
  }

  // Staff Check-in Scanner Route: /checkin/:eventId (PRD §5.12 & UX Flow §9, §19)
  if (currentPath.startsWith('/checkin/')) {
    const eventId = currentPath.replace('/checkin/', '').split('/')[0];
    return (
      <StaffCheckinScanner
        eventId={eventId}
        events={eventItems}
        registrations={eventRegistrations}
        onCheckIn={(ticketCodeOrEmail) => {
          const match = eventRegistrations.find(
            r => (r.ticket_code.toLowerCase() === ticketCodeOrEmail.toLowerCase() || 
                  r.email.toLowerCase() === ticketCodeOrEmail.toLowerCase()) &&
                 (r.event_id === eventId || !eventId)
          );
          if (!match) {
            return { success: false, message: 'Invalid pass code or unregistered email' };
          }
          if (match.checked_in) {
            return { success: false, message: `Already checked in at ${new Date(match.checked_in_at || '').toLocaleTimeString()}`, reg: match };
          }
          dataStore.toggleEventCheckIn(match.id);
          match.checked_in = true;
          match.checked_in_at = new Date().toISOString();
          setEventRegistrations([...eventRegistrations]);
          return { success: true, message: `Access Approved — ${match.ticket_type}`, reg: match };
        }}
        onBackToAdmin={() => {
          window.history.pushState({}, '', '/admin');
          setCurrentPath('/admin');
        }}
      />
    );
  }

  // Loading Session Screen (Minimax Aesthetic)
  if (loading) {
    return (
      <div className="min-h-screen bg-white text-[#0a0a0a] flex flex-col items-center justify-center space-y-4 font-sans">
        <div className="w-12 h-12 rounded-full bg-[#0a0a0a] text-white flex items-center justify-center font-bold text-xl shadow-md animate-pulse">
          Z
        </div>
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-[#5f5f5f]">
          <Loader2 size={14} className="animate-spin text-[#ff5530]" />
          <span>Authenticating Session...</span>
        </div>
      </div>
    );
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

  const cardsToDisplay = employees;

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
    <div className="min-h-screen bg-white text-[#0a0a0a] flex flex-col justify-between font-sans selection:bg-[#ff5530]/20 selection:text-[#0a0a0a]">
      {/* Minimax Signature Top Announcement Bar */}
      <div className="bg-[#0a0a0a] text-white py-2.5 px-4 text-center text-xs border-b border-[#222222] flex items-center justify-center gap-3">
        <span className="bg-[#ff5530] text-white px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider">
          NEW
        </span>
        <span className="text-[#a8aab2] text-xs">
          Zuntra OS 3.0: Modern Multi-Tenant NFC Digital Passes & Live Lead CRM.
        </span>
        <a href="#archetypes" className="text-white hover:text-[#ff5530] font-semibold underline underline-offset-4 transition-colors hidden sm:inline-flex items-center gap-1 text-xs">
          <span>Explore Matrix</span>
          <ArrowRight size={11} />
        </a>
      </div>

      {/* Minimax Clean White Sticky Navigation Bar */}
      <header className="border-b border-[#e5e7eb] bg-white/95 backdrop-blur-md sticky top-0 z-40 transition-all">
        <div className="max-w-7xl mx-auto w-full px-6 lg:px-12 py-4 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <a href="/" className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-[#0a0a0a] text-white flex items-center justify-center font-bold text-sm shadow-xs">
                Z
              </div>
              <div className="flex flex-col">
                <span className="text-base font-bold text-[#0a0a0a] tracking-tight leading-none">
                  Zuntra
                </span>
                <span className="text-[9px] font-mono tracking-widest uppercase text-[#5f5f5f] mt-0.5">
                  Cards OS
                </span>
              </div>
            </a>

            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#45515e]">
              <a href="#archetypes" className="hover:text-[#0a0a0a] transition-colors">Products</a>
              <a href="#features" className="hover:text-[#0a0a0a] transition-colors">Features</a>
              <a href="#pricing" className="hover:text-[#0a0a0a] transition-colors">Pricing</a>
              <a href="#faq" className="hover:text-[#0a0a0a] transition-colors">FAQ</a>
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
                      className="w-7 h-7 rounded-full object-cover border border-[#e5e7eb] shrink-0"
                    />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-[#0a0a0a] text-white flex items-center justify-center text-xs font-bold shrink-0">
                      {user.full_name.charAt(0)}
                    </div>
                  )}
                  <span className="text-xs font-medium text-[#0a0a0a] hidden sm:inline truncate max-w-36">
                    {user.full_name}
                  </span>
                </div>
                <a
                  href="/admin"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white bg-[#0a0a0a] hover:bg-[#222222] rounded-full transition-all shadow-xs cursor-pointer"
                >
                  <span>Dashboard</span>
                  <ArrowRight size={13} />
                </a>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <a
                  href="/login"
                  className="px-4 py-2 text-xs font-semibold text-[#0a0a0a] hover:text-[#ff5530] transition-colors cursor-pointer"
                >
                  Log In
                </a>
                <a
                  href="/signup"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white bg-[#0a0a0a] hover:bg-[#222222] rounded-full transition-all shadow-xs cursor-pointer"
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
        {/* Minimax Hero Section (Oversized 80px typography & Pill CTAs) */}
        <section className="relative overflow-hidden pt-16 pb-20 lg:pt-28 lg:pb-32 border-b border-[#e5e7eb]">
          <div className="max-w-7xl mx-auto px-6 lg:px-12 text-center space-y-8">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#f7f8fa] border border-[#e5e7eb] text-xs font-medium text-[#45515e] shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-[#ff5530] animate-pulse" />
              <span>Full-Stack Digital Identity & Smart Card Platform</span>
            </div>

            <h1 className="text-5xl sm:text-7xl lg:text-8xl text-[#0a0a0a] font-semibold tracking-[-2px] max-w-5xl mx-auto leading-[1.05]">
              The next-generation digital card infrastructure.
            </h1>

            <p className="text-base sm:text-xl text-[#45515e] max-w-2xl mx-auto leading-relaxed font-normal">
              Create isolated workspaces, issue branded NFC digital cards, manage conference passes, capture inbound leads, and share in 1 tap — all in one unified platform.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-4">
              <a
                href={user ? "/admin" : "/signup"}
                className="w-full sm:w-auto px-8 py-3.5 rounded-full bg-[#0a0a0a] hover:bg-[#222222] text-white text-sm font-semibold transition-all shadow-md inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{user ? 'Open Workspace Dashboard' : 'Start Free Workspace'}</span>
                <ArrowRight size={15} />
              </a>
              <a
                href="#matrix"
                className="w-full sm:w-auto px-8 py-3.5 rounded-full bg-white border border-[#0a0a0a] hover:bg-[#f7f8fa] text-[#0a0a0a] text-sm font-semibold transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Explore Model Matrix</span>
              </a>
            </div>

            {/* Social Proof */}
            <div className="pt-12 text-center">
              <p className="text-xs font-mono uppercase tracking-widest text-[#8e8e93] mb-4">
                Powering forward-thinking organizations, conferences & showcases
              </p>
              <div className="flex flex-wrap items-center justify-center gap-8 text-xs font-semibold text-[#5f5f5f] tracking-wider">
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

        {/* MINIMAX SIGNATURE: 4-Column Vibrant Product Identity Matrix (The "Album Cover" Row) */}
        <section id="matrix" className="py-20 lg:py-28 border-b border-[#e5e7eb] bg-[#f7f8fa]">
          <div className="max-w-7xl mx-auto px-6 lg:px-12 space-y-12">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="text-xs font-mono uppercase tracking-widest text-[#ff5530] font-bold">
                  Card Matrix & Archetypes
                </span>
                <h2 className="text-3xl sm:text-5xl text-[#0a0a0a] font-semibold tracking-[-1px] mt-2">
                  Tailored identities for every use case.
                </h2>
                <p className="text-sm sm:text-base text-[#45515e] mt-2 max-w-xl">
                  Each archetype is engineered with its own color system, action buttons, dynamic vCard routing, and telemetry.
                </p>
              </div>

              <a
                href="/signup"
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#0a0a0a] text-white text-xs font-semibold hover:bg-[#222222] transition-colors shrink-0"
              >
                <span>Launch Your Archetype</span>
                <ArrowRight size={13} />
              </a>
            </div>

            {/* 4 Vibrant Minimax Cards (Coral, Magenta, Blue, Purple) */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* 1. Volcanic Coral: Corporate B2B (M2.7) */}
              <div className="p-8 rounded-[32px] bg-gradient-to-br from-[#ff5530] via-[#ff431d] to-[#e03410] text-white flex flex-col justify-between min-h-[380px] shadow-lg transition-transform hover:-translate-y-1.5 duration-200">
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
                    href="/card/praneeth-sivala"
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-2.5 px-4 rounded-full bg-white text-[#ff5530] hover:bg-white/90 font-semibold text-xs transition-colors flex items-center justify-between"
                  >
                    <span>Preview Live B2B Card</span>
                    <ArrowRight size={13} />
                  </a>
                </div>
              </div>

              {/* 2. Vibrant Magenta: Event & Speaker Passes (Music 2.6) */}
              <div className="p-8 rounded-[32px] bg-gradient-to-br from-[#ea5ec1] via-[#d946ef] to-[#a21caf] text-white flex flex-col justify-between min-h-[380px] shadow-lg transition-transform hover:-translate-y-1.5 duration-200">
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
                    href="/card/dr-aris-thorne"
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
              <div className="p-8 rounded-[32px] bg-gradient-to-br from-[#1456f0] via-[#2563eb] to-[#1d4ed8] text-white flex flex-col justify-between min-h-[380px] shadow-lg transition-transform hover:-translate-y-1.5 duration-200">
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
                    href="/card/villa-bellagio"
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-2.5 px-4 rounded-full bg-white text-[#1d4ed8] hover:bg-white/90 font-semibold text-xs transition-colors flex items-center justify-between"
                  >
                    <span>Preview Luxury Listing</span>
                    <ArrowRight size={13} />
                  </a>
                </div>
              </div>

              {/* 4. Royal Purple: Creator & Portfolio (Speech 2.8) */}
              <div className="p-8 rounded-[32px] bg-gradient-to-br from-[#a855f7] via-[#9333ea] to-[#6b21a8] text-white flex flex-col justify-between min-h-[380px] shadow-lg transition-transform hover:-translate-y-1.5 duration-200">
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
                    href="/card/julian-reed"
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
        <section id="features" className="py-20 lg:py-28 border-b border-[#e5e7eb] bg-white">
          <div className="max-w-7xl mx-auto px-6 lg:px-12 space-y-16">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <span className="text-xs font-mono uppercase tracking-widest text-[#ff5530] font-bold">
                Platform Architecture
              </span>
              <h2 className="text-3xl sm:text-5xl text-[#0a0a0a] font-semibold tracking-[-1px]">
                Built for scale, privacy & instant speed.
              </h2>
              <p className="text-sm sm:text-base text-[#45515e]">
                Every component is crafted for high reliability and zero app installation requirements.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="p-8 rounded-[24px] bg-[#f7f8fa] border border-[#e5e7eb] space-y-4">
                <div className="w-12 h-12 rounded-full bg-[#0a0a0a] text-white flex items-center justify-center shadow-xs">
                  <Layers size={22} />
                </div>
                <h3 className="text-xl font-semibold text-[#0a0a0a]">
                  Multi-Tenant Workspaces
                </h3>
                <p className="text-xs text-[#45515e] leading-relaxed">
                  One account powers unlimited isolated workspaces. Switch between companies, conferences, and clients in 1 click.
                </p>
              </div>

              <div className="p-8 rounded-[24px] bg-[#f7f8fa] border border-[#e5e7eb] space-y-4">
                <div className="w-12 h-12 rounded-full bg-[#0a0a0a] text-white flex items-center justify-center shadow-xs">
                  <Smartphone size={22} />
                </div>
                <h3 className="text-xl font-semibold text-[#0a0a0a]">
                  Universal NFC & QR
                </h3>
                <p className="text-xs text-[#45515e] leading-relaxed">
                  Tap against any modern phone or scan with native camera. Opens directly in the browser with 100dvh responsiveness.
                </p>
              </div>

              <div className="p-8 rounded-[24px] bg-[#f7f8fa] border border-[#e5e7eb] space-y-4">
                <div className="w-12 h-12 rounded-full bg-[#0a0a0a] text-white flex items-center justify-center shadow-xs">
                  <Users size={22} />
                </div>
                <h3 className="text-xl font-semibold text-[#0a0a0a]">
                  Two-Way Lead CRM
                </h3>
                <p className="text-xs text-[#45515e] leading-relaxed">
                  Recipients exchange their contact info in 1 tap, automatically syncing directly to your workspace CRM with CSV export.
                </p>
              </div>

              <div className="p-8 rounded-[24px] bg-[#f7f8fa] border border-[#e5e7eb] space-y-4">
                <div className="w-12 h-12 rounded-full bg-[#0a0a0a] text-white flex items-center justify-center shadow-xs">
                  <BarChart3 size={22} />
                </div>
                <h3 className="text-xl font-semibold text-[#0a0a0a]">
                  Real-time Telemetry
                </h3>
                <p className="text-xs text-[#45515e] leading-relaxed">
                  Audit views, QR scans, vCard saves, and link interactions with 7d, 30d, and 90d analytics and department breakdown.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Live Interactive Filter & Preview Matrix */}
        <section id="archetypes" className="py-20 lg:py-28 border-b border-[#e5e7eb] bg-[#f7f8fa]">
          <div className="max-w-7xl mx-auto px-6 lg:px-12 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="text-xs font-mono uppercase tracking-widest text-[#ff5530] font-bold">
                  Interactive Preview
                </span>
                <h2 className="text-3xl sm:text-4xl text-[#0a0a0a] font-semibold tracking-[-1px] mt-1">
                  Test drive deployed live passes
                </h2>
              </div>

              {/* Minimax Pill Tabs */}
              <div className="flex flex-wrap items-center gap-1 bg-white p-1 rounded-full border border-[#e5e7eb] shadow-2xs">
                <Button
                  onClick={() => setActiveArchetype('all')}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    activeArchetype === 'all'
                      ? 'bg-[#0a0a0a] text-white shadow-xs'
                      : 'text-[#45515e] hover:text-[#0a0a0a]'
                  }`}
                >
                  All Models
                </Button>
                <Button
                  onClick={() => setActiveArchetype('business')}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    activeArchetype === 'business'
                      ? 'bg-[#0a0a0a] text-white shadow-xs'
                      : 'text-[#45515e] hover:text-[#0a0a0a]'
                  }`}
                >
                  Corporate
                </Button>
                <Button
                  onClick={() => setActiveArchetype('event_pass')}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    activeArchetype === 'event_pass'
                      ? 'bg-[#0a0a0a] text-white shadow-xs'
                      : 'text-[#45515e] hover:text-[#0a0a0a]'
                  }`}
                >
                  Event Passes
                </Button>
                <Button
                  onClick={() => setActiveArchetype('product_showcase')}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    activeArchetype === 'product_showcase'
                      ? 'bg-[#0a0a0a] text-white shadow-xs'
                      : 'text-[#45515e] hover:text-[#0a0a0a]'
                  }`}
                >
                  Showcase
                </Button>
                <Button
                  onClick={() => setActiveArchetype('creator')}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    activeArchetype === 'creator'
                      ? 'bg-[#0a0a0a] text-white shadow-xs'
                      : 'text-[#45515e] hover:text-[#0a0a0a]'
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
                  className="group bg-white border border-[#e5e7eb] hover:border-[#0a0a0a] rounded-[28px] p-6 transition-all duration-200 shadow-2xs hover:shadow-lg flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono uppercase tracking-wider font-bold px-2.5 py-1 rounded-full bg-[#f2f3f5] text-[#45515e]">
                        {card.card_type === 'event_pass' ? 'Event Pass' : card.card_type === 'product_showcase' ? 'Showcase' : card.card_type === 'creator' ? 'Creator' : 'Business'}
                      </span>
                      <ExternalLink size={14} className="text-[#8e8e93] group-hover:text-[#0a0a0a] transition-colors" />
                    </div>

                    <div className="w-16 h-16 rounded-full overflow-hidden border border-[#e5e7eb]">
                      <img
                        src={card.profile_photo_url || ''}
                        alt={card.full_name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>

                    <div>
                      <h4 className="text-lg font-bold text-[#0a0a0a] group-hover:text-[#ff5530] transition-colors">
                        {card.full_name}
                      </h4>
                      <p className="text-xs text-[#5f5f5f] mt-0.5 font-medium line-clamp-1">
                        {card.job_title}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#f2f3f5] flex items-center justify-between text-xs font-semibold text-[#0a0a0a]">
                    <span>Open Live Pass</span>
                    <ArrowRight size={13} className="text-[#ff5530] group-hover:translate-x-1 transition-transform" />
                  </div>
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* Minimax Pricing Surface ("Token Plan" Clean Tiers) */}
        <section id="pricing" className="py-20 lg:py-28 border-b border-[#e5e7eb] bg-white">
          <div className="max-w-7xl mx-auto px-6 lg:px-12 space-y-16">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <span className="text-xs font-mono uppercase tracking-widest text-[#ff5530] font-bold">
                Pricing & Subscription
              </span>
              <h2 className="text-3xl sm:text-5xl text-[#0a0a0a] font-semibold tracking-[-1px]">
                Simple, transparent pricing.
              </h2>
              <p className="text-sm sm:text-base text-[#45515e]">
                Choose the capacity your team or conference needs. Cancel anytime.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
              {/* Starter */}
              <div className="p-8 rounded-[32px] bg-white border border-[#e5e7eb] flex flex-col justify-between space-y-8 shadow-xs">
                <div className="space-y-4">
                  <span className="text-xs font-mono uppercase tracking-wider text-[#5f5f5f] font-bold">
                    Starter
                  </span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-5xl font-bold text-[#0a0a0a]">$0</span>
                    <span className="text-xs font-mono text-[#8e8e93]">/month</span>
                  </div>
                  <p className="text-xs text-[#45515e] leading-relaxed">
                    Perfect for individuals, creators, and testing your first card passes.
                  </p>
                  <ul className="space-y-3 text-xs text-[#222222] pt-4 border-t border-[#e5e7eb]">
                    <li className="flex items-center gap-2"><Check size={15} className="text-[#ff5530]" /> 1 Workspace</li>
                    <li className="flex items-center gap-2"><Check size={15} className="text-[#ff5530]" /> Up to 10 Active Cards & Passes</li>
                    <li className="flex items-center gap-2"><Check size={15} className="text-[#ff5530]" /> Standard Ivory & Obsidian Themes</li>
                    <li className="flex items-center gap-2"><Check size={15} className="text-[#ff5530]" /> Instant vCard Contact Downloads</li>
                  </ul>
                </div>

                <a
                  href="/signup"
                  className="w-full py-3 rounded-full bg-white border border-[#0a0a0a] hover:bg-[#f7f8fa] text-[#0a0a0a] text-xs font-semibold text-center block transition-colors"
                >
                  Get Started Free
                </a>
              </div>

              {/* Pro (Highlighted with Minimax pill) */}
              <div className="p-8 rounded-[32px] bg-white border-2 border-[#0a0a0a] flex flex-col justify-between space-y-8 relative shadow-xl">
                <div className="absolute -top-3.5 left-8 px-3.5 py-1 rounded-full bg-[#ff5530] text-white text-[10px] font-mono uppercase font-bold tracking-wider">
                  Most Popular
                </div>
                <div className="space-y-4">
                  <span className="text-xs font-mono uppercase tracking-wider text-[#ff5530] font-bold">
                    Professional
                  </span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-5xl font-bold text-[#0a0a0a]">$29</span>
                    <span className="text-xs font-mono text-[#8e8e93]">/month</span>
                  </div>
                  <p className="text-xs text-[#45515e] leading-relaxed">
                    For growing teams, event organizers, and active multi-workspace production.
                  </p>
                  <ul className="space-y-3 text-xs text-[#222222] pt-4 border-t border-[#e5e7eb]">
                    <li className="flex items-center gap-2"><Check size={15} className="text-[#ff5530]" /> Up to 5 Workspaces</li>
                    <li className="flex items-center gap-2"><Check size={15} className="text-[#ff5530]" /> Up to 50 Active Cards & Passes</li>
                    <li className="flex items-center gap-2"><Check size={15} className="text-[#ff5530]" /> All Curated Model Themes</li>
                    <li className="flex items-center gap-2"><Check size={15} className="text-[#ff5530]" /> Two-Way Lead Capture & CSV Export</li>
                    <li className="flex items-center gap-2"><Check size={15} className="text-[#ff5530]" /> Team Collaboration with RBAC (Roles)</li>
                  </ul>
                </div>

                <a
                  href="/signup"
                  className="w-full py-3 rounded-full bg-[#0a0a0a] hover:bg-[#222222] text-white text-xs font-semibold text-center block transition-colors shadow-md"
                >
                  Start 14-Day Free Trial
                </a>
              </div>

              {/* Enterprise */}
              <div className="p-8 rounded-[32px] bg-white border border-[#e5e7eb] flex flex-col justify-between space-y-8 shadow-xs">
                <div className="space-y-4">
                  <span className="text-xs font-mono uppercase tracking-wider text-[#5f5f5f] font-bold">
                    Enterprise
                  </span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-5xl font-bold text-[#0a0a0a]">$99</span>
                    <span className="text-xs font-mono text-[#8e8e93]">/month</span>
                  </div>
                  <p className="text-xs text-[#45515e] leading-relaxed">
                    Dedicated infrastructure for enterprise organizations and event producers.
                  </p>
                  <ul className="space-y-3 text-xs text-[#222222] pt-4 border-t border-[#e5e7eb]">
                    <li className="flex items-center gap-2"><Check size={15} className="text-[#ff5530]" /> Unlimited Workspaces & Passes</li>
                    <li className="flex items-center gap-2"><Check size={15} className="text-[#ff5530]" /> Custom Subdomains & Branding</li>
                    <li className="flex items-center gap-2"><Check size={15} className="text-[#ff5530]" /> 99.9% Dedicated Uptime SLA</li>
                    <li className="flex items-center gap-2"><Check size={15} className="text-[#ff5530]" /> Priority Dedicated Support</li>
                  </ul>
                </div>

                <a
                  href="/signup"
                  className="w-full py-3 rounded-full bg-white border border-[#0a0a0a] hover:bg-[#f7f8fa] text-[#0a0a0a] text-xs font-semibold text-center block transition-colors"
                >
                  Contact Sales
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ Accordion Section */}
        <section id="faq" className="py-20 lg:py-28 border-b border-[#e5e7eb] bg-[#f7f8fa]">
          <div className="max-w-4xl mx-auto px-6 space-y-10">
            <div className="text-center space-y-2">
              <span className="text-xs font-mono uppercase tracking-widest text-[#ff5530] font-bold">
                Knowledge Base
              </span>
              <h2 className="text-3xl sm:text-4xl text-[#0a0a0a] font-semibold tracking-[-1px]">
                Frequently Asked Questions
              </h2>
            </div>

            <div className="space-y-4">
              {faqs.map((faq, i) => {
                const isOpen = openFaq === i;
                return (
                  <div key={i} className="bg-white border border-[#e5e7eb] rounded-[20px] overflow-hidden shadow-2xs">
                    <Button
                      onClick={() => setOpenFaq(isOpen ? null : i)}
                      className="w-full p-5 sm:p-6 text-left flex items-center justify-between gap-4 cursor-pointer"
                    >
                      <span className="text-base font-semibold text-[#0a0a0a]">
                        {faq.q}
                      </span>
                      <ChevronDown
                        size={18}
                        className={`text-[#8e8e93] transition-transform duration-200 shrink-0 ${isOpen ? 'rotate-180 text-[#0a0a0a]' : ''}`}
                      />
                    </Button>
                    {isOpen && (
                      <div className="px-6 pb-6 text-sm text-[#45515e] leading-relaxed border-t border-[#f7f8fa] pt-4 animate-fade-in">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* High-Impact Minimax Bottom CTA Strip */}
        <section className="py-20 lg:py-28 bg-[#0a0a0a] text-white">
          <div className="max-w-4xl mx-auto px-6 text-center space-y-8">
            <span className="px-3.5 py-1 rounded-full bg-white/10 text-white text-[11px] font-mono uppercase tracking-wider font-semibold">
              Instant Deployment
            </span>
            <h2 className="text-4xl sm:text-6xl font-semibold tracking-[-2px] leading-tight">
              Ready to modernize your company's identity?
            </h2>
            <p className="text-sm sm:text-base text-[#a8aab2] max-w-xl mx-auto leading-relaxed">
              Create your first multi-tenant workspace in 60 seconds. Powered by Supabase Auth and vCard 3.0 standards.
            </p>
            <div className="pt-2">
              <a
                href={user ? "/admin" : "/signup"}
                className="px-9 py-4 rounded-full bg-[#ff5530] hover:bg-[#e04522] text-white text-sm font-semibold uppercase tracking-wider transition-all shadow-lg inline-flex items-center gap-2 cursor-pointer"
              >
                <span>{user ? 'Open Workspace' : 'Create Free Workspace Now'}</span>
                <ArrowRight size={16} />
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* Minimax Deep Black Footer */}
      <footer className="border-t border-[#222222] bg-[#0a0a0a] text-white py-14 px-6 lg:px-12 text-sm">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-10 mb-12">
          <div>
            <h4 className="font-semibold text-white mb-4 text-sm tracking-wider uppercase font-mono">Product Matrix</h4>
            <ul className="space-y-2.5 text-xs text-[#a8aab2]">
              <li><a href="#matrix" className="hover:text-white transition-colors">Corporate Team Cards (M2.7)</a></li>
              <li><a href="#matrix" className="hover:text-white transition-colors">VIP Summit Passes (Music 2.6)</a></li>
              <li><a href="#matrix" className="hover:text-white transition-colors">Luxury Real Estate (Hailuo)</a></li>
              <li><a href="#matrix" className="hover:text-white transition-colors">Creator Portfolios (Speech 2.8)</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-white mb-4 text-sm tracking-wider uppercase font-mono">Solutions</h4>
            <ul className="space-y-2.5 text-xs text-[#a8aab2]">
              <li><a href="/login" className="hover:text-white transition-colors">Enterprise Sales Teams</a></li>
              <li><a href="/login" className="hover:text-white transition-colors">Conferences & Summits</a></li>
              <li><a href="/login" className="hover:text-white transition-colors">Luxury Residences</a></li>
              <li><a href="/login" className="hover:text-white transition-colors">Creator Networks</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-white mb-4 text-sm tracking-wider uppercase font-mono">Platform</h4>
            <ul className="space-y-2.5 text-xs text-[#a8aab2]">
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
              <p className="text-[11px] text-[#8e8e93] leading-relaxed">
                PostgreSQL • Supabase Cloud • Realtime Webhooks • vCard 3.0 Standard
              </p>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto pt-8 border-t border-[#222222] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8e8e93]">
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
