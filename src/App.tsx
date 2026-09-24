import React, { useState, useEffect } from 'react';
import { PublicCard } from './components/card/PublicCard';
import { AdminLayout } from './components/admin/AdminLayout';
import { LoginPage } from './components/auth/LoginPage';
import { 
  ExternalLink, 
  ArrowRight,
  Ticket,
  Layers,
  Check,
  ChevronDown,
  Users,
  BarChart3,
  Loader2
} from 'lucide-react';
import { dataStore } from './lib/store';
import { AuthProvider, useAuth } from './lib/auth';
import { Employee, CardType } from './types';

const MainRouter: React.FC = () => {
  const { user, loading } = useAuth();
  const [currentPath, setCurrentPath] = useState(window.location.pathname);
  const [sampleEmployees, setSampleEmployees] = useState<Employee[]>([]);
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
    dataStore.getEmployees().then(setSampleEmployees);
  }, []);

  // Public Card Route: /card/:slug (Always Public)
  if (currentPath.startsWith('/card/')) {
    const slug = currentPath.replace('/card/', '').split('/')[0];
    return <PublicCard slug={slug} />;
  }

  // Loading Session Screen
  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF9F5] text-[#141413] flex flex-col items-center justify-center space-y-4 font-sans">
        <div className="w-12 h-12 rounded-2xl bg-[#141413] text-[#FAF9F5] flex items-center justify-center font-serif text-xl font-bold shadow-md animate-pulse">
          Z
        </div>
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-[#8E8B82]">
          <Loader2 size={14} className="animate-spin text-[#CC785C]" />
          <span>Authenticating Session...</span>
        </div>
      </div>
    );
  }

  // Account Authentication Route: /login or /signup
  if (currentPath === '/login' || currentPath === '/signup') {
    // If user is already logged in, redirect straight to admin workspace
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
    // If not authenticated, redirect to /login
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

  // Fallback demo cards when database is freshly cleared
  const demoArchetypeCards = [
    {
      id: 'demo-1',
      full_name: 'Praneeth Sivala',
      job_title: 'Forward Deployed Engineer',
      card_type: 'business' as CardType,
      slug: 'praneeth-sivala',
      profile_photo_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=400&auto=format&fit=crop',
      company_name: 'Zuntra Digital',
      badge: 'B2B Card'
    },
    {
      id: 'demo-2',
      full_name: 'Dr. Aris Thorne',
      job_title: 'Keynote Speaker • PASS-9042',
      card_type: 'event_pass' as CardType,
      slug: 'dr-aris-thorne',
      profile_photo_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=400&auto=format&fit=crop',
      company_name: 'Apex AI Summit 2026',
      badge: 'Event Pass'
    },
    {
      id: 'demo-3',
      full_name: 'Villa Bellagio Penthouse',
      job_title: 'Ultra-Luxury Waterfront Residence',
      card_type: 'product_showcase' as CardType,
      slug: 'villa-bellagio',
      profile_photo_url: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?q=80&w=400&auto=format&fit=crop',
      company_name: 'Horizon Luxury Estates',
      badge: '$4,850,000'
    },
    {
      id: 'demo-4',
      full_name: 'Julian Reed',
      job_title: 'Spatial & Generative 3D Artist',
      card_type: 'creator' as CardType,
      slug: 'julian-reed',
      profile_photo_url: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?q=80&w=400&auto=format&fit=crop',
      company_name: 'Studio Prism',
      badge: 'Portfolio'
    }
  ];

  const cardsToDisplay = sampleEmployees.length > 0 
    ? sampleEmployees 
    : demoArchetypeCards as unknown as Employee[];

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
      q: 'How do workspaces and multi-tenancy work (Way 1 Model)?',
      a: 'A single user account can create unlimited independent workspaces (e.g. one for company business cards, one for an event pass, one for a real estate showcase). You can invite team members with specific roles (Owner, Admin, Member) and switch between workspaces in 1 click.'
    },
    {
      q: 'How does lead capture work from a digital card?',
      a: 'When someone views your card, they can tap "Connect / Exchange Info" to send you their name, email, phone, company, and notes. These leads are immediately synced to your workspace Lead CRM and can be exported as a CSV.'
    }
  ];

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#141413] flex flex-col justify-between font-sans selection:bg-[#CC785C]/20 selection:text-[#CC785C]">
      {/* Traditional SaaS Top Navigation Bar */}
      <header className="border-b border-[#E6DFD8] bg-white/80 backdrop-blur-md sticky top-0 z-40 transition-all">
        <div className="max-w-7xl mx-auto w-full px-6 lg:px-12 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <a href="/" className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#141413] text-[#FAF9F5] flex items-center justify-center font-serif text-sm font-bold shadow-2xs">
                Z
              </div>
              <div className="flex flex-col">
                <span className="font-serif text-base font-semibold text-[#141413] leading-none">
                  Zuntra
                </span>
                <span className="text-[9px] font-mono tracking-widest uppercase text-[#8E8B82] mt-0.5">
                  Digital Cards OS
                </span>
              </div>
            </a>

            <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-[#6C6A64]">
              <a href="#features" className="hover:text-[#141413] transition-colors">Features</a>
              <a href="#archetypes" className="hover:text-[#141413] transition-colors">Archetypes</a>
              <a href="#pricing" className="hover:text-[#141413] transition-colors">Pricing</a>
              <a href="#faq" className="hover:text-[#141413] transition-colors">FAQ</a>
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
                      className="w-6 h-6 rounded-full object-cover border border-[#E6DFD8] shrink-0"
                    />
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-[#141413] text-white flex items-center justify-center font-serif text-[10px] font-bold shrink-0">
                      {user.full_name.charAt(0)}
                    </div>
                  )}
                  <span className="text-xs font-medium text-[#141413] hidden sm:inline truncate max-w-36">
                    {user.full_name}
                  </span>
                </div>
                <a
                  href="/admin"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#FAF9F5] bg-[#141413] hover:bg-[#252320] rounded-xl transition-all shadow-xs cursor-pointer"
                >
                  <span>Dashboard</span>
                  <ArrowRight size={13} />
                </a>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <a
                  href="/login"
                  className="px-3.5 py-2 text-xs font-medium text-[#141413] hover:text-[#CC785C] transition-colors cursor-pointer"
                >
                  Log In
                </a>
                <a
                  href="/signup"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#FAF9F5] bg-[#141413] hover:bg-[#252320] rounded-xl transition-all shadow-xs cursor-pointer"
                >
                  <span>Get Started Free</span>
                  <ArrowRight size={13} />
                </a>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main SaaS Marketing Landing Page */}
      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden pt-12 pb-16 lg:pt-20 lg:pb-24 border-b border-[#E6DFD8]">
          <div className="max-w-7xl mx-auto px-6 lg:px-12 text-center space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#E6DFD8] text-[11px] font-mono uppercase tracking-wider text-[#6C6A64] shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
              <span>Multi-Tenant Digital Card & Identity OS</span>
            </div>

            <h1 className="font-serif text-4xl sm:text-6xl lg:text-7xl text-[#141413] font-normal tracking-tight max-w-4xl mx-auto leading-[1.08]">
              The modern identity infrastructure for teams, events & luxury showcases.
            </h1>

            <p className="text-sm sm:text-lg text-[#6C6A64] max-w-2xl mx-auto leading-relaxed">
              Create isolated workspaces, issue branded NFC digital cards, manage conference passes, capture inbound leads, and share in 1 tap — all in one unified platform.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <a
                href={user ? "/admin" : "/signup"}
                className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-[#141413] hover:bg-[#252320] text-[#FAF9F5] text-xs font-semibold uppercase tracking-wider transition-all shadow-md inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{user ? 'Open Workspace Dashboard' : 'Start Free Workspace'}</span>
                <ArrowRight size={15} />
              </a>
              <a
                href="#archetypes"
                className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-white border border-[#E6DFD8] hover:border-[#141413] text-[#141413] text-xs font-semibold uppercase tracking-wider transition-all shadow-2xs inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Explore Live Cards</span>
              </a>
            </div>

            {/* Social Proof Bar */}
            <div className="pt-12 text-center">
              <p className="text-[11px] font-mono uppercase tracking-widest text-[#8E8B82] mb-4">
                Trusted by forward-thinking teams, conferences & creators
              </p>
              <div className="flex flex-wrap items-center justify-center gap-8 text-xs font-serif text-[#8E8B82] opacity-70">
                <span className="font-semibold tracking-wider">ZUNTRA DIGITAL</span>
                <span>•</span>
                <span className="font-semibold tracking-wider">APEX AI SUMMIT</span>
                <span>•</span>
                <span className="font-semibold tracking-wider">HORIZON ESTATES</span>
                <span>•</span>
                <span className="font-semibold tracking-wider">STUDIO PRISM</span>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Grid: 4 Core Pillars */}
        <section id="features" className="py-16 lg:py-24 border-b border-[#E6DFD8] bg-white">
          <div className="max-w-7xl mx-auto px-6 lg:px-12 space-y-12">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#CC785C] font-semibold">
                Engineered for Versatility
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#141413]">
                Everything you need to power company-wide digital identity.
              </h2>
              <p className="text-xs sm:text-sm text-[#6C6A64]">
                From corporate enterprise teams to 10,000-attendee conferences and luxury real estate listings.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="p-6 rounded-3xl bg-[#FAF9F5] border border-[#E6DFD8] shadow-2xs space-y-3">
                <div className="w-10 h-10 rounded-xl bg-white border border-[#E6DFD8] flex items-center justify-center text-[#CC785C] shadow-2xs">
                  <Layers size={20} />
                </div>
                <h3 className="font-serif text-lg font-medium text-[#141413]">
                  Multi-Tenant Workspaces
                </h3>
                <p className="text-xs text-[#6C6A64] leading-relaxed">
                  Way 1 Notion & Slack architecture. Create separate workspaces for departments, conferences, or portfolio listings under one user account.
                </p>
              </div>

              <div className="p-6 rounded-3xl bg-[#FAF9F5] border border-[#E6DFD8] shadow-2xs space-y-3">
                <div className="w-10 h-10 rounded-xl bg-white border border-[#E6DFD8] flex items-center justify-center text-[#D97706] shadow-2xs">
                  <Ticket size={20} />
                </div>
                <h3 className="font-serif text-lg font-medium text-[#141413]">
                  4 Card Archetypes
                </h3>
                <p className="text-xs text-[#6C6A64] leading-relaxed">
                  Tailored designs for B2B employee cards, event & speaker passes, real estate showcase listings, and creator portfolio cards.
                </p>
              </div>

              <div className="p-6 rounded-3xl bg-[#FAF9F5] border border-[#E6DFD8] shadow-2xs space-y-3">
                <div className="w-10 h-10 rounded-xl bg-white border border-[#E6DFD8] flex items-center justify-center text-[#059669] shadow-2xs">
                  <Users size={20} />
                </div>
                <h3 className="font-serif text-lg font-medium text-[#141413]">
                  Lead Capture & CRM
                </h3>
                <p className="text-xs text-[#6C6A64] leading-relaxed">
                  Two-way contact exchange. Visitors submit their info directly into your workspace lead dashboard with 1-click CSV export.
                </p>
              </div>

              <div className="p-6 rounded-3xl bg-[#FAF9F5] border border-[#E6DFD8] shadow-2xs space-y-3">
                <div className="w-10 h-10 rounded-xl bg-white border border-[#E6DFD8] flex items-center justify-center text-[#6366F1] shadow-2xs">
                  <BarChart3 size={20} />
                </div>
                <h3 className="font-serif text-lg font-medium text-[#141413]">
                  Telemetry & Analytics
                </h3>
                <p className="text-xs text-[#6C6A64] leading-relaxed">
                  Real-time analytics tracking views, QR scans, vCard contact downloads, and channel clicks over 7, 30, and 90-day timeframes.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Live Archetype Showcase Section */}
        <section id="archetypes" className="py-16 lg:py-24 border-b border-[#E6DFD8]">
          <div className="max-w-7xl mx-auto px-6 lg:px-12 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-[#CC785C] font-semibold">
                  Live Showcase
                </span>
                <h2 className="font-serif text-3xl sm:text-4xl text-[#141413] mt-1">
                  Explore Cards & Passes
                </h2>
                <p className="text-xs sm:text-sm text-[#6C6A64] mt-1">
                  Click on any card below to experience the responsive 100dvh mobile card in your browser.
                </p>
              </div>

              {/* Archetype Filter Tabs */}
              <div className="flex flex-wrap items-center gap-1.5 bg-white p-1 rounded-2xl border border-[#E6DFD8] shadow-2xs">
                <button
                  onClick={() => setActiveArchetype('all')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                    activeArchetype === 'all'
                      ? 'bg-[#141413] text-[#FAF9F5] shadow-2xs font-semibold'
                      : 'text-[#6C6A64] hover:text-[#141413]'
                  }`}
                >
                  All Archetypes
                </button>
                <button
                  onClick={() => setActiveArchetype('business')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                    activeArchetype === 'business'
                      ? 'bg-[#141413] text-[#FAF9F5] shadow-2xs font-semibold'
                      : 'text-[#6C6A64] hover:text-[#141413]'
                  }`}
                >
                  Corporate B2B
                </button>
                <button
                  onClick={() => setActiveArchetype('event_pass')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                    activeArchetype === 'event_pass'
                      ? 'bg-[#141413] text-[#FAF9F5] shadow-2xs font-semibold'
                      : 'text-[#6C6A64] hover:text-[#141413]'
                  }`}
                >
                  Event Passes
                </button>
                <button
                  onClick={() => setActiveArchetype('product_showcase')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                    activeArchetype === 'product_showcase'
                      ? 'bg-[#141413] text-[#FAF9F5] shadow-2xs font-semibold'
                      : 'text-[#6C6A64] hover:text-[#141413]'
                  }`}
                >
                  Showcases
                </button>
                <button
                  onClick={() => setActiveArchetype('creator')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                    activeArchetype === 'creator'
                      ? 'bg-[#141413] text-[#FAF9F5] shadow-2xs font-semibold'
                      : 'text-[#6C6A64] hover:text-[#141413]'
                  }`}
                >
                  Creators
                </button>
              </div>
            </div>

            {/* Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {filteredCards.map((card) => (
                <a
                  key={card.id}
                  href={`/card/${card.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="p-5 bg-white rounded-3xl border border-[#E6DFD8] hover:border-[#141413] hover:shadow-lg transition-all group block shadow-2xs"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-[#FAF9F5] border border-[#E6DFD8] text-[#6C6A64] font-semibold">
                      {card.card_type === 'event_pass' ? 'Event Pass' : card.card_type === 'product_showcase' ? 'Showcase' : card.card_type === 'creator' ? 'Creator' : 'Business Card'}
                    </span>
                    <span className="text-[10px] font-mono text-[#8E8B82]">
                      /{card.slug}
                    </span>
                  </div>

                  <div className="flex items-center gap-3.5 mb-4">
                    <img
                      src={card.profile_photo_url}
                      alt={card.full_name}
                      className="w-12 h-12 rounded-2xl object-cover border border-[#E6DFD8] shadow-2xs shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-serif text-sm font-semibold text-[#141413] group-hover:text-[#CC785C] transition-colors truncate">
                        {card.full_name}
                      </div>
                      <div className="text-xs text-[#6C6A64] truncate">
                        {card.job_title}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs font-mono text-[#8E8B82] pt-3 border-t border-[#F5F0E8]">
                    <span>Preview Card</span>
                    <ExternalLink size={13} className="text-[#8E8B82] group-hover:text-[#141413] transition-colors" />
                  </div>
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing Tiers Section */}
        <section id="pricing" className="py-16 lg:py-24 border-b border-[#E6DFD8] bg-white">
          <div className="max-w-7xl mx-auto px-6 lg:px-12 space-y-12">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#CC785C] font-semibold">
                Transparent SaaS Pricing
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#141413]">
                Simple plans that scale with your team.
              </h2>
              <p className="text-xs sm:text-sm text-[#6C6A64]">
                Start free forever with basic cards, or upgrade to Professional for multi-tenant collaboration and lead CRM.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Starter */}
              <div className="p-8 rounded-3xl bg-[#FAF9F5] border border-[#E6DFD8] flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <span className="text-xs font-mono uppercase tracking-wider text-[#8E8B82] font-semibold">
                    Starter
                  </span>
                  <div className="flex items-baseline gap-1">
                    <span className="font-serif text-4xl font-semibold text-[#141413]">$0</span>
                    <span className="text-xs font-mono text-[#8E8B82]">/forever free</span>
                  </div>
                  <p className="text-xs text-[#6C6A64] leading-relaxed">
                    Perfect for individuals, freelancers, and testing your first passes.
                  </p>
                  <ul className="space-y-2.5 text-xs text-[#3D3D3A] pt-4 border-t border-[#E6DFD8]">
                    <li className="flex items-center gap-2"><Check size={14} className="text-[#CC785C]" /> 1 Workspace</li>
                    <li className="flex items-center gap-2"><Check size={14} className="text-[#CC785C]" /> Up to 10 Active Cards / Passes</li>
                    <li className="flex items-center gap-2"><Check size={14} className="text-[#CC785C]" /> Standard Ivory & Obsidian Themes</li>
                    <li className="flex items-center gap-2"><Check size={14} className="text-[#CC785C]" /> Instant vCard Contact Downloads</li>
                  </ul>
                </div>

                <a
                  href="/login"
                  className="w-full py-3 rounded-xl bg-white border border-[#E6DFD8] hover:border-[#141413] text-[#141413] text-xs font-semibold uppercase tracking-wider transition-colors text-center block shadow-2xs"
                >
                  Get Started Free
                </a>
              </div>

              {/* Pro */}
              <div className="p-8 rounded-3xl bg-[#FAF9F5] border-2 border-[#141413] flex flex-col justify-between space-y-6 relative shadow-md">
                <div className="absolute -top-3 left-8 px-3 py-0.5 rounded-full bg-[#CC785C] text-[#FAF9F5] text-[10px] font-mono uppercase font-bold">
                  Most Popular
                </div>
                <div className="space-y-4">
                  <span className="text-xs font-mono uppercase tracking-wider text-[#CC785C] font-semibold">
                    Professional
                  </span>
                  <div className="flex items-baseline gap-1">
                    <span className="font-serif text-4xl font-semibold text-[#141413]">$29</span>
                    <span className="text-xs font-mono text-[#8E8B82]">/month</span>
                  </div>
                  <p className="text-xs text-[#6C6A64] leading-relaxed">
                    For growing organizations, sales teams, and conference producers.
                  </p>
                  <ul className="space-y-2.5 text-xs text-[#3D3D3A] pt-4 border-t border-[#E6DFD8]">
                    <li className="flex items-center gap-2"><Check size={14} className="text-[#CC785C]" /> Up to 5 Workspaces</li>
                    <li className="flex items-center gap-2"><Check size={14} className="text-[#CC785C]" /> Up to 50 Active Cards & Passes</li>
                    <li className="flex items-center gap-2"><Check size={14} className="text-[#CC785C]" /> All 8 Curated Luxury Themes</li>
                    <li className="flex items-center gap-2"><Check size={14} className="text-[#CC785C]" /> Two-Way Lead Capture & CSV Export</li>
                    <li className="flex items-center gap-2"><Check size={14} className="text-[#CC785C]" /> Team Collaboration with RBAC (Roles)</li>
                  </ul>
                </div>

                <a
                  href="/login"
                  className="w-full py-3 rounded-xl bg-[#141413] hover:bg-[#252320] text-[#FAF9F5] text-xs font-semibold uppercase tracking-wider transition-colors text-center block shadow-xs"
                >
                  Start 14-Day Trial
                </a>
              </div>

              {/* Enterprise */}
              <div className="p-8 rounded-3xl bg-[#FAF9F5] border border-[#E6DFD8] flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <span className="text-xs font-mono uppercase tracking-wider text-[#8E8B82] font-semibold">
                    Enterprise
                  </span>
                  <div className="flex items-baseline gap-1">
                    <span className="font-serif text-4xl font-semibold text-[#141413]">$99</span>
                    <span className="text-xs font-mono text-[#8E8B82]">/month</span>
                  </div>
                  <p className="text-xs text-[#6C6A64] leading-relaxed">
                    Dedicated infrastructure for enterprise organizations & agencies.
                  </p>
                  <ul className="space-y-2.5 text-xs text-[#3D3D3A] pt-4 border-t border-[#E6DFD8]">
                    <li className="flex items-center gap-2"><Check size={14} className="text-[#CC785C]" /> Unlimited Workspaces & Cards</li>
                    <li className="flex items-center gap-2"><Check size={14} className="text-[#CC785C]" /> Custom Subdomains & Branding</li>
                    <li className="flex items-center gap-2"><Check size={14} className="text-[#CC785C]" /> 99.9% Dedicated Uptime SLA</li>
                    <li className="flex items-center gap-2"><Check size={14} className="text-[#CC785C]" /> Dedicated Enterprise Support</li>
                  </ul>
                </div>

                <a
                  href="/login"
                  className="w-full py-3 rounded-xl bg-white border border-[#E6DFD8] hover:border-[#141413] text-[#141413] text-xs font-semibold uppercase tracking-wider transition-colors text-center block shadow-2xs"
                >
                  Contact Sales
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ Accordion Section */}
        <section id="faq" className="py-16 lg:py-20 border-b border-[#E6DFD8]">
          <div className="max-w-4xl mx-auto px-6 space-y-8">
            <div className="text-center space-y-2">
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#CC785C] font-semibold">
                Got Questions?
              </span>
              <h2 className="font-serif text-3xl text-[#141413]">
                Frequently Asked Questions
              </h2>
            </div>

            <div className="space-y-3">
              {faqs.map((faq, i) => {
                const isOpen = openFaq === i;
                return (
                  <div key={i} className="bg-white border border-[#E6DFD8] rounded-2xl overflow-hidden shadow-2xs">
                    <button
                      onClick={() => setOpenFaq(isOpen ? null : i)}
                      className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-4 cursor-pointer"
                    >
                      <span className="font-serif text-base font-medium text-[#141413]">
                        {faq.q}
                      </span>
                      <ChevronDown
                        size={16}
                        className={`text-[#8E8B82] transition-transform duration-200 shrink-0 ${isOpen ? 'rotate-180 text-[#141413]' : ''}`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-5 text-xs text-[#6C6A64] leading-relaxed border-t border-[#FAF9F5] pt-3 animate-fade-in">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* High-Converting Bottom CTA Banner */}
        <section className="py-16 lg:py-20 bg-[#141413] text-[#FAF9F5]">
          <div className="max-w-4xl mx-auto px-6 text-center space-y-6">
            <h2 className="font-serif text-3xl sm:text-5xl font-normal tracking-tight">
              Ready to modernize your company's digital identity?
            </h2>
            <p className="text-xs sm:text-sm text-[#8E8B82] max-w-xl mx-auto leading-relaxed">
              Create your first workspace in 60 seconds. No credit card required.
            </p>
            <div className="pt-2">
              <a
                href="/login"
                className="px-8 py-3.5 rounded-2xl bg-[#CC785C] hover:bg-[#b8694e] text-white text-xs font-semibold uppercase tracking-wider transition-all shadow-md inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Create Your Workspace Now</span>
                <ArrowRight size={15} />
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* Traditional SaaS Footer */}
      <footer className="border-t border-[#E6DFD8] bg-white py-12 px-6 lg:px-12 text-xs text-[#6C6A64]">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 mb-10">
          <div>
            <h4 className="font-serif font-semibold text-[#141413] mb-3 text-sm">Product</h4>
            <ul className="space-y-2">
              <li><a href="#features" className="hover:text-[#141413] transition-colors">Multi-Tenant Workspaces</a></li>
              <li><a href="#archetypes" className="hover:text-[#141413] transition-colors">B2B Corporate Cards</a></li>
              <li><a href="#archetypes" className="hover:text-[#141413] transition-colors">Event & Speaker Passes</a></li>
              <li><a href="#archetypes" className="hover:text-[#141413] transition-colors">Real Estate Showcases</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-serif font-semibold text-[#141413] mb-3 text-sm">Solutions</h4>
            <ul className="space-y-2">
              <li><a href="/login" className="hover:text-[#141413] transition-colors">Enterprise Sales Teams</a></li>
              <li><a href="/login" className="hover:text-[#141413] transition-colors">Conferences & Summits</a></li>
              <li><a href="/login" className="hover:text-[#141413] transition-colors">Luxury Real Estate</a></li>
              <li><a href="/login" className="hover:text-[#141413] transition-colors">Creator Networks</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-serif font-semibold text-[#141413] mb-3 text-sm">Platform</h4>
            <ul className="space-y-2">
              <li><a href="/admin" className="hover:text-[#141413] transition-colors">Admin Console</a></li>
              <li><a href="/login" className="hover:text-[#141413] transition-colors">Team Collaboration</a></li>
              <li><a href="/login" className="hover:text-[#141413] transition-colors">Lead Capture CRM</a></li>
              <li><a href="/login" className="hover:text-[#141413] transition-colors">Subscription Billing</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-serif font-semibold text-[#141413] mb-3 text-sm">System</h4>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#10B981]" />
                <span className="text-[#141413] font-medium">All Systems Operational</span>
              </div>
              <p className="text-[11px] text-[#8E8B82]">
                PostgreSQL • Supabase Cloud • Realtime Webhooks • vCard 3.0 Compatible
              </p>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto pt-6 border-t border-[#E6DFD8] flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-[#8E8B82]">
          <p>© {new Date().getFullYear()} Zuntra Digital Cards Inc. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <a href="/login" className="hover:text-[#141413] transition-colors">Privacy Policy</a>
            <span>•</span>
            <a href="/login" className="hover:text-[#141413] transition-colors">Terms of Service</a>
            <span>•</span>
            <a href="/admin" className="hover:text-[#141413] transition-colors">Admin Portal</a>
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
